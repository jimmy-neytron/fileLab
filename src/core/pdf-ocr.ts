import {createWorker} from 'tesseract.js';
import type {Options,Result} from './types';
import {PDF_LIMITS} from './pdf';
import {readPdf} from './pdf-read';
import {unzipSync} from 'fflate';
export async function recognizePdf(files:File[],o:Options,report:(p:number,m:string)=>void):Promise<Result>{
 const inputBytes=files.reduce((sum,f)=>sum+f.size,0);
 if(!files.length||inputBytes>PDF_LIMITS.inputBytes||files.some(f=>!f.size||f.size>PDF_LIMITS.fileBytes))throw new Error('Недопустимый размер входных файлов.');
 const images:{name:string;blob:Blob}[]=[];
 for(const file of files){
  if(/\.pdf$/i.test(file.name)){
   const result=await readPdf([file],{...o,pdfMode:'pdf-to-images',pdfRasterLimit:30-images.length,pdfImageFormat:'png',pdfDpi:o.pdfDpi??144},(p,m)=>report(p*0.3,m));
   if(result.blob.type==='application/zip'){
    for(const [name,bytes] of Object.entries(unzipSync(new Uint8Array(await result.blob.arrayBuffer()))))images.push({name,blob:new Blob([new Uint8Array(bytes)],{type:'image/png'})});
   }else images.push({name:result.name,blob:result.blob});
  }else if(/\.(png|jpe?g|webp)$/i.test(file.name))images.push({name:file.name,blob:file});
  else throw new Error('OCR поддерживает PDF, PNG, JPG и WebP.');
  if(images.length>30||images.reduce((sum,image)=>sum+image.blob.size,0)>PDF_LIMITS.outputBytes)throw new Error('OCR: не более 30 страниц и 150 МиБ изображений.');
 }
 const base=new URL('/engines/ocr/',self.location.origin).href;
 const worker=await createWorker(o.pdfOcrLanguage==='rus'?'rus':o.pdfOcrLanguage==='eng'?'eng':['rus','eng'],1,{workerPath:base+'worker.min.js',corePath:base,langPath:base,workerBlobURL:false,gzip:true,cacheMethod:'none'});
 try{
  const sections:string[]=[];
  for(const [index,image] of images.entries()){
   const bitmap=await createImageBitmap(image.blob);
   try{if(bitmap.width*bitmap.height>24_000_000)throw new Error('OCR: изображение превышает 24 Мп.');}finally{bitmap.close();}
   const result=await worker.recognize(image.blob);
   sections.push('--- '+image.name+' ---\n'+result.data.text+'\n');
   report(30+Math.round(65*(index+1)/images.length),'Распознавание текста');
  }
  const blob=new Blob(sections,{type:'text/plain;charset=utf-8'});
  if(blob.size>PDF_LIMITS.outputBytes)throw new Error('Превышен лимит результата.');
  return {name:'ocr.txt',blob,inputBytes,note:images.length+' стр. · OCR'};
 }finally{await worker.terminate();}
}
