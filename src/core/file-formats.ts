import type { ToolId } from './types.ts';

const extensions: Record<Exclude<ToolId,'archives'>, readonly string[]> = {
  images: ['jpg','jpeg','jpe','jfif','png','webp','avif','bmp','dib','gif','ico','heic','heif','tiff','tif'],
  video: ['mp4','mov','m4v','webm','mkv','avi','mpeg','mpg','3gp','ts','mts','m2ts','flv','ogv','wmv'],
  audio: ['mp3','wav','wave','ogg','oga','opus','flac','m4a','aac','aif','aiff','wma','amr'],
  fonts: ['ttf','otf','woff','woff2'], pdf: ['pdf'], svg: ['svg'], data: ['json','yaml','yml'],
};
export const fileExtension=(name:string)=>/\.([^.]+)$/.exec(name)?.[1].toLowerCase()||'';
export function identifyFile(file:Pick<File,'name'|'type'>):ToolId {
  const ext=fileExtension(file.name);
  for(const [tool,values] of Object.entries(extensions))if(values.includes(ext))return tool as ToolId;
  const mime=file.type.toLowerCase().split(';')[0].trim();
  if(mime==='image/svg+xml')return 'svg';
  if(mime.startsWith('image/'))return 'images';
  if(mime.startsWith('video/'))return 'video';
  if(mime.startsWith('audio/'))return 'audio';
  if(mime.startsWith('font/'))return 'fonts';
  if(mime==='application/pdf')return 'pdf';
  if(['application/json','application/yaml','text/yaml','text/x-yaml','application/x-yaml'].includes(mime))return 'data';
  return 'archives';
}
export function acceptsFile(tool:ToolId,file:Pick<File,'name'|'type'>):boolean {
  const detected=identifyFile(file);
  return tool==='archives'||detected===tool||(tool==='pdf'&&['jpg','jpeg','png','webp'].includes(fileExtension(file.name)))||(tool==='audio'&&detected==='video')||(tool==='video'&&fileExtension(file.name)==='gif');
}
export const imageMime=(name:string):string=>({jpg:'image/jpeg',jpeg:'image/jpeg',jpe:'image/jpeg',jfif:'image/jpeg',png:'image/png',webp:'image/webp',avif:'image/avif',bmp:'image/bmp',dib:'image/bmp',gif:'image/gif',ico:'image/x-icon',svg:'image/svg+xml'} as Record<string,string>)[fileExtension(name)]||'';
export function imageSource(blob:Blob,name:string):Blob {
  const mime=imageMime(name);
  return mime&&blob.type!==mime?blob.slice(0,blob.size,mime):blob;
}
