import {test,expect,type Page} from '@playwright/test';
import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
const fixtureDir=join(process.cwd(),'tests/fixtures/images');
const fixtures=(await readdir(fixtureDir)).sort();
const fileInput=(page:Page)=>page.locator('input[type=file]');
const start=(page:Page)=>page.locator('.settings-footer .primary');
const results=(page:Page)=>page.locator('.task-row[data-status=done]');
async function saveResult(page:Page,index=0){const pending=page.waitForEvent('download');await page.getByTitle('Скачать результат').nth(index).click();const file=await pending;return {name:file.suggestedFilename(),bytes:await readFile((await file.path())!)};}
async function inspectImage(page:Page,bytes:Buffer,mime:string){return page.evaluate(async ({bytes,mime})=>{const blob=new Blob([new Uint8Array(bytes)],{type:mime});const img=await createImageBitmap(blob);try{const canvas=new OffscreenCanvas(img.width,img.height);const ctx=canvas.getContext('2d')!;ctx.drawImage(img,0,0);return {width:img.width,height:img.height,pixel:Array.from(ctx.getImageData(0,0,1,1).data)};}finally{img.close();}},{bytes:[...bytes],mime});}
for(const format of ['jpeg','png','webp'])test(`images: all input formats → ${format.toUpperCase()}, download and decode`,async({page})=>{
 await page.goto('/images');await page.getByRole('button',{name:format.toUpperCase(),exact:true}).click();
 // Free supports five files per batch. Exercise multiple successive batches and duplicate file names.
 for(let offset=0;offset<fixtures.length;offset+=5){
  const names=fixtures.slice(offset,offset+5);const inputs=await Promise.all(names.map(async name=>({name,mimeType:'application/octet-stream',buffer:await readFile(join(fixtureDir,name))})));
  await fileInput(page).setInputFiles(inputs);await expect(page.locator('.file-row')).toHaveCount(names.length);await start(page).click();await expect(results(page)).toHaveCount(names.length,{timeout:90_000});
  for(const [i,name] of names.entries()){
   const file=await saveResult(page,i);const ext=format==='jpeg'?'jpg':format;expect(file.name).toBe(name.replace(/\.[^.]+$/,'.'+ext));
   if(format==='jpeg')expect([...file.bytes.subarray(0,2)]).toEqual([255,216]);else if(format==='png')expect([...file.bytes.subarray(0,4)]).toEqual([137,80,78,71]);else expect(file.bytes.subarray(8,12).toString()).toBe('WEBP');
   const decoded=await inspectImage(page,file.bytes,`image/${format}`);expect([decoded.width,decoded.height]).toEqual(name==='sample.ico'?[64,64]:name==='rotated.jpg'?[80,160]:[160,80]);
   if(name==='transparent.png'){expect(decoded.pixel[3]).toBe(format==='jpeg'?255:0);if(format==='jpeg')expect(Math.min(...decoded.pixel.slice(0,3))).toBeGreaterThan(240);}
  }
  await expect(page.getByAltText('Обработанное изображение')).toBeVisible();await page.getByTitle('На весь экран').click();await expect(page.getByRole('dialog')).toBeVisible();await page.keyboard.press('Escape');await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();
 }
});

test('JPEG worker fallback, damaged image, empty file and next valid task',async({page})=>{
 await page.addInitScript(()=>{window.Worker=class {constructor(){throw new Error('Worker unavailable');}} as unknown as typeof Worker;});
 await page.goto('/');const bytes=await readFile(join(fixtureDir,'rgb.jpg'));
 await fileInput(page).setInputFiles([{name:'фото.JPG',mimeType:'',buffer:bytes},{name:'broken.jpeg',mimeType:'image/jpeg',buffer:Buffer.from('broken')},{name:'empty.jpg',mimeType:'image/jpeg',buffer:Buffer.alloc(0)},{name:'next.jfif',mimeType:'image/jpg',buffer:bytes}]);
 await expect(page).toHaveURL(/\/images$/);await expect(page.locator('.file-row')).toHaveCount(3);await page.getByRole('button',{name:'JPEG',exact:true}).click();await start(page).click();await expect(results(page)).toHaveCount(2,{timeout:90_000});await expect(page.locator('.task-row[data-status=error]')).toHaveCount(1);
 const downloaded=await saveResult(page,1);expect(downloaded.name).toBe('next.jpg');expect((await inspectImage(page,downloaded.bytes,'image/jpeg')).width).toBe(160);
 await page.getByTitle('Повторить').click();await expect(page.locator('.task-row[data-status=error]')).toHaveCount(1);
});
