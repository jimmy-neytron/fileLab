import {unzipSync} from 'fflate';
import {readPdf} from './pdf-read';
import type {Options,Result} from './types';
export async function comparePdf(files:File[],o:Options,report:(p:number,m:string)=>void):Promise<Result>{
 if(files.length!==2)throw new Error('Для сравнения добавьте ровно два PDF.');
 const [before,after]=await Promise.all(files.map(file=>readPdf([file],{...o,pdfMode:'extract-text',pdfPages:''},()=>{})));
 const parse=async(blob:Blob)=>(await blob.text()).split(/^--- .* \/ \d+ ---\n/gm).slice(1).map(text=>text.trim());
 const a=await parse(before.blob),b=await parse(after.blob);
 const changes=Array.from({length:Math.max(a.length,b.length)},(_,index)=>{
  const left=a[index],right=b[index];
  return {page:index+1,status:left===undefined?'added':right===undefined?'removed':left===right?'unchanged':'changed',before:left??null,after:right??null};
 });
 const raster=async(file:File)=>{
  const result=await readPdf([file],{...o,pdfMode:'pdf-to-images',pdfPages:'',pdfDpi:72,pdfImageFormat:'png'},()=>{});
  const bytes=new Uint8Array(await result.blob.arrayBuffer());
  return result.blob.type==='application/zip'?Object.values(unzipSync(bytes)):[bytes];
 };
 const leftImages=await raster(files[0]),rightImages=await raster(files[1]);
 const visual=changes.map((change,index)=>{
  const left=leftImages[index],right=rightImages[index];
  return {page:change.page,status:!left?'added':!right?'removed':left.length===right.length&&left.every((byte,i)=>byte===right[i])?'unchanged':'changed'};
 });
 report(90,'Сравнение текста и растров');
 const blob=new Blob([JSON.stringify({before:files[0].name,after:files[1].name,method:'page-index-text-and-png-byte-equality-72dpi',changes,visual},null,2)],{type:'application/json'});
 if(blob.size>150*1024*1024)throw new Error('Превышен лимит результата.');
 return {name:'pdf-comparison.json',blob,inputBytes:files[0].size+files[1].size,note:visual.filter(change=>change.status!=='unchanged').length+' визуально отличающихся страниц'};
}
