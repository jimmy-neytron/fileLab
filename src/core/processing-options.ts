import type {Options,ToolId} from './types.ts';
import {defaults,formats} from './catalog.ts';
/** Copy only supported primitive fields, including when the source is a Vue Proxy or an old preset. */
export function snapshotOptions(o:Options):Options {
  return {format:o.format,quality:o.quality,maxSide:o.maxSide,targetKB:o.targetKB,background:o.background,videoHeight:o.videoHeight,fps:o.fps,mute:o.mute,bitrate:o.bitrate,start:o.start,end:o.end,pdfMode:o.pdfMode,pdfDpi:o.pdfDpi??144,pdfImageFormat:o.pdfImageFormat??'png',pdfPages:o.pdfPages??'',pdfRotation:o.pdfRotation??90,pdfMarkText:o.pdfMarkText??'CONFIDENTIAL',pdfMarkSize:o.pdfMarkSize??24,pdfMarkOpacity:o.pdfMarkOpacity??0.3,pdfMarkColor:o.pdfMarkColor??'#808080',pdfMarkAngle:o.pdfMarkAngle??45,pdfMarkPosition:o.pdfMarkPosition??'bottom-center',pdfNumberStart:o.pdfNumberStart??1,dataMode:o.dataMode};
}
export function availableImageFormats():string[] {
  if(typeof document==='undefined')return [...formats.images];
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  return formats.images.filter(format=>{try{return canvas.toDataURL(`image/${format}`).startsWith(`data:image/${format};`);}catch{return false;}});
}
export function normalizeOptions(tool:ToolId,source:Partial<Options>={},supportedImages=availableImageFormats()):Options {
  const base=defaults(tool);const raw={...base,...source};const allowed=tool==='images'?supportedImages:formats[tool];
  const fmt=String(raw.format).toLowerCase();const format=fmt==='jpg'?'jpeg':fmt;
  const num=(value:unknown,fallback:number,min:number,max:number)=>typeof value==='number'&&Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
  return {format:allowed.includes(format)?format:(allowed.includes(base.format)?base.format:allowed[0]||base.format),quality:num(raw.quality,82,2,100),maxSide:Math.round(num(raw.maxSide,0,0,16384)),targetKB:num(raw.targetKB,0,0,40000),background:typeof raw.background==='string'&&/^#[\da-f]{6}$/i.test(raw.background)?raw.background:'#ffffff',videoHeight:Math.round(num(raw.videoHeight,1080,0,4320)),fps:Math.round(num(raw.fps,0,0,60)),mute:raw.mute===true,bitrate:Math.round(num(raw.bitrate,192,32,320)),start:num(raw.start,0,0,1e8),end:num(raw.end,0,0,1e8),pdfMode:['range','split','select','rotate','delete','number','watermark','images-to-pdf','pdf-to-images','extract-text'].includes(raw.pdfMode)?raw.pdfMode:'merge',pdfDpi:Math.round(num(raw.pdfDpi,144,72,300)),pdfImageFormat:raw.pdfImageFormat==='jpeg'?'jpeg':'png',pdfPages:typeof raw.pdfPages==='string'?raw.pdfPages.slice(0,10000):'',pdfRotation:raw.pdfRotation===180||raw.pdfRotation===270?raw.pdfRotation:90,pdfMarkText:typeof raw.pdfMarkText==='string'?raw.pdfMarkText.slice(0,200):'CONFIDENTIAL',pdfMarkSize:num(raw.pdfMarkSize,24,8,100),pdfMarkOpacity:num(raw.pdfMarkOpacity,0.3,0.05,1),pdfMarkColor:typeof raw.pdfMarkColor==='string'&&/^#[\\da-f]{6}$/i.test(raw.pdfMarkColor)?raw.pdfMarkColor:'#808080',pdfMarkAngle:num(raw.pdfMarkAngle,45,-90,90),pdfMarkPosition:['bottom-center','bottom-right','top-center'].includes(raw.pdfMarkPosition??'')?raw.pdfMarkPosition:'bottom-center',pdfNumberStart:Math.round(num(raw.pdfNumberStart,1,1,100000)),dataMode:raw.dataMode==='minify'?'minify':'pretty'};
}
