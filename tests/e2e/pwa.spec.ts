import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { unzipSync } from 'fflate';
import { signOfflineLicense } from '../../supabase/functions/_shared/offline-license';
import { verifyOfflineLicense } from '../../src/core/offline-license';

test.use({ serviceWorkers: 'allow' });
const signingKey = process.env.FILELAB_TEST_OFFLINE_PRO_PRIVATE_KEY;
const testPublicKey = process.env.VITE_FILELAB_OFFLINE_PRO_PUBLIC_KEY;

async function prepare(page: Page) {
  await page.route('https://**/*', route => route.abort());
  await page.goto('/settings');
  await expect(page.getByText('Готово к работе без интернета', { exact: true })).toBeVisible({ timeout: 120_000 });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
}

type TestFile = {name: string; mimeType: string; buffer: Buffer};

async function convert(page: Page, route: string, input: TestFile, resultName: string, format?: string, keepPage=false) {
  if(!keepPage)await page.goto('/' + route);
  if(format)await page.getByRole('button',{name:format,exact:true}).click();
  await page.locator('input[type=file]').setInputFiles(input);
  await page.locator('.settings-footer .primary').click();
  const result = page.getByTitle('Скачать результат');
  await expect(result.or(page.locator('.task-row').filter({hasText:'Ошибка'}))).toBeVisible({timeout:90000});
  await expect(result).toBeVisible();
  const pending = page.waitForEvent('download');
  await result.click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe(resultName);
  return readFile((await download.path())!);
}

function wav() {
  const samples = 16000;
  const bytes = Buffer.alloc(44 + samples * 2);
  bytes.write('RIFF'); bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write('WAVEfmt ', 8); bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(16000, 24); bytes.writeUInt32LE(32000, 28);
  bytes.writeUInt16LE(2, 32); bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36); bytes.writeUInt32LE(samples * 2, 40);
  for (let index = 0; index < samples; index++) bytes.writeInt16LE(Math.sin(index * Math.PI * 2 * 440 / 16000) * 8000, 44 + index * 2);
  return bytes;
}

test('a fresh offline build opens deep links and runs all file tools without warming individual engines', async ({ page, context }) => {
  test.setTimeout(240_000);
  await prepare(page);
  const cdp = await context.newCDPSession(page);
  const installability = await cdp.send('Page.getInstallabilityErrors');
  expect(installability.installabilityErrors.filter(error => error.errorId !== 'in-incognito')).toEqual([]);
  await cdp.detach();
  await context.setOffline(true);
  const image = await readFile('tests/fixtures/images/sample.png');
  expect((await convert(page, 'images', { name: 'sample.png', mimeType: 'image/png', buffer: image }, 'sample.webp')).subarray(8, 12).toString()).toBe('WEBP');
  const archive = await convert(page, 'archives', {name:'sample.txt',mimeType:'text/plain',buffer:Buffer.from('offline')}, 'filelab.zip');
  expect(Buffer.from(Object.values(unzipSync(archive))[0]).toString()).toBe('offline');
  const document = await PDFDocument.create(); document.addPage();
  const pdf = await convert(page, 'pdf', {name:'sample.pdf',mimeType:'application/pdf',buffer:Buffer.from(await document.save())}, 'merged.pdf');
  expect((await PDFDocument.load(pdf)).getPageCount()).toBe(1);
  expect((await convert(page,'svg',{name:'sample.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>')},'sample.svg')).toString()).toContain('<svg');
  expect(JSON.parse((await convert(page,'data',{name:'sample.yaml',mimeType:'application/yaml',buffer:Buffer.from('offline: true')},'sample.json')).toString())).toEqual({offline:true});
  const font = [process.env.FILELAB_TEST_FONT, 'C:/Windows/Fonts/arial.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'].find(path => path && existsSync(path));
  if (font) expect((await convert(page,'fonts',{name:'sample.ttf',mimeType:'font/ttf',buffer:await readFile(font)},'sample.woff2')).subarray(0,4).toString()).toBe('wOF2');
  expect((await convert(page,'audio',{name:'sample.wav',mimeType:'audio/wav',buffer:wav()},'sample.mp3')).length).toBeGreaterThan(100);
  const gif = await readFile('tests/fixtures/images/sample.gif');
  const clip = await convert(page,'video',{name:'sample.gif',mimeType:'image/gif',buffer:gif},'sample.webm','WEBM');
  expect(clip.subarray(0,4)).toEqual(Buffer.from([0x1a,0x45,0xdf,0xa3]));
  expect((await convert(page,'video',{name:'sample.webm',mimeType:'video/webm',buffer:clip},'sample.mp4')).subarray(4,8).toString()).toBe('ftyp');
  await page.goto('/settings');
  await expect(page.getByText('Готово к работе без интернета', { exact: true })).toBeVisible();
});

