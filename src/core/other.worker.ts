import type {Options,Result,ToolId} from './types';
import {extension,outputName,uniqueName,errorText,stem} from './utils';

const report=(progress:number,message:string)=>self.postMessage({type:'progress',progress,message});
async function zipFiles(files:File[],name:string):Promise<Blob>{const {zipSync}=await import('fflate');const used=new Set<string>();const entries:Record<string,Uint8Array>=Object.create(null);for(let i=0;i<files.length;i++){const file=files[i];entries[uniqueName(file.name,used)]=new Uint8Array(await file.arrayBuffer());report(Math.round(50*(i+1)/files.length),'Подготовка архива');}return new Blob([new Uint8Array(zipSync(entries,{level:6}))],{type:'application/zip'});}
async function run(files:File[],tool:ToolId,o:Options):Promise<Result>{if(!files.length)throw new Error('Добавьте файлы для обработки.');const file=files[0];const inputBytes=files.reduce((n,f)=>n+f.size,0);report(10,'Чтение файлов');
 if(tool==='archives')return {name:'filelab.zip',blob:await zipFiles(files,'filelab.zip'),inputBytes};
 if(tool==='fonts'){const {convertFont}=await import('./fonts');return convertFont(file,o.format,report);}
 if(tool==='pdf'){
  const {PDFDocument}=await import('pdf-lib');const result=await PDFDocument.create();let pages=0;
  for(let i=0;i<files.length;i++){const doc=await PDFDocument.load(await files[i].arrayBuffer());let indexes=doc.getPageIndices();if(o.pdfMode==='range'){const start=Math.max(1,Math.trunc(o.start||1)),end=Math.trunc(o.end||doc.getPageCount());if(start>end||end>doc.getPageCount())throw new Error('Диапазон страниц выходит за границы PDF.');indexes=indexes.slice(start-1,end);}const copied=await result.copyPages(doc,indexes);copied.forEach(p=>result.addPage(p));pages+=copied.length;report(20+Math.round(65*(i+1)/files.length),'Копирование страниц');}
  if(!pages)throw new Error('В документе нет страниц для обработки.');
  const bytes=await result.save({useObjectStreams:true});return {name:o.pdfMode==='range'?`${stem(file.name)}-pages.pdf`:'merged.pdf',blob:new Blob([new Uint8Array(bytes)],{type:'application/pdf'}),inputBytes,note:`${pages} стр. · исходное качество сохранено`};
 }
 if(tool==='svg'){
  const {optimize}=await import('svgo/browser');const result=optimize(await file.text(),{multipass:true,plugins:[{name:'preset-default',params:{overrides:{cleanupIds:false}}}]});if(!/<svg(?:\s|>)/i.test(result.data))throw new Error('Файл не содержит SVG.');return {name:outputName(file.name,'svg'),blob:new Blob([result.data],{type:'image/svg+xml'}),inputBytes,note:'Векторная графика оптимизирована'};
 }
 if(tool==='data'){
  const {parse,stringify}=await import('yaml');const ext=extension(file.name);const source=(await file.text()).replace(/^\uFEFF/,'');const data=ext==='json'||file.type==='application/json'?JSON.parse(source):parse(source,{maxAliasCount:100});const text=o.format==='json'?JSON.stringify(data,null,o.dataMode==='minify'?0:2):stringify(data);if(text===undefined)throw new Error('Не удалось сериализовать данные.');return {name:outputName(file.name,o.format),blob:new Blob([text],{type:o.format==='json'?'application/json':'application/yaml'}),inputBytes};
 }
 throw new Error('Неизвестный инструмент.');}
self.onmessage=async({data})=>{try{const result=await run(data.files,data.tool,data.options);self.postMessage({type:'result',result});}catch(e){self.postMessage({type:'error',message:errorText(e)});}};
