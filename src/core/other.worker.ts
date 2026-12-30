import type {Options,Result,ToolId} from './types';
import {extension,outputName,uniqueName,errorText} from './utils';

const report=(progress:number,message:string)=>self.postMessage({type:'progress',progress,message});
async function zipFiles(files:File[],name:string):Promise<Blob>{const {zipSync}=await import('fflate');const used=new Set<string>();const entries:Record<string,Uint8Array>=Object.create(null);for(let i=0;i<files.length;i++){const file=files[i];entries[uniqueName(file.name,used)]=new Uint8Array(await file.arrayBuffer());report(Math.round(50*(i+1)/files.length),'Подготовка архива');}return new Blob([new Uint8Array(zipSync(entries,{level:6}))],{type:'application/zip'});}
async function run(files:File[],tool:ToolId,o:Options):Promise<Result>{if(!files.length)throw new Error('Добавьте файлы для обработки.');const file=files[0];const inputBytes=files.reduce((n,f)=>n+f.size,0);report(10,'Чтение файлов');
 if(tool==='archives')return {name:'filelab.zip',blob:await zipFiles(files,'filelab.zip'),inputBytes};
 if(tool==='pdf'&&o.pdfMode==='images-to-pdf'){const {imagesToPdf}=await import('./pdf-images');return imagesToPdf(files,o,report);}
 if(tool==='pdf'&&['pdf-to-images','extract-text'].includes(o.pdfMode)){const {readPdf}=await import('./pdf-read');return readPdf(files,o,report);}
 if(tool==='pdf'&&o.pdfMode==='ocr'){const {recognizePdf}=await import('./pdf-ocr');return recognizePdf(files,o,report);}
 if(tool==='pdf'&&o.pdfMode==='compare'){const {comparePdf}=await import('./pdf-compare');return comparePdf(files,o,report);}
 if(tool==='pdf'&&['redact','optimize','scan'].includes(o.pdfMode)){const {rebuildPdf}=await import('./pdf-rebuild');return rebuildPdf(files,o,report);}
 if(tool==='pdf'){const {processPdf}=await import('./pdf');return processPdf(files,o,report);}
 if(tool==='svg'){
  const {optimize}=await import('svgo/browser');const result=optimize(await file.text(),{multipass:true,plugins:[{name:'preset-default',params:{overrides:{cleanupIds:false}}}]});if(!/<svg(?:\s|>)/i.test(result.data))throw new Error('Файл не содержит SVG.');return {name:outputName(file.name,'svg'),blob:new Blob([result.data],{type:'image/svg+xml'}),inputBytes,note:'Векторная графика оптимизирована'};
 }
 if(tool==='data'){
  const {parse,stringify}=await import('yaml');const ext=extension(file.name);const source=(await file.text()).replace(/^\uFEFF/,'');const data=ext==='json'||file.type==='application/json'?JSON.parse(source):parse(source,{maxAliasCount:100});const text=o.format==='json'?JSON.stringify(data,null,o.dataMode==='minify'?0:2):stringify(data);if(text===undefined)throw new Error('Не удалось сериализовать данные.');return {name:outputName(file.name,o.format),blob:new Blob([text],{type:o.format==='json'?'application/json':'application/yaml'}),inputBytes};
 }
 throw new Error('Неизвестный инструмент.');}
self.onmessage=async({data})=>{try{const result=await run(data.files,data.tool,data.options);self.postMessage({type:'result',result});}catch(e){self.postMessage({type:'error',message:errorText(e)});}};
