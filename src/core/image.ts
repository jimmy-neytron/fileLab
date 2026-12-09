import type {Options,Result} from './types';
import {fitDimensions,outputName} from './utils';
export async function processImage(file:File,options:Options,progress:(p:number,message:string)=>void):Promise<Result>{
  if(!['webp','jpeg','png'].includes(options.format))throw new Error('Выходной формат не поддерживается.');
  if(/\.(heic|heif)$/i.test(file.name))throw new Error('HEIC/HEIF пока не поддерживается. Сначала экспортируйте изображение в JPEG.');
  const bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
  try{
    if(bitmap.width*bitmap.height>60_000_000)throw new Error('Изображение превышает 60 мегапикселей.');
    const {width,height}=fitDimensions(bitmap.width,bitmap.height,options.maxSide);
    const canvas=new OffscreenCanvas(width,height);const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas недоступен.');
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    if(options.format==='jpeg'){ctx.fillStyle=options.background;ctx.fillRect(0,0,width,height);}
    ctx.drawImage(bitmap,0,0,width,height);progress(25,'Кодирование изображения');
    const type=`image/${options.format}`;
    const encode=async(quality:number)=>{const blob=await canvas.convertToBlob({type,quality});if(blob.type!==type)throw new Error(`Браузер не поддерживает экспорт ${options.format.toUpperCase()}.`);return blob;};
    const quality=Math.min(1,Math.max(.02,options.quality/100));let blob=await encode(quality);let note=`${width} × ${height} px · метаданные удалены`;
    const target=options.targetKB*1024;
    if(target>0 && options.format!=='png' && blob.size>target){let low=.02,high=quality;let best:Blob|undefined;for(let i=0;i<9;i++){const q=(low+high)/2;const current=await encode(q);if(current.size<=target){best=current;low=q;}else{if(current.size<blob.size)blob=current;high=q;}progress(30+Math.round((i+1)/9*65),'Подбор качества под размер');}if(best)blob=best;else{const minimum=await encode(.02);if(minimum.size<blob.size)blob=minimum;}if(blob.size>target)note+=' · целевой размер недостижим без уменьшения разрешения';}
    if(options.format==='png'&&target>0&&blob.size>target)note+=' · PNG без потерь, цель не достигнута';
    return {blob,name:outputName(file.name,options.format),inputBytes:file.size,note};
  }finally{bitmap.close();}
}