test('DocLab offline Cyrillic watermark uses locally cached fonts',async({page,context})=>{
 test.setTimeout(240_000);
 await prepare(page);
 const localFonts=await page.evaluate(async()=>{
  const urls=(await Promise.all((await caches.keys()).map(async key=>(await caches.open(key)).keys()))).flat().map(item=>item.url);
  return urls.filter(url=>/roboto-(latin|cyrillic)-400-normal/i.test(url));
 });
 expect(localFonts.length).toBeGreaterThanOrEqual(2);
 await context.setOffline(true);
 await page.goto('/pdf');
 await page.getByRole('button',{name:'Водяной знак',exact:true}).click();
 await page.getByLabel('Текст водяного знака').fill('Документ PDF 2026');
 await page.getByLabel('Угол водяного знака').fill('0');
 const doc=await PDFDocument.create();doc.addPage([600,400]);
 const bytes=await convert(page,'pdf',{name:'offline.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())},'offline-pages.pdf',undefined,true);
 const output=await PDFDocument.load(bytes);
 expect(output.getPageCount()).toBe(1);
 expect(output.getPage(0).node.Contents()).toBeTruthy();
 expect(await page.evaluate(()=>navigator.onLine)).toBe(false);
});

test('offline Pro restores local capabilities, expires and never grants administrator access', async ({ page, context }) => {
  test.skip(!signingKey,'Run npm run test:e2e to use a dedicated signing key');
  await page.addInitScript(()=>document.addEventListener('filelab:account-ready',()=>{document.documentElement.dataset.testAccountReady='true';}));
  await prepare(page);
  await context.setOffline(true);
  await page.waitForFunction(() => !navigator.onLine);
  const userId='e7a95ac8-de8b-4b29-98b5-2ab2f623cb60';
  const until=new Date(Date.now()+86400000).toISOString();
  const license=(await signOfflineLicense(userId,until,signingKey))!;
  const store=async(value:unknown)=>page.evaluate(value=>localStorage.setItem('filelab:offline-pro',JSON.stringify(value)),value);
  await store(license);
  await page.goto('/images');
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('filelab:offline-pro')||'null'))).toBe(license);
  await expect(page.locator('.pro-top')).toHaveText('Pro');
  await expect(page.getByText('Подготовить ZIP после обработки пакета')).toBeVisible();
  const bytes = await readFile('tests/fixtures/images/sample.png');
  await page.locator('input[type=file]').setInputFiles(Array.from({length:6},(_,index)=>({name:`sample-${index}.png`,mimeType:'image/png',buffer:bytes})));
  await page.getByText('Подготовить ZIP после обработки пакета').click();
  await page.locator('.settings-footer .primary').click();
  await expect(page.getByRole('button',{name:'Скачать ZIP',exact:true})).toBeVisible({timeout:90000});
  await page.goto('/admin');
  await expect(page.getByRole('heading',{name:'Раздел недоступен'})).toBeVisible();
  const parts=license.split('.');
  const claims=JSON.parse(Buffer.from(parts[1],'base64url').toString());
  parts[1]=Buffer.from(JSON.stringify({...claims,exp:claims.exp+31536000})).toString('base64url');
  await store(parts.join('.'));
  await page.goto('/images');
  await expect(page.locator('html')).toHaveAttribute('data-test-account-ready','true');
  await expect(page.locator('.pro-top')).toHaveText('Free');
  await expect(page.getByText('Подготовить ZIP после обработки пакета')).toHaveCount(0);
  await store({userId,until,pro:true});
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-test-account-ready','true');
  await expect(page.locator('.pro-top')).toHaveText('Free');
  const expired=await signOfflineLicense(userId,new Date(Date.now()-1000).toISOString(),signingKey,Date.now()-86400000);
  await store(expired);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-test-account-ready','true');
  await expect(page.locator('.pro-top')).toHaveText('Free');
  await store(license);
  await page.goto('/settings');
  await page.getByRole('button',{name:'Выйти из аккаунта'}).click();
  await page.reload();
  await expect(page.locator('.pro-top')).toHaveText('Free');
});

