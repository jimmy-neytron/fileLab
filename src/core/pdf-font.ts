export async function loadPdfUnicodeFont():Promise<Uint8Array>{
 if(typeof window==='undefined'&&typeof self==='undefined'){
  const moduleName='node:fs/promises';
  const {readFile}=await import(/* @vite-ignore */ moduleName);
  return new Uint8Array(await readFile(new URL('../../node_modules/@fontsource/roboto/files/roboto-cyrillic-400-normal.woff',import.meta.url)));
 }
 const url=new URL('../../node_modules/@fontsource/roboto/files/roboto-cyrillic-400-normal.woff',import.meta.url);
 const response=await fetch(url);
 if(!response.ok)throw new Error('Не удалось загрузить шрифт PDF.');
 return new Uint8Array(await response.arrayBuffer());
}
