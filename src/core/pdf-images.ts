import {PDFDocument} from 'pdf-lib';
import {processImage} from './image';
import type {Options,Result} from './types';
import {PDF_LIMITS} from './pdf';
export async function imagesToPdf(files:File[],options:Options,report:(p:number,message:string)=>void):Promise<Result>{
 const inputBytes=files.reduce((sum,file)=>sum+file.size,0);
 if(!files.length||files.length>300||inputBytes>PDF_LIMITS.inputBytes||files.some(file=>!file.size||file.size>PDF_LIMITS.fileBytes||!/\.(png|jpe?g|webp)$/i.test(file.name)))throw new Error('Добавьте до 300 изображений JPG, PNG или WebP допустимого размера.');
 const doc=await PDFDocument.create();
 for(const [index,file] of files.entries()){
  const converted=await processImage(file,{...options,format:'png',maxSide:4096,targetKB:0},()=>{});
  const image=await doc.embedPng(await converted.blob.arrayBuffer());
  const scale=Math.min(1,595.28/image.width,841.89/image.height);
  const width=image.width*scale,height=image.height*scale;
  const page=doc.addPage([width,height]);page.drawImage(image,{x:0,y:0,width,height});
  report(10+Math.round(80*(index+1)/files.length),'Добавление изображений');
 }
 const bytes=await doc.save();
 if(bytes.length>PDF_LIMITS.outputBytes)throw new Error('Превышен лимит размера PDF.');
 return {name:'images.pdf',blob:new Blob([new Uint8Array(bytes)],{type:'application/pdf'}),inputBytes,note:files.length+' стр.'};
}
