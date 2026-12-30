import {test,expect} from '@playwright/test';

for(const engine of ['schema-engine','font-engine']){
 test(engine+' CSP blocks same-origin and cross-origin fetch inside worker',async({page,request})=>{
  await page.goto('/devlab');
  // Discover the actual production worker entry, then serve a test-only probe
  // with its unmodified response headers. No probe code ships in production.
  const entry=await page.evaluate(async engine=>{
   const html=await (await fetch('/')).text();
   const scripts=[...html.matchAll(/src="([^"]+\.js)"/g)].map(match=>match[1]);
   const visited=new Set<string>();
   while(scripts.length&&visited.size<100){
    const url=new URL(scripts.shift()!,location.origin).href;
    if(visited.has(url))continue;
    visited.add(url);
    const source=await (await fetch(url)).text();
    const found=source.match(new RegExp('/?'+engine+'/[\\w.-]+\\.js'));
    if(found)return new URL(found[0],location.origin+'/').pathname;
    for(const match of source.matchAll(/["'](\.\/[\w.-]+\.js|\/assets\/[\w.-]+\.js)["']/g))scripts.push(new URL(match[1],url).href);
   }
   return null;
  },engine);
  expect(entry).toBeTruthy();
  const original=await request.get(entry!);
  expect(original.ok()).toBe(true);
  const policy=original.headers()['content-security-policy'];
  expect(policy).toContain("connect-src 'none'");
  const probe='/'+engine+'/csp-probe.js';
  await page.route('**'+probe,route=>route.fulfill({status:200,contentType:'application/javascript',headers:{'content-security-policy':policy},body:`
   self.onmessage=async({data})=>{
    const violations=[];
    self.addEventListener('securitypolicyviolation',event=>violations.push(event.effectiveDirective));
    const blocked=await Promise.all(data.map(async url=>{try{await fetch(url);return false;}catch{return true;}}));
    await new Promise(resolve=>setTimeout(resolve,100));
    self.postMessage({blocked,violations});
   };
  `}));
  const requests:string[]=[];
  page.context().on('request',r=>{if(r.url().includes('csp-network-probe'))requests.push(r.url());});
  const result=await page.evaluate(probe=>new Promise<{blocked:boolean[];violations:string[]}>((resolve,reject)=>{
   const worker=new Worker(probe,{type:'module'});
   worker.onmessage=event=>{worker.terminate();resolve(event.data);};
   worker.onerror=event=>{worker.terminate();reject(Error(event.message));};
   worker.postMessage([location.origin+'/csp-network-probe','https://example.test/csp-network-probe']);
  }),probe);
  expect(result.blocked).toEqual([true,true]);
  expect(result.violations.filter(x=>x==='connect-src').length).toBeGreaterThanOrEqual(2);
  expect(requests).toEqual([]);
 });
}
