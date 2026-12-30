import {test,expect} from '@playwright/test';
import {existsSync,readdirSync} from 'node:fs';
import {readFile} from 'node:fs/promises';

for(const engine of ['schema-engine','font-engine']){
 test(engine+' browser worker resource sample',async({page})=>{
  test.setTimeout(90000);
  const font=process.env.FILELAB_TEST_FONT||'/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
  test.skip(engine==='font-engine'&&!existsSync(font),'Install test font locally');
  const entry=readdirSync('dist/'+engine).find(name=>name.endsWith('.js')&&name.includes('.worker-'));
  expect(entry).toBeTruthy();
  await page.goto('/devlab');
  const pending=page.waitForEvent('worker');
  await page.evaluate(url=>{const worker=new Worker(url,{type:'module'});Object.assign(window,{resourceProbeWorker:worker});},'/'+engine+'/'+entry);
  const worker=await pending;
  try{
   const payload=engine==='schema-engine'?null:Array.from(await readFile(font));
   const result=await worker.evaluate(async({engine,payload})=>{
    const scope=self as unknown as {onmessage:((event:{data:unknown})=>unknown)|null;postMessage:(data:unknown)=>void;performance:Performance&{memory?:{usedJSHeapSize:number;totalJSHeapSize:number;jsHeapSizeLimit:number}}};
    const memory=()=>scope.performance.memory?{used:scope.performance.memory.usedJSHeapSize,total:scope.performance.memory.totalJSHeapSize,limit:scope.performance.memory.jsHeapSizeLimit}:null;
    const before=memory(),start=performance.now();
    const original=scope.postMessage;
    let outcome:unknown;
    try{
     scope.postMessage=(data:unknown)=>{outcome=data;};
     if(!scope.onmessage)throw Error('Worker handler missing');
     await scope.onmessage({data:engine==='schema-engine'?{input:JSON.stringify(Array(50000).fill(42)),schema:'{"type":"array","items":{"type":"integer"}}'}:{files:[new File([new Uint8Array(payload!)],'sample.ttf')],options:{format:'woff2'}}});
    }finally{scope.postMessage=original;}
    const response=outcome as {ok?:boolean;type?:string}|undefined;
    return {before,after:memory(),elapsedMs:Math.round(performance.now()-start),success:engine==='schema-engine'?response?.ok===true:response?.type==='result'};
   },{engine,payload});
   console.log('[worker resource]',engine,JSON.stringify(result));
   expect(result.success).toBe(true);
  }finally{await page.evaluate(()=>{(window as unknown as {resourceProbeWorker:Worker}).resourceProbeWorker.terminate();});}
 });
}
