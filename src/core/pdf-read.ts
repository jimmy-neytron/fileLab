import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {zipSync} from 'fflate';
import {PDF_LIMITS,selectPdfPages} from './pdf';
import {stem,uniqueName} from './utils';
import type {Options,Result} from './types';
GlobalWorkerOptions.workerSrc=workerUrl;
export async function readPdf(files:File[],o:Options,report:(p:number,m:string)=>void):Promise<Result>{
 const inputBytes=files.reduce((sum,f)=>sum+f.size,0);
 if(!files.length||inputBytes>PDF_LIMITS.inputBytes||files.some(f=>!f.size||f.size>PDF_LIMITS.fileBytes||!/\.pdf$/i.test(f.name)))throw new Error('Добавьте PDF допустимого размера.');
 const raster=o.pdfMode==='pdf-to-images',format=o.pdfImageFormat==='jpeg'?'jpeg':'png';
 const dpi=o.pdfDpi??144;
 if(!Number.isFinite(dpi)||dpi<72||dpi>300)throw new Error('Допустимое разрешение: 72–300 DPI.');
 const entries:Record<string,Uint8Array>=Object.create(null),names=new Set<string>();
 const texts:string[]=[];let pages=0,total=0;
 for(const [i,file] of files.entries()){
  const task=getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:false,disableFontFace:true});
  try{
   const doc=await task.promise;
   const indexes=selectPdfPages(o.pdfPages?.trim()||'1-'+doc.numPages,doc.numPages);
   if(pages+indexes.length>(raster?(o.pdfRasterLimit??300):2000))throw new Error('Превышен лимит страниц.');
   for(const [position,index] of indexes.entries()){
    const page=await doc.getPage(index+1);
    try{
     if(raster){
      const viewport=page.getViewport({scale:dpi/72});
      const width=Math.ceil(viewport.width),height=Math.ceil(viewport.height);
      if(width<1||height<1||width*height>24_000_000||Math.max(width,height)>8192)throw new Error('Страница слишком велика для выбранного DPI.');
      const canvas=new OffscreenCanvas(width,height),ctx=canvas.getContext('2d');
      if(!ctx)throw new Error('Canvas недоступен.');
      try{
       await page.render({canvasContext:ctx as unknown as CanvasRenderingContext2D,viewport,background:'#ffffff'}).promise;
       const blob=await canvas.convertToBlob({type:'image/'+format,quality:0.9});
       if(blob.type!=='image/'+format)throw new Error('Формат изображения не поддерживается.');
       const bytes=new Uint8Array(await blob.arrayBuffer());total+=bytes.length;
       entries[uniqueName(stem(file.name)+'-page-'+(index+1)+'.'+(format==='jpeg'?'jpg':'png'),names)]=bytes;
      }finally{canvas.width=canvas.height=1;}
     }else{
      const content=await page.getTextContent();
      const text=content.items.map(item=>'str' in item?item.str+(item.hasEOL?'\n':' '):'').join('').trim();
      const section='--- '+file.name+' / '+(index+1)+' ---\n'+text+'\n';
      total+=new TextEncoder().encode(section).length;texts.push(section);
     }
     if(total>PDF_LIMITS.outputBytes)throw new Error('Превышен лимит результата.');
     pages++;report(10+Math.round(80*(i+(position+1)/indexes.length)/files.length),raster?'Рендеринг страниц':'Извлечение текста');
    }finally{page.cleanup();}
   }
  }finally{await task.destroy();}
 }
 if(!raster)return {name:'pdf-text.txt',blob:new Blob(texts,{type:'text/plain;charset=utf-8'}),inputBytes,note:pages+' стр. · без OCR'};
 const keys=Object.keys(entries);
 const bytes=keys.length===1?entries[keys[0]]:zipSync(entries,{level:0});
 if(bytes.length>PDF_LIMITS.outputBytes)throw new Error('Превышен лимит результата.');
 return {name:keys.length===1?keys[0]:'pdf-images.zip',blob:new Blob([new Uint8Array(bytes)],{type:keys.length===1?'image/'+format:'application/zip'}),inputBytes,note:pages+' стр. · '+dpi+' DPI'};
}
