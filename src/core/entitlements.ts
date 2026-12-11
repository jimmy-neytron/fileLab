import type {Options,ToolId} from './types.ts';
export const batchLimit=(pro:boolean)=>pro?50:5;
export const presetLimit=(pro:boolean)=>pro?Infinity:3;
export const isPro=(account:{pro:boolean;until:string|null}|null,now=Date.now())=>Boolean(account?.pro&&account.until&&Date.parse(account.until)>now);
export function allowedOptions(tool:ToolId,options:Options,pro:boolean):Options{
 if(pro)return {...options};const result={...options};if(tool==='images')result.targetKB=0;
 if(tool==='video')result.fps=0;if(tool==='audio')result.bitrate=192;return result;
}
