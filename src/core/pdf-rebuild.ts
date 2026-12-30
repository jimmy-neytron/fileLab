import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {PDFDocument} from 'pdf-lib';
import {PDF_LIMITS,selectPdfPages} from './pdf';
import type {Options,Result} from './types';
GlobalWorkerOptions.workerSrc=workerUrl;
export function parseRedaction(value:string){
 const parts=value.split(',').map(v=>v.trim());
 const numbers=parts.map(Number);
 if(parts.length!==4||parts.some(v=>!v)||numbers.some(v=>!Number.isFinite(v)||v<0||v>100))throw new Error('Укажите x,y,ширину,высоту в процентах.');
 const [x,y,w,h]=numbers;
 if(w<=0||h<=0||x+w>100||y+h>100)throw new Error('Область выходит за границы страницы.');
 return {x,y,w,h};
}
export async function rebuildPdf(files:File[],o:Options,report:(p:number,m:string)=>void):Promise<Result>{
 if(files.length!==1||!files[0].size||files[0].size>PDF_LIMITS.fileBytes||!/\.pdf$/i.test(files[0].name))throw new Error('Добавьте один PDF до 60 МиБ.');
 const file=files[0],redact=o.pdfMode==='redact',scan=o.pdfMode==='scan';
 const region=redact?parseRedaction(o.pdfRedaction??''):null;
 const dpi=o.pdfDpi??144;
 if(!Number.isFinite(dpi)||dpi<72||dpi>300)throw new Error('Допустимо 72–300 DPI.');
 const task=getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false});
 try{
  const source=await task.promise;
  if(source.numPages>100)throw new Error('Не более 100 страниц.');
  const selected=new Set(selectPdfPages(o.pdfPages?.trim()||'1-'+source.numPages,source.numPages));
  const result=await PDFDocument.create();let total=0;
  for(let i=0;i<source.numPages;i++){
   const page=await source.getPage(i+1);
   const viewport=page.getViewport({scale:dpi/72}),original=page.getViewport({scale:1});
   const w=Math.ceil(viewport.width),h=Math.ceil(viewport.height);
   if(w*h>24_000_000||Math.max(w,h)>8192||w<1||h<1)throw new Error('Страница слишком велика.');
   const canvas=new OffscreenCanvas(w,h),ctx=canvas.getContext('2d');
   if(!ctx)throw new Error('Canvas недоступен.');
   try{
    await page.render({canvasContext:ctx as unknown as CanvasRenderingContext2D,viewport,background:'#ffffff'}).promise;
    if(region&&selected.has(i)){
     const x=Math.floor(w*region.x/100),y=Math.floor(h*region.y/100);
     ctx.fillStyle='#000';ctx.fillRect(x,y,Math.ceil(w*(region.x+region.w)/100)-x,Math.ceil(h*(region.y+region.h)/100)-y);
    }
    if(scan&&selected.has(i)){
     const pixels=ctx.getImageData(0,0,w,h);
     for(let j=0;j<pixels.data.length;j+=4){const gray=Math.round(.299*pixels.data[j]+.587*pixels.data[j+1]+.114*pixels.data[j+2]);const v=o.pdfScanMode==='binary'?(gray>=160?255:0):gray;pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=v;}
     ctx.putImageData(pixels,0,0);
    }
    const blob=await canvas.convertToBlob({type:redact?'image/png':'image/jpeg',quality:Math.max(.1,Math.min(1,o.quality/100))});
    if(blob.type!==(redact?'image/png':'image/jpeg'))throw new Error('Кодек недоступен.');
    total+=blob.size;if(total>PDF_LIMITS.outputBytes)throw new Error('Превышен лимит результата.');
    const bytes=await blob.arrayBuffer(),image=redact?await result.embedPng(bytes):await result.embedJpg(bytes);
    result.addPage([original.width,original.height]).drawImage(image,{x:0,y:0,width:original.width,height:original.height});
   }finally{canvas.width=canvas.height=1;page.cleanup();}
   report(10+Math.round(80*(i+1)/source.numPages),'Создание нового PDF');
  }
  const bytes=await result.save();if(bytes.length>PDF_LIMITS.outputBytes)throw new Error('Превышен лимит результата.');
  return {name:redact?'redacted-raster.pdf':scan?'scan.pdf':'optimized-raster.pdf',blob:new Blob([new Uint8Array(bytes)],{type:'application/pdf'}),inputBytes:file.size,note:'Растровый PDF · текстовый слой и подписи удалены'};
 }finally{await task.destroy();}
}
