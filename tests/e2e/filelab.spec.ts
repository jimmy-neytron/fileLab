import { test, expect, type Page } from '@playwright/test';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { PDFDocument } from 'pdf-lib';
import { unzipSync } from 'fflate';
const input = (page: Page) => page.locator('input[type=file]');
const start = (page: Page) => page.locator('.settings-footer .primary');
const done = (page: Page, count = 1) => expect(page.getByTitle('Скачать результат')).toHaveCount(count, {timeout: 100_000});
const download = async (page: Page, index = 0) => {
  const pending = page.waitForEvent('download');
  await page.getByTitle('Скачать результат').nth(index).click();
  const file = await pending;
  return { name: file.suggestedFilename(), bytes: await readFile((await file.path())!) };
};
const file = (name: string, mimeType: string, buffer: Buffer | string) => ({name,mimeType,buffer:Buffer.isBuffer(buffer)?buffer:Buffer.from(buffer)});
async function png(page: Page) {
  return Buffer.from(await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(600, 300); const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#3863ea'; ctx.fillRect(0,0,600,300); ctx.fillStyle='#fdfefd';ctx.fillRect(0,0,300,150);
    return Array.from(new Uint8Array(await (await canvas.convertToBlob({type:'image/png'})).arrayBuffer()));
  }));
}
async function select(page: Page, id: string, label: string) { await page.locator(`#${id}`).click(); await page.getByRole('option', {name:label,exact:true}).click(); }

