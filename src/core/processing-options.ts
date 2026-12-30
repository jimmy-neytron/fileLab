import type {Options,ToolId} from './types.ts';
import {defaults,formats} from './catalog.ts';
/** Copy only supported primitive fields, including when the source is a Vue Proxy or an old preset. */
export function snapshotOptions(o:Options):Options {
  return {format:o.format,quality:o.quality,maxSide:o.maxSide,targetKB:o.targetKB,background:o.background,videoHeight:o.videoHeight,fps:o.fps,mute:o.mute,bitrate:o.bitrate,start:o.start,end:o.end,pdfMode:o.pdfMode,pdfPages:o.pdfPages??'',pdfRotation:o.pdfRotation??90,dataMode:o.dataMode};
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
  return {format:allowed.includes(format)?format:(allowed.includes(base.format)?base.format:allowed[0]||base.format),quality:num(raw.quality,82,2,100),maxSide:Math.round(num(raw.maxSide,0,0,16384)),targetKB:num(raw.targetKB,0,0,40000),background:typeof raw.background==='string'&&/^#[\da-f]{6}$/i.test(raw.background)?raw.background:'#ffffff',videoHeight:Math.round(num(raw.videoHeight,1080,0,4320)),fps:Math.round(num(raw.fps,0,0,60)),mute:raw.mute===true,bitrate:Math.round(num(raw.bitrate,192,32,320)),start:num(raw.start,0,0,1e8),end:num(raw.end,0,0,1e8),pdfMode:['range','split','select','rotate','delete'].includes(raw.pdfMode)?raw.pdfMode:'merge',pdfPages:typeof raw.pdfPages==='string'?raw.pdfPages.slice(0,10000):'',pdfRotation:raw.pdfRotation===180||raw.pdfRotation===270?raw.pdfRotation:90,dataMode:raw.dataMode==='minify'?'minify':'pretty'};
}
