import type {Options,Result} from './types';
import {fitDimensions,outputName} from './utils';
import {imageSource} from './file-formats';

const MAX_PIXELS=60_000_000;
const MAX_SIDE=16384;
export class ImageCompatibilityError extends Error {constructor(message='Обработка изображений недоступна в этом режиме.'){super(message);this.name='ImageCompatibilityError';}}
type Decoded={source:CanvasImageSource;width:number;height:number;close:()=>void};
type Surface={context:CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D;encode:(type:string,quality:number)=>Promise<Blob>;close:()=>void};
const checkSize=(width:number,height:number)=>{if(!width||!height||width*height>MAX_PIXELS||Math.max(width,height)>MAX_SIDE)throw new Error('Изображение превышает допустимый размер (60 мегапикселей или 16384 px по стороне).');};
const finite=(n:number,fallback:number)=>Number.isFinite(n)?n:fallback;
async function render(file:File,options:Options,progress:(p:number,message:string)=>void,decode:()=>Promise<Decoded>,surface:(width:number,height:number)=>Surface,signal?:AbortSignal):Promise<Result>{
  const format=options.format.toLowerCase()==='jpg'?'jpeg':options.format.toLowerCase();
  if(!['webp','jpeg','png'].includes(format))throw new Error('Выходной формат не поддерживается.');
  if(!file.size)throw new Error('Файл пуст.');
  if(/\.(heic|heif)$/i.test(file.name)||/image\/hei[cf]/i.test(file.type))throw new Error('HEIC/HEIF пока не поддерживается. Сначала экспортируйте изображение в JPEG.');
  signal?.throwIfAborted();progress(5,'Чтение изображения');
  const decoded=await decode();let canvas:Surface|undefined;
  try{
    signal?.throwIfAborted();checkSize(decoded.width,decoded.height);
    const {width,height}=fitDimensions(decoded.width,decoded.height,Math.max(0,finite(options.maxSide,0)));
    canvas=surface(width,height);const ctx=canvas.context;
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    if(format==='jpeg'){ctx.fillStyle=/^#[0-9a-f]{6}$/i.test(options.background)?options.background:'#ffffff';ctx.fillRect(0,0,width,height);}
    ctx.drawImage(decoded.source,0,0,width,height);progress(25,'Кодирование изображения');
    const mime=`image/${format}`;
    const encode=async(q:number)=>{signal?.throwIfAborted();const blob=await canvas!.encode(mime,q);signal?.throwIfAborted();if(!blob.size)throw new Error('Кодек вернул пустой файл.');if(blob.type!==mime)throw new ImageCompatibilityError(`Браузер не поддерживает экспорт ${format.toUpperCase()}.`);return blob;};
    const quality=Math.min(1,Math.max(.02,finite(options.quality,82)/100));let blob=await encode(quality);let note=`${width} × ${height} px · метаданные удалены`;
    const target=Math.max(0,finite(options.targetKB,0))*1024;
    if(target>0&&format!=='png'&&blob.size>target){let low=.02,high=quality;let best:Blob|undefined;for(let i=0;i<9;i++){const q=(low+high)/2;const current=await encode(q);if(current.size<=target){best=current;low=q;}else{if(current.size<blob.size)blob=current;high=q;}progress(30+Math.round((i+1)/9*65),'Подбор качества под размер');}if(best)blob=best;else{const minimum=await encode(.02);if(minimum.size<blob.size)blob=minimum;}} 
    if(target>0&&blob.size>target)note+=' · целевой размер недостижим без изменения разрешения';
    return {blob,name:outputName(file.name,format),inputBytes:file.size,note};
  }finally{canvas?.close();decoded.close();}
}
export async function processImage(file:File,options:Options,progress:(p:number,message:string)=>void):Promise<Result>{
  if(typeof createImageBitmap!=='function'||typeof OffscreenCanvas!=='function')throw new ImageCompatibilityError();
  return render(file,options,progress,async()=>{
    let bitmap:ImageBitmap;try{bitmap=await createImageBitmap(imageSource(file,file.name),{imageOrientation:'from-image'});}catch{throw new ImageCompatibilityError('Не удалось декодировать изображение в фоновом режиме.');}
    return {source:bitmap,width:bitmap.width,height:bitmap.height,close:()=>bitmap.close()};
  },(width,height)=>{
    const canvas=new OffscreenCanvas(width,height),context=canvas.getContext('2d');if(!context||typeof canvas.convertToBlob!=='function')throw new ImageCompatibilityError();
    return {context,encode:(type,quality)=>canvas.convertToBlob({type,quality}),close:()=>{canvas.width=canvas.height=1;}};
  });
}
/** Fallback for Telegram WebViews and browsers without a complete Worker Canvas API. */
export async function processImageInWindow(file:File,options:Options,progress:(p:number,message:string)=>void,signal?:AbortSignal):Promise<Result>{
  return render(file,options,progress,()=>new Promise<Decoded>((resolve,reject)=>{
    const url=URL.createObjectURL(imageSource(file,file.name));const image=new Image();let settled=false;
    const cleanup=()=>{image.onload=null;image.onerror=null;signal?.removeEventListener('abort',abort);URL.revokeObjectURL(url);};
    const fail=(error:unknown)=>{if(settled)return;settled=true;cleanup();image.removeAttribute('src');reject(error);};
    const abort=()=>fail(new DOMException('Отменено','AbortError'));
    image.onerror=()=>fail(new Error('Не удалось прочитать изображение. Файл повреждён или его формат не поддерживается.'));
    image.onload=()=>{if(settled)return;settled=true;cleanup();resolve({source:image,width:image.naturalWidth,height:image.naturalHeight,close:()=>image.removeAttribute('src')});};
    signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted){abort();return;}image.src=url;
  }),(width,height)=>{
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');if(!context)throw new ImageCompatibilityError();
    return {context,encode:(type,quality)=>new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Не удалось создать изображение.')),type,quality)),close:()=>{canvas.width=canvas.height=1;}};
  },signal);
}