test('dashboard, navigation, mobile, both themes and dropdown keyboard', async ({page})=>{
  await page.goto('/'); await expect(page.getByText('Личное пространство',{exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Изображения',exact:true}).click();
  await expect(page.locator('select')).toHaveCount(0); await page.locator('#maxside').focus();
  await page.keyboard.press('Enter');await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('End');await page.keyboard.press('Enter');await expect(page.locator('#maxside')).toContainText('400 px');
  await page.locator('#maxside').click();await page.keyboard.press('Escape');await expect(page.getByRole('listbox')).toHaveCount(0);
  await page.locator('#maxside').click();await page.getByRole('heading',{name:'Параметры'}).click();await expect(page.getByRole('listbox')).toHaveCount(0);
  await page.getByTitle('Сбросить настройки').click();await expect(page.locator('#maxside')).toContainText('Оригинальный размер');
  await page.locator('.theme-switch').click();const theme=await page.locator('html').getAttribute('data-theme');await page.reload();await expect(page.locator('html')).toHaveAttribute('data-theme',theme!);
  await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Меню',exact:true}).click();await page.getByRole('button',{name:'Видео',exact:true}).click();await select(page,'height','720p');await expect(page.locator('#height')).toContainText('720p');await expect(page.locator('#fps')).toBeDisabled();
});

test('images: batch, download, ZIP, history, presets, reload', async ({page})=>{
  await page.goto('/');const bytes=await png(page);await input(page).setInputFiles([file('a.png','image/png',bytes),file('b.png','image/png',bytes)]);
  await expect(page).toHaveURL(/\/images$/);await select(page,'maxside','400 px');
  await start(page).click();await done(page,2);const result=await download(page);expect(result.name).toBe('a.webp');expect(result.bytes.subarray(8,12).toString()).toBe('WEBP');
  await expect(page.getByAltText('Обработанное изображение')).toBeVisible();
  await page.getByTitle('На весь экран').click();const modal=page.getByRole('dialog',{name:'Полноэкранное сравнение'});await expect(modal).toBeVisible();await modal.getByRole('button',{name:'Шторка'}).click();await expect(modal.getByRole('slider',{name:'Граница сравнения'})).toBeVisible();await modal.getByRole('button',{name:'Оригинал',exact:true}).click();await expect(modal.getByAltText('Исходное изображение')).toBeVisible();await expect(modal.getByAltText('Обработанное изображение')).toHaveCount(0);await page.keyboard.press('Escape');await expect(modal).toHaveCount(0);
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:'ZIP',exact:true}).click();const archive=await pending;const entries=unzipSync(await readFile((await archive.path())!));expect(Object.keys(entries).sort()).toEqual(['a.webp','b.webp']);
  await page.getByRole('button',{name:'Сохранить пресет',exact:true}).click();await page.getByRole('textbox',{name:'Название пресета'}).fill('Тест');await page.getByRole('button',{name:'Сохранить',exact:true}).click();
  await page.goto('/#presets');await expect(page.getByText('Тест',{exact:true})).toBeVisible();await page.locator('.history-row').filter({hasText:'Тест'}).getByRole('button',{name:'Применить'}).click();await expect(page.locator('#maxside')).toContainText('400 px');
  await page.goto('/#history');await expect(page.locator('.history-row')).toHaveCount(2);await page.reload();await expect(page.locator('.history-row')).toHaveCount(2);
});

test('bad input does not block the next job; retry and removal',async({page})=>{
  await page.goto('/images');const bytes=await png(page);await input(page).setInputFiles([file('bad.png','image/png','not an image'),file('good.png','image/png',bytes)]);await start(page).click();await done(page);await expect(page.getByTitle('Повторить')).toHaveCount(1);await page.getByTitle('Повторить').click();await expect(page.getByTitle('Повторить')).toHaveCount(1);await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();await expect(page.locator('.task-row')).toHaveCount(0);
});

test('archive, PDF merge/range, SVG and JSON/YAML',async({page})=>{
  await page.goto('/#archives');await input(page).setInputFiles([file('x.txt','text/plain','one'),file('x.txt','text/plain','two')]);await start(page).click();await done(page);let r=await download(page);expect(Object.keys(unzipSync(r.bytes)).sort()).toEqual(['x-2.txt','x.txt']);
  const pdf=await PDFDocument.create();pdf.addPage();pdf.addPage();const bytes=Buffer.from(await pdf.save());await page.goto('/#pdf');await input(page).setInputFiles([file('a.pdf','application/pdf',bytes),file('b.pdf','application/pdf',bytes)]);await start(page).click();await done(page);r=await download(page);expect((await PDFDocument.load(r.bytes)).getPageCount()).toBe(4);await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();await page.getByRole('button',{name:'Извлечь диапазон'}).click();await page.getByLabel('Первая страница').fill('2');await input(page).setInputFiles(file('a.pdf','application/pdf',bytes));await start(page).click();await done(page);r=await download(page);expect((await PDFDocument.load(r.bytes)).getPageCount()).toBe(1);
  await page.goto('/#svg');await input(page).setInputFiles(file('test.svg','image/svg+xml','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><!-- comment --><rect width="10" height="10" fill="red" /></svg>'));await start(page).click();await done(page);r=await download(page);expect(r.bytes.toString()).toContain('viewBox');expect(r.bytes.toString()).not.toContain('comment');
  await page.goto('/#data');await input(page).setInputFiles(file('test.yaml','application/yaml','hello: world\ncount: 3\n'));await start(page).click();await done(page);r=await download(page);expect(JSON.parse(r.bytes.toString())).toEqual({hello:'world',count:3});await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();await page.getByRole('button',{name:'YAML',exact:true}).click();await input(page).setInputFiles(file('test.json','application/json','{"hello":"world"}'));await start(page).click();await done(page);r=await download(page);expect(r.name).toBe('test.yaml');expect(r.bytes.toString()).toContain('hello: world');
});

test('font conversion and preview',async({page})=>{
 const font=process.env.FILELAB_TEST_FONT||'/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';test.skip(!existsSync(font),'Set FILELAB_TEST_FONT to a local TTF fixture');await page.goto('/#fonts');await input(page).setInputFiles(file('sample.ttf','font/ttf',await readFile(font)));await start(page).click();await done(page);const r=await download(page);expect(r.bytes.subarray(0,4).toString()).toBe('wOF2');await expect(page.locator('.font-preview')).toHaveCount(2);await expect(page.locator('.font-preview').last()).toHaveCSS('font-family',/FileLabPreview/);await page.getByTitle('На весь экран').click();await expect(page.getByRole('dialog').locator('.font-preview')).toHaveCount(2);await page.keyboard.press('Escape');await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();await page.getByRole('button',{name:'Авто TTF/OTF'}).click();await input(page).setInputFiles(file('sample.woff2','font/woff2',r.bytes));await start(page).click();await done(page);const decoded=await download(page);expect(decoded.bytes.subarray(0,4)).toEqual(Buffer.from([0,1,0,0]));
});

test('video and audio through browser FFmpeg; cancel then retry',async({page})=>{
 test.skip(spawnSync('ffmpeg',['-version']).status!==0,'Install native ffmpeg to generate the test fixture');const dir=await mkdtemp(join(tmpdir(),'filelab-e2e-'));try{const path=join(dir,'fixture.mp4');const p=spawnSync('ffmpeg',['-v','error','-y','-f','lavfi','-i','testsrc2=size=320x240:rate=24','-f','lavfi','-i','sine=frequency=440','-t','1.5','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',path]);expect(p.status).toBe(0);const bytes=await readFile(path);
 await page.goto('/#video');await select(page,'height','360p');await expect(page.locator('#fps')).toBeDisabled();await input(page).setInputFiles(file('fixture.mp4','video/mp4',bytes));await start(page).click();await page.getByTitle('Отменить').click();await expect(page.getByText(/Отменено/)).toBeVisible();await page.getByTitle('Повторить').click();await done(page);let r=await download(page);expect(r.bytes.subarray(4,8).toString()).toBe('ftyp');await page.getByTitle('На весь экран').click();await expect(page.getByRole('dialog').locator('video')).toHaveCount(2);await page.keyboard.press('Escape');
 await page.goto('/#audio');await expect(page.locator('#bitrate')).toBeDisabled();await input(page).setInputFiles(file('fixture.mp4','video/mp4',bytes));await start(page).click();await done(page);r=await download(page);expect(r.name).toBe('fixture.mp3');expect(r.bytes.length).toBeGreaterThan(100);
 }finally{await rm(dir,{recursive:true,force:true});}
});


test('product copy does not expose implementation details',async({page})=>{
  await page.goto('/#settings');
  await expect(page.getByRole('heading',{name:'Настройки',exact:true})).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/Supabase|VITE_SUPABASE|npm install|v0\.1\./i);
  await page.goto('/#video');
  await expect(page.locator('body')).not.toContainText(/FFmpeg|WASM|npm install/i);
});

