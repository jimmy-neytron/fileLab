import type {Options,Result,ToolId} from './types';
import {extension,outputName} from './utils';
import {buildMediaArgs} from './media-args';
import type {FFmpeg} from '@ffmpeg/ffmpeg';
let engine:FFmpeg|undefined;
const mime:Record<string,string>={mp4:'video/mp4',webm:'video/webm',gif:'image/gif',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',flac:'audio/flac'};
export async function processMedia(file:File,tool:ToolId,o:Options,signal:AbortSignal,progress:(p:number,m:string)=>void):Promise<Result>{
  if(!mime[o.format])throw new Error('Выходной формат не поддерживается.');
  signal.throwIfAborted();
  const {FFmpeg}=await import('@ffmpeg/ffmpeg');const {fetchFile}=await import('@ffmpeg/util');signal.throwIfAborted();
  if(!engine)engine=new FFmpeg();const ff=engine;
  const abort=()=>{ff.terminate();if(engine===ff)engine=undefined;};signal.addEventListener('abort',abort,{once:true});
  const onProgress=({progress:p}:{progress:number})=>progress(Math.max(8,Math.min(96,Math.round((Number.isFinite(p)?p:0)*88+8))),'Обработка файла');
  let input='',output='';const urls:string[]=[];const logs:string[]=[];const onLog=({message}:{message:string})=>{logs.push(message);if(logs.length>12)logs.shift();};
  async function fetchAsset(url:string){const response=await fetch(url,{signal});if(!response.ok||response.headers.get('content-type')?.includes('text/html'))throw new Error(`Не удалось загрузить FFmpeg (${response.status}): ${url}. Выполните npm install и пересоберите проект.`);const blob=await response.blob();signal.throwIfAborted();return blob;}
  function objectURL(parts:Blob[],type:string){const url=URL.createObjectURL(new Blob(parts,{type}));urls.push(url);return url;}
  try{
    if(!ff.loaded){
      progress(1,'Подготовка инструментов');
      const custom=navigator.onLine?import.meta.env.VITE_FFMPEG_CORE_URL:undefined;
      const localBase='/engines/ffmpeg-0.12.10';
      let core:Blob|undefined;let parts:Blob[]=[];
      if(custom){
        try{
          const base=custom.replace(/\/$/,'');
          core=await fetchAsset(`${base}/ffmpeg-core.js`);
          parts=[await fetchAsset(`${base}/ffmpeg-core.wasm`)];
        }catch{signal.throwIfAborted();core=undefined;}
      }
      if(!core){
        core=await fetchAsset(`${localBase}/ffmpeg-core.js`);
        const manifest=JSON.parse(await (await fetchAsset(`${localBase}/manifest.json`)).text()) as {parts:string[];size:number};
        if(!Array.isArray(manifest.parts)||!manifest.parts.length||manifest.parts.length>16||!Number.isSafeInteger(manifest.size)||manifest.size<=0)throw new Error('Неверный манифест FFmpeg.');
        parts=[];
        for(const [i,name] of manifest.parts.entries()){
          if(name!==`core-${i}.wasm`)throw new Error('Неверное имя части FFmpeg.');
          parts.push(await fetchAsset(`${localBase}/${name}`));
          progress(Math.min(7,1+Math.floor(6*(i+1)/manifest.parts.length)),'Подготовка инструментов');
        }
        if(parts.reduce((sum,p)=>sum+p.size,0)!==manifest.size)throw new Error('FFmpeg загружен не полностью.');
      }
      const coreURL=objectURL([core],'text/javascript');
      const header=new Uint8Array(await parts[0].slice(0,4).arrayBuffer());if(header.join(',')!=='0,97,115,109')throw new Error('Неверный формат FFmpeg WASM.');
      const wasmURL=objectURL(parts,'application/wasm');parts=[];signal.throwIfAborted();await ff.load({coreURL,wasmURL});
    }
    signal.throwIfAborted();ff.on('progress',onProgress);ff.on('log',onLog);
    const ext=extension(file.name).replace(/[^a-z0-9]/g,'')||'bin';input=`input.${ext}`;output=`output.${o.format}`;const inputBytes=await fetchFile(file);signal.throwIfAborted();await ff.writeFile(input,inputBytes);signal.throwIfAborted();
    const args=buildMediaArgs(input,output,tool,o);const code=await ff.exec(args);signal.throwIfAborted();if(code!==0)throw new Error('FFmpeg: '+(logs.slice(-4).join(' · ')||'Не удалось обработать файл. Проверьте формат и дорожки.'));const bytes=await ff.readFile(output);if(typeof bytes==='string'||!bytes.byteLength)throw new Error('FFmpeg вернул пустой результат.');const blob=new Blob([new Uint8Array(bytes)],{type:mime[o.format]});return {name:outputName(file.name,o.format),blob,inputBytes:file.size,note:'Готово'};
  }catch(e){if(signal.aborted)throw new DOMException('Отменено','AbortError');if(!ff.loaded){ff.terminate();if(engine===ff)engine=undefined;}throw e;}
  finally{signal.removeEventListener('abort',abort);if(ff.loaded&&engine===ff){ff.off('progress',onProgress);ff.off('log',onLog);for(const name of [input,output])if(name)await ff.deleteFile(name).catch(()=>{});}urls.forEach(URL.revokeObjectURL);}
}
