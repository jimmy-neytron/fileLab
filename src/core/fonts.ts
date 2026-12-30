import {fontKind,encodeWoff,decodeWoff,validateWoff2,validateSfnt} from './woff.ts';
import {outputName} from './utils.ts';
import type {Result} from './types.ts';
export async function convertFont(file:File,target:string,progress:(p:number,m:string)=>void):Promise<Result>{
 if(file.size>64*1024*1024)throw new Error('Превышен допустимый размер шрифта.');
 let bytes=new Uint8Array(await file.arrayBuffer());const source=fontKind(bytes);
 if(!['woff','woff2','ttf','otf','sfnt'].includes(target))throw new Error('Неизвестный выходной формат шрифта.');
 if(source==='woff2')validateWoff2(bytes);
 if(source==='woff'){progress(25,'Чтение шрифта');bytes=new Uint8Array(await decodeWoff(bytes));}
 if(source==='woff2'){progress(25,'Чтение шрифта');const {decompress}=await import('woff2-encoder');bytes=new Uint8Array(await decompress(bytes));}
 validateSfnt(bytes);const actual=fontKind(bytes);
 if(target==='sfnt')target=actual;
 if((target==='ttf'||target==='otf')&&actual!==target)throw new Error(`Шрифт содержит контуры ${actual.toUpperCase()}. Для сохранения качества выберите ${actual.toUpperCase()}, WOFF или WOFF2. Преобразование типа контуров не выполняется.`);
 progress(65,'Преобразование шрифта');
 if(target==='woff')bytes=new Uint8Array(await encodeWoff(bytes));
 if(target==='woff2'){const {compress}=await import('woff2-encoder');bytes=new Uint8Array(await compress(bytes));validateWoff2(bytes);}
 if(fontKind(bytes)!==target)throw new Error('Кодек вернул неверный формат.');
 return {name:outputName(file.name,target),blob:new Blob([bytes],{type:`font/${target}`}),inputBytes:file.size,note:'Формы символов сохранены. Дополнительные метаданные и цифровые подписи могут измениться.'};
}
