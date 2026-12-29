import {test,expect} from '@playwright/test';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
for(const [type,path] of [['ttf',process.env.FILELAB_TEST_FONT||'/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'],['otf',(process.env.FILELAB_TEST_OTF||['/usr/share/fonts/truetype/adf/AccanthisADFStd-Regular.otf','/usr/share/fonts/opentype/adf/AccanthisADFStd-Regular.otf'].find(existsSync)||'/usr/share/fonts/truetype/adf/AccanthisADFStd-Regular.otf')]] as const){
 for(const format of ['woff','woff2'])test(`font: ${type} → ${format} → original outlines`,async({page})=>{
  test.skip(!existsSync(path),'Install test font locally');test.setTimeout(150_000);
  page.on('console',message=>{if(message.type()==='error'||message.type()==='warning')console.log('[font browser]',message.text());});
  page.on('pageerror',error=>console.log('[font pageerror]',error.message));
  page.on('requestfailed',request=>console.log('[font requestfailed]',request.url().slice(0,250),request.failure()?.errorText));
  await page.goto('/fonts');await page.getByRole('button',{name:format.toUpperCase(),exact:true}).click();
  await page.locator('input[type=file]').setInputFiles({name:'sample.'+type,mimeType:'application/octet-stream',buffer:await readFile(path)});await page.locator('.settings-footer .primary').click();
  await expect(page.locator('.task-row[data-status=done], .task-row[data-status=error]')).toHaveCount(1,{timeout:100_000});expect(await page.locator('.task-row').innerText()).not.toContain('Ошибка');await expect(page.locator('.task-row[data-status=done]')).toHaveCount(1);let pending=page.waitForEvent('download');await page.getByTitle('Скачать результат').click();let d=await pending;const packed=await readFile((await d.path())!);expect(packed.subarray(0,4).toString()).toBe(format==='woff'?'wOFF':'wOF2');await expect(page.locator('.font-preview')).toHaveCount(2);
  await page.getByRole('button',{name:'Убрать завершённые задачи'}).click();await page.getByRole('button',{name:'Авто TTF/OTF',exact:true}).click();await page.locator('input[type=file]').setInputFiles({name:'sample.'+format,mimeType:'application/octet-stream',buffer:packed});await page.locator('.settings-footer .primary').click();
  await expect(page.locator('.task-row[data-status=done], .task-row[data-status=error]')).toHaveCount(1,{timeout:100_000});expect(await page.locator('.task-row').innerText()).not.toContain('Ошибка');await expect(page.locator('.task-row[data-status=done]')).toHaveCount(1);pending=page.waitForEvent('download');await page.getByTitle('Скачать результат').click();d=await pending;expect(d.suggestedFilename()).toBe('sample.'+type);const result=await readFile((await d.path())!);expect(result.subarray(0,4)).toEqual(type==='ttf'?Buffer.from([0,1,0,0]):Buffer.from('OTTO'));await expect(page.locator('.font-preview')).toHaveCount(2);
 });
}
