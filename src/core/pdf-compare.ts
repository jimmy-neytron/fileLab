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
 report(90,'Сравнение текстовых слоёв');
 const blob=new Blob([JSON.stringify({before:files[0].name,after:files[1].name,method:'page-index-text',changes},null,2)],{type:'application/json'});
 if(blob.size>150*1024*1024)throw new Error('Превышен лимит результата.');
 return {name:'pdf-comparison.json',blob,inputBytes:files[0].size+files[1].size,note:changes.filter(change=>change.status!=='unchanged').length+' отличающихся страниц · только текст'};
}
