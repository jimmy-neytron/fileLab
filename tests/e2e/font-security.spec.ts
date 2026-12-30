import {test,expect} from '@playwright/test';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';

test('font worker has isolated CSP and converts WOFF2 without external requests',async({page,context})=>{
  const font=process.env.FILELAB_TEST_FONT||'/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
  test.skip(!existsSync(font),'Install test font locally');
  const main=await page.goto('/fonts');
  const mainCsp=main?.headers()['content-security-policy'];
  expect(mainCsp).toBeTruthy();
  expect(mainCsp).not.toContain("'unsafe-eval'");
  const cdp=await context.newCDPSession(page);
  try{
    const probe=await cdp.send('Runtime.evaluate',{expression:"new Function('return 1')()",allowUnsafeEvalBlockedByCSP:false});
    expect(probe.exceptionDetails?.exception?.className).toBe('EvalError');
  }finally{await cdp.detach();}
  const external:string[]=[];
  const origin=new URL(page.url()).origin;
  context.on('request',request=>{
    const url=new URL(request.url());
    if(['http:','https:'].includes(url.protocol)&&url.origin!==origin)external.push(url.origin);
  });
  await page.getByRole('button',{name:'WOFF2',exact:true}).click();
  await page.locator('input[type=file]').setInputFiles({name:'sample.ttf',mimeType:'font/ttf',buffer:await readFile(font)});
  const response=page.waitForResponse(r=>new URL(r.url()).pathname.startsWith('/font-engine/')&&r.url().endsWith('.js'));
  await page.locator('.settings-footer .primary').click();
  const worker=await response;
  expect(worker.ok()).toBe(true);
  const policy=worker.headers()['content-security-policy'];
  for(const directive of ["default-src 'none'","script-src 'self' 'unsafe-eval'","connect-src 'none'","worker-src 'none'","object-src 'none'"])expect(policy).toContain(directive);
  await expect(page.locator('.task-row[data-status=done]')).toHaveCount(1,{timeout:90000});
  expect(external).toEqual([]);
});
