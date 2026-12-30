import {spawnSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {readFile} from 'node:fs/promises';
const scenario=process.argv[2];
if(!scenario){
 for(const name of ['ajv','font']){
  const result=spawnSync(process.execPath,['--experimental-strip-types','--max-old-space-size=256',import.meta.filename,name],{encoding:'utf8',timeout:60000});
  process.stdout.write(result.stdout??'');process.stderr.write(result.stderr??'');
  if(result.status!==0||result.error)throw Error('Resource scenario failed: '+name);
 }
}else{
 const start=performance.now(),before=process.memoryUsage();
 let details;
 if(scenario==='ajv'){
  const {validateDraft2020}=await import('../src/core/ajv-schema.ts');
  const input=JSON.stringify(Array(50000).fill(42)),schema=JSON.stringify({type:'array',items:{type:'integer'}});
  for(let i=0;i<10;i++)if(validateDraft2020(input,schema).length)throw Error('Unexpected validation failure');
  details={inputChars:input.length,iterations:10};
 }else if(scenario==='font'){
  const {convertFont}=await import('../src/core/fonts.ts');
  const bytes=await readFile(process.env.FILELAB_TEST_FONT||'/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf');
  const file=new File([bytes],'sample.ttf');
  const packed=await convertFont(file,'woff2',()=>{});
  const restored=await convertFont(new File([packed.blob],'sample.woff2'),'ttf',()=>{});
  details={inputBytes:bytes.length,compressedBytes:packed.blob.size,restoredBytes:restored.blob.size};
 }else throw Error('Unknown scenario');
 console.log(JSON.stringify({scenario,elapsedMs:Math.round(performance.now()-start),before,after:process.memoryUsage(),peakRssKiB:process.resourceUsage().maxRSS,details}));
}