test('upload layout, processing and reduced motion without screen effects',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/images');
  const bytes=await png(page);
  const zone=page.locator('.workspace-dropzone');
  await expect(zone).not.toHaveClass(/is-compact/);
  await input(page).setInputFiles(file('first.png','image/png',bytes));
  await expect(zone).toHaveClass(/is-compact/);
  await expect(page.locator('.upload-wave, .aurora-layer, .winter-halo')).toHaveCount(0);
  await input(page).setInputFiles(file('second.png','image/png',bytes));
  await expect(page.locator('.file-row')).toHaveCount(2);
  await start(page).click();
  await done(page,2);
  await expect(zone).not.toHaveClass(/is-compact/);
  await expect(page.locator('.task-row[data-status=done]')).toHaveCount(2);
  await expect(page.locator('#result-preview')).toBeVisible();
  await page.getByTitle('На весь экран').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:390,height:844});
  await input(page).setInputFiles(file('third.png','image/png',bytes));
  await expect(zone).toHaveClass(/is-compact/);
  await expect(page.locator('.upload-wave')).toHaveCount(0);
  await expect(zone.locator('button')).toBeVisible();
  await expect(zone).toHaveCSS('transition-duration','0s');
  await page.getByRole('button',{name:'Удалить файл'}).click();
  await expect(zone).not.toHaveClass(/is-compact/);
  await input(page).setInputFiles(file('wrong.txt','text/plain','x'));
  await expect(page.locator('.upload-wave')).toHaveCount(0);
  await expect(page.locator('.file-row')).toHaveCount(0);
});

