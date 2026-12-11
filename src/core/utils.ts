export const uid=()=>crypto.randomUUID();
export const extension=(name:string)=>name.split('.').pop()?.toLowerCase()||'';
export const stem=(name:string)=>name.replace(/\.[^.]+$/,'');
export const outputName=(name:string,ext:string)=>`${stem(name)||'file'}.${ext==='jpeg'?'jpg':ext}`;
export const formatBytes=(n:number)=>{const sign=n<0?'−':'';const v=Math.abs(n);if(v<1024)return `${sign}${v} Б`;if(v<1048576)return `${sign}${(v/1024).toFixed(v<10240?1:0)} КБ`;if(v<1073741824)return `${sign}${(v/1048576).toFixed(2)} МБ`;return `${sign}${(v/1073741824).toFixed(2)} ГБ`;};
export const savings=(a:number,b:number)=>a?Math.round((1-b/a)*100):0;
export function fitDimensions(width:number,height:number,maxSide:number){const scale=maxSide>0?Math.min(1,maxSide/Math.max(width,height)):1;return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};}
export function uniqueName(name:string,used:Set<string>){const safe=name.replace(/[\\/\u0000-\u001f]/g,'_').replace(/^\.+$/,'file')||'file';let candidate=safe;let i=2;const dot=safe.lastIndexOf('.');const base=dot>0?safe.slice(0,dot):safe;const ext=dot>0?safe.slice(dot):'';while(used.has(candidate.toLowerCase()))candidate=`${base}-${i++}${ext}`;used.add(candidate.toLowerCase());return candidate;}
export function canShareFile(blob:Blob,name:string){try{return typeof navigator.canShare==='function'&&navigator.canShare({files:[new File([blob],name,{type:blob.type})]});}catch{return false;}}
export async function shareFile(blob:Blob,name:string){if(!canShareFile(blob,name))throw new Error('Share unavailable');await navigator.share({files:[new File([blob],name,{type:blob.type})],title:name});}
export function download(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
export function readLocal<T>(key:string,fallback:T):T{try {const value=localStorage.getItem(`filelab:${key}`);return value?JSON.parse(value) as T:fallback;}catch{return fallback;}}
export function writeLocal(key:string,value:unknown){try{localStorage.setItem(`filelab:${key}`,JSON.stringify(value));}catch{ /* Storage disabled; session still works. */ }}
export const errorText=(e:unknown)=>e instanceof Error?e.message:String(e);

/** Russian noun forms for quantities shown in the interface. */
export function plural(n:number,forms:readonly [string,string,string]):string {
  const v=Math.abs(Math.trunc(n));const last=v%10;const tens=v%100;
  return forms[tens>=11&&tens<=14?2:last===1?0:last>=2&&last<=4?1:2];
}
/** Keep implementation diagnostics in the developer console, not in product copy. */
export function productError(e:unknown,fallback?:string,tool?:string):string {
  console.error('[FileLab]',e);
  if(fallback)return fallback;
  const message=errorText(e);
  if(/(?:не удалось загрузить FFmpeg|FFmpeg загружен не полностью|манифест FFmpeg|формат FFmpeg WASM|fetch|network|loading chunk|failed to load|dynamically imported module)/i.test(message))return 'Не удалось подготовить инструменты. Проверьте подключение к интернету и повторите попытку.';
  if(/HEIC|HEIF/i.test(message))return 'Формат HEIC/HEIF пока не поддерживается. Выберите изображение в JPG или PNG.';
  if(/60 мегапикселей/.test(message))return 'Изображение слишком большое. Допустимо до 60 мегапикселей и 16 384 px по стороне.';
  if(/не поддерживает экспорт/i.test(message))return 'Этот браузер не поддерживает выбранный выходной формат. Выберите JPEG или PNG либо откройте FileLab в другом браузере.';
  if(/Диапазон страниц/.test(message))return 'Указанные страницы отсутствуют в документе. Проверьте диапазон.';
  if(/контуры (TTF|OTF)/.test(message)){const actual=message.match(/контуры (TTF|OTF)/)?.[1];return `Для этого шрифта выберите ${actual}, WOFF, WOFF2 или «Авто TTF/OTF».`};
  if(/(?:out of memory|allocation failed|memory access out of bounds)/i.test(message))return 'Недостаточно памяти для обработки. Закройте лишние вкладки или выберите файл меньшего размера.';
  const copy:Record<string,string>={images:'Не удалось обработать изображение. Проверьте формат и попробуйте другой файл.',fonts:'Не удалось преобразовать шрифт. Проверьте исходный файл и выбранный формат.',video:'Не удалось обработать видео. Проверьте файл и попробуйте изменить параметры.',audio:'Не удалось обработать аудио. Проверьте, что в файле есть звуковая дорожка.',pdf:'Не удалось открыть документ. Проверьте, что PDF не повреждён и не защищён паролем.',svg:'Не удалось оптимизировать SVG. Проверьте содержимое файла.',archives:'Не удалось создать архив. Попробуйте уменьшить количество или размер файлов.',data:'Не удалось прочитать данные. Проверьте синтаксис и формат файла.'};
  return copy[tool||'']||'Не удалось обработать файл. Проверьте параметры и повторите попытку.';
}
