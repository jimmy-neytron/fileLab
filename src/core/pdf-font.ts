/** Font loaders are split so Node tests need no Vite-specific ?url resolution. */
export async function loadPdfUnicodeFonts():Promise<{latin:Uint8Array;cyrillic:Uint8Array}>{
 if(typeof window==='undefined'&&typeof self==='undefined'){
  const nodeModule='node:fs/promises';
  const {readFile}=await import(/* @vite-ignore */ nodeModule);
  const path=(name:string)=>new URL('../../node_modules/@fontsource/roboto/files/'+name,import.meta.url);
  return {
   latin:new Uint8Array(await readFile(path('roboto-latin-400-normal.woff'))),
   cyrillic:new Uint8Array(await readFile(path('roboto-cyrillic-400-normal.woff')))
  };
 }
 return import('./pdf-font-browser.ts').then(module=>module.loadBundledPdfFonts());
}
