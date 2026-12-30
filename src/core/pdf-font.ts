import fontUrl from '@fontsource/roboto/files/roboto-cyrillic-400-normal.woff?url';

/** Bundled Unicode font URL: Vite emits an asset and includes it in the offline precache. */
export async function loadPdfUnicodeFont():Promise<Uint8Array>{
 const response=await fetch(fontUrl);
 if(!response.ok)throw new Error('Не удалось загрузить локальный шрифт PDF.');
 return new Uint8Array(await response.arrayBuffer());
}