test('snow controls, queue without screen effects and reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/#settings');
  const modes=page.getByRole('group',{name:'Зимнее оформление'});
  await modes.getByRole('button',{name:'Вкл.',exact:true}).click();
  await expect(page.locator('canvas.snow-field')).toBeVisible();
  await expect(page.locator('.winter-halo, .aurora-layer')).toHaveCount(0);
  await expect(page.locator('.ambient-effects')).toHaveCSS('pointer-events','none');
  await page.reload();
  await expect(modes.getByRole('button',{name:'Вкл.',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('canvas.snow-field')).toBeVisible();
  await page.getByRole('button',{name:'Выключить зимнее оформление'}).click();
  await expect(page.locator('.snow-field')).toHaveCount(0);
  await page.goto('/images');
  const bytes=await png(page);
  await input(page).setInputFiles(file('glow.png','image/png',bytes));
  await start(page).click();await done(page);
  await expect(page.locator('.ambient-effects, .upload-wave, .aurora-layer, .winter-halo')).toHaveCount(0);
  await input(page).setInputFiles(file('broken.png','image/png','invalid'));
  await start(page).click();
  await expect(page.locator('.task-row[data-status=error]')).toHaveCount(1);
  await expect(page.locator('.ambient-effects, .upload-wave, .aurora-layer, .winter-halo')).toHaveCount(0);
  await page.getByRole('button',{name:'Включить зимнее оформление'}).click();
  await expect(page.locator('.snow-field')).toHaveCount(1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.ambient-effects')).toHaveCount(0);
});


test('Free limits and protected administration',async({page})=>{
 await page.goto('/images');const bytes=await png(page);await input(page).setInputFiles(Array.from({length:7},(_,i)=>file(`${i}.png`,'image/png',bytes)));await expect(page.locator('.file-row')).toHaveCount(5);await expect(page.locator('#target')).toBeDisabled();await page.goto('/pro');await expect(page.getByRole('heading',{name:'FileLab Pro'})).toBeVisible();await expect(page.getByText('До 50 файлов за операцию')).toBeVisible();await page.goto('/admin');await expect(page.getByRole('heading',{name:'Раздел недоступен'})).toBeVisible();
});

test('PDF split ZIP and ordered selection',async({page})=>{
 const doc=await PDFDocument.create();for(const width of [100,200,300])doc.addPage([width,400]);
 const bytes=Buffer.from(await doc.save());
 await page.goto('/#pdf');
 await page.getByRole('button',{name:'Разделить PDF',exact:true}).click();
 await input(page).setInputFiles(file('sample.pdf','application/pdf',bytes));await start(page).click();await done(page);
 const zip=await download(page);expect(zip.name).toBe('pdf-pages.zip');
 const entries=unzipSync(zip.bytes);expect(Object.keys(entries)).toHaveLength(3);
 for(const [index,entry] of Object.values(entries).entries()){const pdf=await PDFDocument.load(entry);expect(pdf.getPageCount()).toBe(1);expect(pdf.getPage(0).getWidth()).toBe((index+1)*100);}
 await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();
 await page.getByRole('button',{name:'Выбрать страницы',exact:true}).click();await page.getByLabel('Номера страниц',{exact:true}).fill('3,1');
 await input(page).setInputFiles(file('sample.pdf','application/pdf',bytes));await start(page).click();await done(page);
 const result=await PDFDocument.load((await download(page)).bytes);expect(result.getPages().map(p=>p.getWidth())).toEqual([300,100]);
});

test('PDF rotate and delete selected pages',async({page})=>{
 const doc=await PDFDocument.create();for(const width of [100,200,300])doc.addPage([width,400]);
 const bytes=Buffer.from(await doc.save());
 await page.goto('/#pdf');
 await page.getByRole('button',{name:'Повернуть страницы',exact:true}).click();
 await page.getByLabel('Номера страниц',{exact:true}).fill('2');
 await page.getByRole('button',{name:'180°',exact:true}).click();
 await input(page).setInputFiles(file('sample.pdf','application/pdf',bytes));await start(page).click();await done(page);
 const rotated=await PDFDocument.load((await download(page)).bytes);expect(rotated.getPages().map(p=>p.getRotation().angle)).toEqual([0,180,0]);
 await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();
 await page.getByRole('button',{name:'Удалить страницы',exact:true}).click();
 await page.getByLabel('Номера страниц',{exact:true}).fill('2');
 await input(page).setInputFiles(file('sample.pdf','application/pdf',bytes));await start(page).click();await done(page);
 const deleted=await PDFDocument.load((await download(page)).bytes);expect(deleted.getPages().map(p=>p.getWidth())).toEqual([100,300]);
});

test('PDF numbering and watermark download',async({page})=>{
 const doc=await PDFDocument.create();doc.addPage();doc.addPage();const bytes=Buffer.from(await doc.save());
 await page.goto('/#pdf');await page.getByRole('button',{name:'Нумерация',exact:true}).click();
 await page.getByLabel('Начальный номер').fill('7');await page.getByLabel('Номера страниц',{exact:true}).fill('2');
 await input(page).setInputFiles(file('sample.pdf','application/pdf',bytes));await start(page).click();await done(page);
 let output=await PDFDocument.load((await download(page)).bytes);expect(output.getPageCount()).toBe(2);expect(output.getPage(1).node.Contents()).toBeTruthy();
 await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();await page.getByRole('button',{name:'Водяной знак',exact:true}).click();
 await page.getByLabel('Текст водяного знака').fill('Документ PDF 2026');await input(page).setInputFiles(file('sample.pdf','application/pdf',bytes));await start(page).click();await done(page);
 output=await PDFDocument.load((await download(page)).bytes);expect(output.getPage(1).node.Contents()).toBeTruthy();
});

test('DocLab image PDF roundtrip and text extraction',async({page})=>{
 await page.goto('/pdf');const image=await png(page);
 await page.getByRole('button',{name:'Изображения в PDF',exact:true}).click();
 await input(page).setInputFiles([file('a.png','image/png',image),file('b.png','image/png',image)]);
 await start(page).click();await done(page);
 const result=await download(page);expect((await PDFDocument.load(result.bytes)).getPageCount()).toBe(2);
 await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();
 await page.getByRole('button',{name:'PDF в изображения',exact:true}).click();
 await input(page).setInputFiles(file('roundtrip.pdf','application/pdf',result.bytes));
 await start(page).click();await done(page);
 const archive=await download(page);expect(Object.keys(unzipSync(archive.bytes))).toHaveLength(2);
 await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();
 const doc=await PDFDocument.create();doc.addPage([300,400]).drawText('FileLab sample');
 await page.getByRole('button',{name:'Извлечь текст',exact:true}).click();
 await input(page).setInputFiles(file('text.pdf','application/pdf',Buffer.from(await doc.save())));
 await start(page).click();await done(page);
 expect((await download(page)).bytes.toString()).toContain('FileLab sample');
});
test('DocLab raster redaction removes original page content',async({page})=>{
 const doc=await PDFDocument.create();doc.addPage([300,400]).drawText('SECRET_TOKEN',{x:20,y:200});
 await page.goto('/pdf');await page.getByRole('button',{name:'Редакция областей',exact:true}).click();
 await page.getByPlaceholder('10,20,30,10').fill('0,0,100,100');
 await input(page).setInputFiles(file('secret.pdf','application/pdf',Buffer.from(await doc.save())));
 await start(page).click();await done(page);
 const result=await download(page);expect(result.name).toBe('redacted-raster.pdf');
 expect(result.bytes.includes(Buffer.from('SECRET_TOKEN'))).toBe(false);
 await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();
 await page.getByRole('button',{name:'Извлечь текст',exact:true}).click();
 await input(page).setInputFiles(file('redacted.pdf','application/pdf',result.bytes));
 await start(page).click();await done(page);
 expect((await download(page)).bytes.toString()).not.toContain('SECRET_TOKEN');
});

test('DocLab comparison and raster scan operations',async({page})=>{
 const make=async(text:string)=>{const doc=await PDFDocument.create();doc.addPage([300,400]).drawText(text);return Buffer.from(await doc.save());};
 const a=await make('Before'),b=await make('After');
 await page.goto('/pdf');await page.getByRole('button',{name:'Сравнить PDF',exact:true}).click();
 await input(page).setInputFiles([file('a.pdf','application/pdf',a),file('b.pdf','application/pdf',b)]);
 await start(page).click();await done(page);
 const report=JSON.parse((await download(page)).bytes.toString());
 expect(report.changes[0].status).toBe('changed');expect(report.visual[0].status).toBe('changed');
 for(const [operation,name] of [['Сжатие PDF','optimized-raster.pdf'],['Обработка сканов','scan.pdf']]){
  await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();
  await page.getByRole('button',{name:operation,exact:true}).click();
  await input(page).setInputFiles(file('a.pdf','application/pdf',a));
  await start(page).click();await done(page);
  const result=await download(page);expect(result.name).toBe(name);
  expect((await PDFDocument.load(result.bytes)).getPageCount()).toBe(1);
 }
});
test('DocLab English OCR on a generated image',async({page})=>{
 test.setTimeout(240000);
 await page.goto('/pdf');
 const bytes=Buffer.from(await page.evaluate(async()=>{
  const canvas=new OffscreenCanvas(1000,300),ctx=canvas.getContext('2d')!;
  ctx.fillStyle='white';ctx.fillRect(0,0,1000,300);ctx.fillStyle='black';ctx.font='80px sans-serif';ctx.fillText('HELLO WORLD',40,160);
  return Array.from(new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer()));
 }));
 await page.getByRole('button',{name:'OCR',exact:true}).click();
 await page.getByRole('button',{name:'Английский',exact:true}).click();
 await input(page).setInputFiles(file('ocr.png','image/png',bytes));
 await start(page).click();await expect(page.getByTitle('Скачать результат')).toHaveCount(1,{timeout:180000});
 expect((await download(page)).bytes.toString()).toMatch(/HELLO\s+WORLD/i);
});