test('a verified account is remembered offline and its Pro status is refreshed on reconnect', async ({page, context}) => {
  test.skip(!signingKey,'Run npm run test:e2e to use a dedicated signing key');
  await prepare(page);
  test.skip(await page.locator('.cloud-panel').count() === 0, 'Cloud integration is not configured in this build');
  const userId = 'e7a95ac8-de8b-4b29-98b5-2ab2f623cb60';
  let accountOrigin = '';
  let active = true;
  let wrongSubject = true;
  const until = new Date(Date.now() + 86400000).toISOString();
  await page.route('**/functions/v1/billing', async route => {
    accountOrigin = new URL(route.request().url()).origin;
    const headers = {'access-control-allow-origin':'*','access-control-allow-headers':'authorization, apikey, content-type','access-control-allow-methods':'POST, OPTIONS'};
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({status:204,headers});
      return;
    }
    const plan = {announcement:'',stars:149,salesEnabled:true,botUsername:'test',supportUrl:'',termsUrl:'',privacyUrl:'',operator:''};
    const value = route.request().postDataJSON()?.action === 'status'
      ? {...plan,linked:true,name:'Test',telegramId:'123',pro:active,until:active?until:null,
        offlineLicense:active?await signOfflineLicense(wrongSubject?'ffffffff-ffff-ffff-ffff-ffffffffffff':userId,until,signingKey):null,isAdmin:false,pending:false,subscription:null}
      : plan;
    await route.fulfill({json:value,headers});
  });
  await page.reload();
  await expect.poll(() => accountOrigin, {timeout:30000}).not.toBe('');
  await page.evaluate(({origin,userId}) => {
    const expires = Math.floor(Date.now()/1000) + 3600;
    const encode = (value:object) => btoa(JSON.stringify(value)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    const token = `${encode({alg:'HS256',typ:'JWT'})}.${encode({sub:userId,exp:expires,role:'authenticated'})}.test`;
    const session = {access_token:token,refresh_token:'test-refresh',token_type:'bearer',expires_in:3600,expires_at:expires,user:{id:userId,aud:'authenticated',app_metadata:{filelab_telegram_id:'123'},user_metadata:{},created_at:new Date().toISOString()}};
    localStorage.setItem(`sb-${new URL(origin).hostname.split('.')[0]}-auth-token`,JSON.stringify(session));
  }, {origin:accountOrigin,userId});
  await page.reload();
  await expect(page.locator('.pro-top')).toHaveText('Pro');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('filelab:offline-pro') || 'null'))).toBeNull();
  await context.setOffline(true);
  await expect(page.locator('.pro-top')).toHaveText('Free');
  wrongSubject=false;
  await context.setOffline(false);
  await expect.poll(async()=>{
    const token=await page.evaluate(()=>JSON.parse(localStorage.getItem('filelab:offline-pro')||'null'));
    return (await verifyOfflineLicense(token,testPublicKey))?.userId;
  },{timeout:30000}).toBe(userId);
  await expect(page.locator('.pro-top')).toHaveText('Pro');
  await context.setOffline(true);
  await page.goto('/images');
  await expect(page.locator('.pro-top')).toHaveText('Pro');
  active = false;
  await context.setOffline(false);
  await expect(page.locator('.pro-top')).toHaveText('Free', {timeout:30000});
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('filelab:offline-pro') || 'null'))).toBeNull();
});

test('Ajv schema worker validates from a fresh offline precache', async ({ page, context }) => {
  await prepare(page);
  const cached = await page.evaluate(async () => {
    const entries = await Promise.all((await caches.keys()).map(async name => (await caches.open(name)).keys()));
    return entries.flat().some(request => new URL(request.url).pathname.startsWith('/schema-engine/') && request.url.endsWith('.js'));
  });
  expect(cached).toBe(true);
  await context.setOffline(true);
  await page.goto('/devlab');
  expect(await page.evaluate(() => navigator.onLine)).toBe(false);
  await page.locator('#dev-operation').selectOption('validate');
  await page.locator('#dev-input').fill('{"a":1}');
  await page.locator('#dev-second').fill('{"allOf":[{"properties":{"a":{"type":"number"}}}],"unevaluatedProperties":false}');
  await page.getByRole('button', { name: 'Выполнить', exact: true }).click();
  await expect(page.locator('#dev-output')).toHaveValue(/"valid": true/);
  await page.locator('#dev-input').fill('{"a":1,"b":2}');
  await page.getByRole('button', { name: 'Выполнить', exact: true }).click();
  await expect(page.locator('#dev-output')).toHaveValue(/"valid": false/);
});

test('font worker round trips WOFF2 from fresh offline precache',async({page,context})=>{
  const font=[process.env.FILELAB_TEST_FONT,'C:/Windows/Fonts/arial.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'].find(path=>path&&existsSync(path));
  test.skip(!font,'Install test font locally');
  test.setTimeout(240000);
  await prepare(page);
  const cachedPolicy=await page.evaluate(async()=>{
    for(const name of await caches.keys()){
      const cache=await caches.open(name);
      for(const request of await cache.keys()){
        if(new URL(request.url).pathname.startsWith('/font-engine/')&&request.url.endsWith('.js')){
          return (await cache.match(request))?.headers.get('content-security-policy')??null;
        }
      }
    }
    return null;
  });
  expect(cachedPolicy).toContain("connect-src 'none'");
  expect(cachedPolicy).toContain("'unsafe-eval'");
  await context.setOffline(true);
  const packed=await convert(page,'fonts',{name:'sample.ttf',mimeType:'font/ttf',buffer:await readFile(font!)},'sample.woff2','WOFF2');
  expect(await page.evaluate(()=>navigator.onLine)).toBe(false);
  expect(packed.subarray(0,4).toString()).toBe('wOF2');
  const restored=await convert(page,'fonts',{name:'sample.woff2',mimeType:'font/woff2',buffer:packed},'sample.ttf','Авто TTF/OTF');
  expect(restored.subarray(0,4)).toEqual(Buffer.from([0,1,0,0]));
  expect(restored.length).toBeGreaterThan(100);
});
