import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{await page.goto('/devlab');await expect(page.locator('#dev-operation')).toBeVisible();});
test('JSON formatting and schema validation',async({page})=>{
 await page.locator('#dev-input').fill('{"a":1}');
 await page.getByRole('button',{name:'Выполнить',exact:true}).click();
 await expect(page.locator('#dev-output')).toHaveValue('{\n  "a": 1\n}');
 await page.locator('#dev-operation').selectOption('validate');
 await page.locator('#dev-second').fill('{"required":["b"]}');
 await page.getByRole('button',{name:'Выполнить',exact:true}).click();
 await expect(page.locator('#dev-output')).toHaveValue(/\/b/);
});
test('XML conversion in browser',async({page})=>{
 await page.locator('#dev-operation').selectOption('convert');
 await page.locator('#convert-from').selectOption('xml');
 await page.locator('#convert-to').selectOption('json');
 await page.locator('#dev-input').fill('<root><a>hello</a></root>');
 await page.getByRole('button',{name:'Выполнить',exact:true}).click();
 await expect(page.locator('#dev-output')).toHaveValue(/hello/);
});
test('regex worker matches and replaces',async({page})=>{
 await page.locator('#dev-operation').selectOption('regex');
 await page.locator('#regex-pattern').fill('a+');
 await page.locator('#regex-text').fill('aaa b aa');
 await page.locator('#regex-replacement').fill('X');
 await page.getByRole('button',{name:'Проверить',exact:true}).click();
 await expect(page.locator('#regex-result')).toHaveValue('X b X');
 await expect(page.locator('.regex-preview mark')).toHaveCount(2);
});
test('regex worker terminates expensive expression',async({page})=>{
 await page.locator('#dev-operation').selectOption('regex');
 await page.locator('#regex-pattern').fill('(a+)+$');
 await page.locator('#regex-text').fill('a'.repeat(80)+'!');
 await page.getByRole('button',{name:'Проверить',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('Превышен лимит времени',{timeout:10000});
 await page.locator('#dev-operation').selectOption('pretty');
 await expect(page.locator('#dev-input')).toBeVisible();
});
test('mobile URL workspace',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.locator('#dev-operation').selectOption('url');
 await page.getByRole('button',{name:'Разобрать URL'}).click();
 await expect(page.getByRole('textbox',{name:'Итоговый URL'})).toHaveValue(/example\.test/);
});

test('schema worker resolves local references and patterns',async({page})=>{await page.locator('#dev-operation').selectOption('validate');await page.locator('#dev-input').fill('"abc"');await page.locator('#dev-second').fill('{"$defs":{"name":{"pattern":"^a"}},"$ref":"#/$defs/name"}');await page.getByRole('button',{name:'Выполнить',exact:true}).click();await expect(page.locator('#dev-output')).toHaveValue(/"valid": true/);});
test('schema worker timeout leaves UI responsive',async({page})=>{await page.locator('#dev-operation').selectOption('validate');await page.locator('#dev-input').fill(JSON.stringify('a'.repeat(80)+'!'));await page.locator('#dev-second').fill('{"pattern":"(a+)+$"}');await page.getByRole('button',{name:'Выполнить',exact:true}).click();await expect(page.getByRole('alert')).toContainText('Превышен лимит времени',{timeout:10000});await page.locator('#dev-input').fill('1');await page.locator('#dev-second').fill('{"type":"number"}');await page.getByRole('button',{name:'Выполнить',exact:true}).click();await expect(page.locator('#dev-output')).toHaveValue(/"valid": true/);});

test('Ajv worker validates advanced rules under isolated CSP without remote fetch',async({page})=>{const external:string[]=[];page.on('request',r=>{if(r.url().includes('example.test'))external.push(r.url());});const main=await page.reload();const mainCsp=main?.headers()['content-security-policy'];expect(mainCsp).toBeTruthy();expect(mainCsp).not.toContain("'unsafe-eval'");const cdp=await page.context().newCDPSession(page);try{const probe=await cdp.send('Runtime.evaluate',{expression:"new Function('return 1')()",allowUnsafeEvalBlockedByCSP:false});expect(probe.exceptionDetails?.exception?.className).toBe('EvalError');}finally{await cdp.detach();}await page.locator('#dev-operation').selectOption('validate');await page.locator('#dev-input').fill('{"a":1}');await page.locator('#dev-second').fill('{"allOf":[{"properties":{"a":{"type":"number"}}}],"unevaluatedProperties":false}');const response=page.waitForResponse(r=>r.url().includes('/schema-engine/')&&r.url().endsWith('.js'));await page.getByRole('button',{name:'Выполнить',exact:true}).click();const workerCsp=(await response).headers()['content-security-policy'];expect(workerCsp).toContain("connect-src 'none'");expect(workerCsp).toContain("'unsafe-eval'");await expect(page.locator('#dev-output')).toHaveValue(/"valid": true/);await page.locator('#dev-second').fill('{"$ref":"https://example.test/missing"}');await page.getByRole('button',{name:'Выполнить',exact:true}).click();await expect(page.getByRole('alert')).toBeVisible();expect(external).toEqual([]);});

test('Ajv cyclic reference fails without breaking subsequent validation',async({page})=>{
 await page.locator('#dev-operation').selectOption('validate');
 await page.locator('#dev-input').fill('1');
 await page.locator('#dev-second').fill('{"$ref":"#"}');
 await page.getByRole('button',{name:'Выполнить',exact:true}).click();
 await expect(page.getByRole('alert')).toBeVisible({timeout:10000});
 await page.locator('#dev-second').fill('{"type":"integer"}');
 await page.getByRole('button',{name:'Выполнить',exact:true}).click();
 await expect(page.locator('#dev-output')).toHaveValue(/"valid": true/);
});
