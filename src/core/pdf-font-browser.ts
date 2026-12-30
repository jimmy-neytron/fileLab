import latinUrl from '@fontsource/roboto/files/roboto-latin-400-normal.woff?url';
import cyrillicUrl from '@fontsource/roboto/files/roboto-cyrillic-400-normal.woff?url';

/** Vite emits both subsets as same-origin files, included in the PWA precache. */
export async function loadBundledPdfFonts():Promise<{latin:Uint8Array;cyrillic:Uint8Array}>{
 const responses=await Promise.all([fetch(latinUrl),fetch(cyrillicUrl)]);
 if(responses.some(response=>!response.ok))throw new Error('Не удалось загрузить локальные шрифты PDF.');
 const [latin,cyrillic]=await Promise.all(responses.map(response=>response.arrayBuffer()));
 return {latin:new Uint8Array(latin),cyrillic:new Uint8Array(cyrillic)};
}
