import {PDFDocument,degrees} from 'pdf-lib';
import {zipSync} from 'fflate';
import {stem,uniqueName} from './utils.ts';
import type {Options,Result} from './types.ts';

const MiB=1024*1024;
export const PDF_LIMITS={fileBytes:60*MiB,inputBytes:150*MiB,outputBytes:150*MiB,pages:2000,splitPages:300,selectionChars:10000};

export function selectPdfPages(selection:string,count:number):number[]{
 if(!selection.trim()||selection.length>PDF_LIMITS.selectionChars)throw new Error('Укажите допустимый список страниц.');
 const indexes:number[]=[];const seen=new Set<number>();
 for(const token of selection.split(',')){
  const match=/^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(token);
  if(!match)throw new Error('Используйте номера и диапазоны страниц, например 3,1,5-7.');
  const start=Number(match[1]),end=Number(match[2]??match[1]);
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<1||end<start||end>count)throw new Error('Диапазон страниц выходит за границы PDF.');
  for(let n=start;n<=end;n++){if(seen.has(n))throw new Error('Номера страниц не должны повторяться.');seen.add(n);indexes.push(n-1);if(indexes.length>PDF_LIMITS.pages)throw new Error('Превышен лимит страниц PDF.');}
 }
 return indexes;
}

export async function processPdf(files:File[],options:Pick<Options,'pdfMode'|'start'|'end'> & {pdfPages?:string;pdfRotation?:number},report:(progress:number,message:string)=>void=()=>{}):Promise<Result>{
 const inputBytes=files.reduce((sum,file)=>sum+file.size,0);
 if(!files.length||files.some(file=>!file.size||file.size>PDF_LIMITS.fileBytes)||inputBytes>PDF_LIMITS.inputBytes)throw new Error('Недопустимый размер PDF.');
 const rotation=options.pdfRotation??90;
 if(options.pdfMode==='rotate'&&![90,180,270].includes(rotation))throw new Error('Недопустимый угол поворота.');
 const split=options.pdfMode==='split';const result=await PDFDocument.create();
 const entries:Record<string,Uint8Array>=Object.create(null);const names=new Set<string>();
 let pages=0,sourcePages=0,outputBytes=0;
 for(const [i,file] of files.entries()){
  let doc:PDFDocument;
  try{doc=await PDFDocument.load(await file.arrayBuffer(),{throwOnInvalidObject:true});}catch{throw new Error('Не удалось открыть PDF: документ повреждён или защищён паролем.');}
  const count=doc.getPageCount();sourcePages+=count;
  if(!count||sourcePages>PDF_LIMITS.pages)throw new Error('Превышен лимит страниц PDF или документ пуст.');
  let indexes=doc.getPageIndices();
  if(options.pdfMode==='range'){
   const start=Math.max(1,Math.trunc(options.start||1)),end=Math.trunc(options.end||count);
   if(start>end||end>count)throw new Error('Диапазон страниц выходит за границы PDF.');
   indexes=indexes.slice(start-1,end);
  }else if(options.pdfMode==='select')indexes=selectPdfPages(options.pdfPages??'',count);
  if(options.pdfMode==='delete'){
   const removed=new Set(selectPdfPages(options.pdfPages??'',count));
   indexes=indexes.filter(index=>!removed.has(index));
   if(!indexes.length)throw new Error('Нельзя удалить все страницы PDF.');
  }
  const rotated=options.pdfMode==='rotate'?new Set(selectPdfPages(options.pdfPages?.trim()||'1-'+count,count)):null;
  pages+=indexes.length;
  if(pages>(split?PDF_LIMITS.splitPages:PDF_LIMITS.pages))throw new Error('Превышен лимит страниц PDF.');
  if(split){
   for(const index of indexes){
    const single=await PDFDocument.create();const [page]=await single.copyPages(doc,[index]);single.addPage(page);
    const bytes=await single.save({useObjectStreams:true});outputBytes+=bytes.length;
    if(outputBytes>PDF_LIMITS.outputBytes)throw new Error('Превышен лимит размера результата PDF.');
    entries[uniqueName(stem(file.name)+'-page-'+(index+1)+'.pdf',names)]=bytes;
    report(20+Math.round(65*(i+(index+1)/count)/files.length),'Разделение страниц');
   }
  }else{const copied=await result.copyPages(doc,indexes);for(const [position,page] of copied.entries()){if(rotated?.has(indexes[position]))page.setRotation(degrees(((page.getRotation().angle+rotation)%360+360)%360));result.addPage(page);}report(20+Math.round(65*(i+1)/files.length),'Копирование страниц');}
 }
 const bytes=split?zipSync(entries,{level:0}):await result.save({useObjectStreams:true});
 if(bytes.length>PDF_LIMITS.outputBytes)throw new Error('Превышен лимит размера результата PDF.');
 return {name:split?'pdf-pages.zip':options.pdfMode==='merge'?'merged.pdf':stem(files[0].name)+'-pages.pdf',blob:new Blob([new Uint8Array(bytes)],{type:split?'application/zip':'application/pdf'}),inputBytes,note:pages+' стр. · формы и подписи могут не сохраниться'};
}
