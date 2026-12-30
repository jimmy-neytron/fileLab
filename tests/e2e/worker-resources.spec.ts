import {test,expect,type Browser} from '@playwright/test';
import {existsSync,readdirSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const output=process.env.FILELAB_TEST_BUILD_DIR==='dist-e2e'?'dist-e2e':'dist';

// Linux renderer RSS includes native/WASM allocations, but is process-wide,
// not an isolated Worker heap. Sampling can miss short-lived peaks.
async function sampleRenderers(browser:Browser,run:()=>Promise<unknown>){
 if(process.platform!=='linux')return {result:await run(),rss:null};
 const cdp=await browser.newBrowserCDPSession();
 let stopped=false;
 const samples:number[]=[];
 async function sample(){
  const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');
  const values=await Promise.all(processInfo.filter(p=>p.type==='renderer').map(async p=>{
   try{
    const status=await readFile('/proc/'+p.id+'/status','utf8');
    return Number(status.match(/^VmRSS:\s+(\d+)\s+kB/m)?.[1]||0);
   }catch{return 0;} // A renderer may exit during sampling.
  }));
  const total=values.reduce((sum,n)=>sum+n,0);
  if(total>0)samples.push(total);
 }
 try{
  await sample();
  const before=samples[0]??null;
  const poll=(async()=>{while(!stopped){await new Promise(resolve=>setTimeout(resolve,50));if(!stopped)await sample();}})();
  try{
   const result=await run();
   await sample();
   return {result,rss:{beforeKiB:before,peakSampleKiB:samples.length?Math.max(...samples):null,afterKiB:samples.at(-1)??null,samples:samples.length}};
  }finally{stopped=true;await poll;}
 }finally{await cdp.detach();}
}

for(const engine of ['schema-engine','font-engine']){
 test(engine+' browser worker resource sample',async({page,browser})=>{
  test.setTimeout(120000);
  const font=process.env.FILELAB_TEST_FONT||'/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
  test.skip(engine==='font-engine'&&!existsSync(font),'Install test font locally');
  const entries=readdirSync(join(output,engine)).filter(name=>name.endsWith('.js')&&name.includes('.worker-'));
  expect(entries).toHaveLength(1);
  await page.goto(engine==='schema-engine'?'/devlab':'/fonts');
  const payload=engine==='font-engine'?(await readFile(font)).toString('base64'):null;
  const {result,rss}=await sampleRenderers(browser,()=>page.evaluate(async({engine,url,payload})=>{
   const start=performance.now();
   type Response={ok?:boolean;error?:string;type?:string;message?:string;result?:unknown};
   function request(data:unknown):Promise<Response>{
    const worker=new Worker(url,{type:'module'});
    return new Promise<Response>((resolve,reject)=>{
     const timer=setTimeout(()=>finish(()=>reject(new Error('Resource probe timeout'))),45000);
     function finish(done:()=>void){clearTimeout(timer);worker.terminate();done();}
     worker.onmessage=({data}:MessageEvent<Response>)=>{
      if(data.type==='progress')return;
      finish(()=>resolve(data));
     };
     worker.onerror=e=>finish(()=>reject(new Error(e.message)));
     worker.onmessageerror=()=>finish(()=>reject(new Error('Worker messageerror')));
     try{worker.postMessage(data);}catch(error){finish(()=>reject(error));}
    });
   }
   if(engine==='schema-engine'){
    const input=JSON.stringify(Array(50000).fill(42));
    const schema='{"type":"array","items":{"type":"integer"}}';
    for(let i=0;i<10;i++){
     const response=await request({input,schema});
     if(!response.ok||JSON.parse(String(response.result)).valid!==true)throw Error(response.error||'Ajv validation failed');
    }
    return {iterations:10,inputChars:input.length,elapsedMs:Math.round(performance.now()-start)};
   }
   const source=new File([Uint8Array.from(atob(payload!),c=>c.charCodeAt(0))],'sample.ttf');
   async function convert(file:File,format:string){
    const response=await request({files:[file],options:{format}});
    if(response.type!=='result')throw Error(response.message||'Font conversion failed');
    const result=response.result as {name:string;blob:Blob};
    if(!(result.blob instanceof Blob)||!result.blob.size)throw Error('Missing font output');
    return result;
   }
   const compressed=await convert(source,'woff2');
   const signature=new Uint8Array(await compressed.blob.slice(0,4).arrayBuffer());
   if(String.fromCharCode(...signature)!=='wOF2')throw Error('Invalid WOFF2 signature');
   const restored=await convert(new File([compressed.blob],compressed.name),'ttf');
   const sfnt=new Uint8Array(await restored.blob.slice(0,4).arrayBuffer());
   if(sfnt.join(',')!=='0,1,0,0')throw Error('Invalid TTF signature');
   return {inputBytes:source.size,woff2Bytes:compressed.blob.size,restoredBytes:restored.blob.size,elapsedMs:Math.round(performance.now()-start)};
  },{engine,url:'/'+engine+'/'+entries[0],payload}));
  console.log('[worker resource]',engine,JSON.stringify({result,rss}));
  if(process.platform==='linux'&&process.env.CI){
   expect(rss?.beforeKiB).toBeGreaterThan(0);
   expect(rss?.samples).toBeGreaterThanOrEqual(2);
  }
 });
}
