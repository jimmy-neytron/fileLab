// FileLab 0.2.4 — standalone Dashboard deployment.
import {createClient} from 'npm:@supabase/supabase-js@2.49.4';

const encoder=new TextEncoder();
const hex=(b:ArrayBuffer|Uint8Array)=>Array.from(new Uint8Array(b instanceof Uint8Array?b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength):b),x=>x.toString(16).padStart(2,'0')).join('');
const base64url=(b:Uint8Array)=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const randomToken=()=>base64url(crypto.getRandomValues(new Uint8Array(32)));
async function sha256(s:string){return new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s)));}
async function hmac(key:string|Uint8Array,data:string){const k=await crypto.subtle.importKey('raw',typeof key==='string'?encoder.encode(key):new Uint8Array(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return new Uint8Array(await crypto.subtle.sign('HMAC',k,encoder.encode(data)));}
function equal(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
function telegramId(v:unknown):number{if(typeof v==='string'&&/^\d{1,16}$/.test(v))v=Number(v);if(typeof v!=='number'||!Number.isSafeInteger(v)||v<=0)throw new Error('invalid_identity');return v;}
async function verifyInitData(raw:string,token:string,now=Math.floor(Date.now()/1000)){
 if(typeof raw!=='string'||raw.length>16384)throw new Error('invalid_init');const p=new URLSearchParams(raw);const keys=[...p.keys()];if(new Set(keys).size!==keys.length)throw new Error('duplicate_field');
 const hash=p.get('hash')||'';if(!/^[a-f0-9]{64}$/.test(hash))throw new Error('invalid_hash');p.delete('hash');
 const data=[...p.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>`${k}=${v}`).join('\n');
 const secret=await hmac('WebAppData',token);if(!equal(hex(await hmac(secret,data)),hash))throw new Error('invalid_signature');
 const stamp=Number(p.get('auth_date'));if(!Number.isInteger(stamp)||stamp<now-300||stamp>now+30)throw new Error('expired_init');
 const user=JSON.parse(p.get('user')||'null');return {id:telegramId(user?.id),name:[user.first_name,user.last_name].filter(x=>typeof x==='string').join(' ').slice(0,120),hash};
}
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
function paymentFields(p:any){if(p?.currency!=='XTR'||!uuid(p.invoice_payload)||!Number.isInteger(p.total_amount)||p.total_amount<1||p.total_amount>10000||typeof p.telegram_payment_charge_id!=='string'||!p.telegram_payment_charge_id||p.telegram_payment_charge_id.length>256)throw new Error('invalid_payment');return {p_order:p.invoice_payload,p_stars:p.total_amount,p_charge:p.telegram_payment_charge_id};}


function env(k:string){const v=Deno.env.get(k);if(!v)throw new Error('server_configuration');return v;}
const admin=()=>createClient(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false,autoRefreshToken:false}});
const publicAuth=()=>createClient(env('SUPABASE_URL'),env('SUPABASE_ANON_KEY'),{auth:{persistSession:false,autoRefreshToken:false}});
function checked<T>(r:{data:T,error:any}):T{if(r.error)throw new Error(r.error.code||'database_error');return r.data;}
const appUrl=()=>new URL(env('FILELAB_APP_URL')).origin;
function cors(req:Request){const origin=req.headers.get('origin');const allowed=[appUrl(),...(Deno.env.get('FILELAB_EXTRA_ORIGINS')||'').split(',').map(v=>v.trim()).filter(Boolean)];return origin&&allowed.includes(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'}:null;}
function json(data:unknown,status=200,headers:HeadersInit={}){return Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}});}
async function body(req:Request){const reader=req.body?.getReader();if(!reader)throw new Error('invalid_body');let size=0;const chunks:BlobPart[]=[];try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>65536)throw new Error('body_too_large');chunks.push(new Uint8Array(value));}}finally{await reader.cancel().catch(()=>{});}const value=JSON.parse(await new Blob(chunks).text());if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('invalid_body');return value;}
async function user(req:Request){const token=req.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];if(!token)throw new Error('unauthorized');const {data,error}=await publicAuth().auth.getUser(token);if(error||!data.user)throw new Error('unauthorized');return data.user;}
async function bot(method:string,params:Record<string,unknown>){const res=await fetch(`https://api.telegram.org/bot${env('TELEGRAM_BOT_TOKEN')}/${Deno.env.get('TELEGRAM_TEST_ENV')==='true'?'test/':''}${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params),signal:AbortSignal.timeout(8000)});const result=await res.json();if(!res.ok||!result.ok)throw new Error('telegram_api_error');return result.result;}
function browser(handler:(req:Request,data:any)=>Promise<unknown>){return async(req:Request)=>{const headers=cors(req);if(!headers)return json({error:'origin_not_allowed'},403);if(req.method==='OPTIONS')return new Response(null,{status:204,headers});if(req.method!=='POST')return json({error:'method_not_allowed'},405,headers);try{return json(await handler(req,await body(req)),200,headers);}catch(e){const code=e instanceof Error?e.message:'request_failed';const known=['unauthorized','forbidden','invalid_init','expired_init','invalid_signature','invalid_hash','duplicate_field','invalid_identity','login_replayed','invalid_state','sales_disabled','pending_order','already_pro','subscription_exists','no_subscription','invalid_request','invalid_promo','refund_review','not_linked','telegram_api_error','ticket_not_found','ticket_limit','ticket_resolved','message_limit','rate_limited','account_create_failed','session_failed','identity_conflict','server_configuration'];console.warn('filelab request rejected',known.includes(code)?code:'request_failed');return json({error:known.includes(code)?code:'request_failed'},code==='unauthorized'?401:code==='forbidden'?403:code==='ticket_not_found'?404:code==='rate_limited'?429:['server_configuration','account_create_failed','session_failed','identity_conflict'].includes(code)?503:400,headers);}};}


const invalid=()=>{throw new Error('invalid_request');};
function paymentFilter(data:Record<string,unknown>){
 const query=data.query??'',status=data.status??'all',page=data.page??0,ticket=data.ticketId??null;
 if(typeof query!=='string'||query.length>256||typeof status!=='string'||!['all','paid','refunded','review'].includes(status)||typeof page!=='number'||!Number.isInteger(page)||page<0||page>10000||(ticket!==null&&!uuid(ticket)))return invalid();
 const date=(v:unknown)=>{if(v===null||v===undefined||v==='')return null;if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)||!Number.isFinite(Date.parse(v)))return invalid();return v;};
 const from=date(data.from),to=date(data.to);if(from&&to&&from>=to)return invalid();
 return {p_query:query.trim(),p_status:status,p_from:from,p_to:to,p_ticket:ticket,p_page:page};
}
function refundInput(data:Record<string,unknown>){
 const charge=data.chargeId,reason=data.reason,ticket=data.ticketId??null;
 if(typeof charge!=='string'||!charge.trim()||charge.length>256||typeof reason!=='string'||reason.trim().length<3||reason.trim().length>500||(ticket!==null&&!uuid(ticket)))return invalid();
 return {charge,reason:reason.trim(),ticket};
}
function accountInput(data:Record<string,unknown>){return telegramId(data.telegramId);}
// A refund has the same transaction ID as the incoming payment, but an outgoing receiver.
function matchesRefund(t:any,charge:string,owner:number,stars:number):boolean{
 return !!t&&t.id===charge&&t.amount===stars&&(t.nanostar_amount??0)===0&&t.receiver?.type==='user'&&t.receiver.user?.id===owner&&!t.source;
}


const adminIds=()=>new Set((Deno.env.get('FILELAB_ADMIN_TELEGRAM_IDS')||'').split(',').map(v=>v.trim()).filter(Boolean));
/** Issue a JWS for the server-confirmed Pro period. The signing key stays on the server. */
async function signOfflineLicense(userId: string, until: string | null, privateKey: string | undefined, now = Date.now()): Promise<string | null> {
  const expires = until ? Math.floor(Date.parse(until) / 1000) : NaN;
  const issued = Math.floor(now / 1000);
  if (!privateKey || !Number.isSafeInteger(expires) || expires <= issued) return null;

  const keyBytes = Uint8Array.from(atob(privateKey.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', keyBytes, {name:'ECDSA',namedCurve:'P-256'}, false, ['sign']);
  const encode = (value: Uint8Array) => btoa(String.fromCharCode(...value)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const encoder = new TextEncoder();
  const header = encode(encoder.encode(JSON.stringify({alg:'ES256',typ:'JWT'})));
  const payload = encode(encoder.encode(JSON.stringify({iss:'filelab-billing',aud:'filelab-offline-pro',sub:userId,iat:issued,exp:expires})));
  const input = `${header}.${payload}`;
  const signature = await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'}, key, encoder.encode(input));
  return `${input}.${encode(new Uint8Array(signature))}`;
}

async function issueOfflineLicense(userId: string, until: string | null, privateKey: string | undefined): Promise<string | null> {
  try {
    return await signOfflineLicense(userId, until, privateKey);
  } catch {
    console.error('FileLab offline Pro signing key is invalid');
    return null;
  }
}

Deno.serve(browser(async(req,data)=>{
 const db=admin();const plan=checked(await db.from('filelab_plans').select('stars,enabled,announcement').eq('id','pro').single());
 const supportUrl=new URL(`${appUrl()}/support`);
 const publicInfo={announcement:plan.announcement,stars:plan.stars,salesEnabled:plan.enabled,botUsername:env('TELEGRAM_BOT_USERNAME'),supportUrl:supportUrl.href,termsUrl:`${appUrl()}/terms`,privacyUrl:`${appUrl()}/privacy`,operator:Deno.env.get('FILELAB_OPERATOR')||''};
 if(data.action==='plan')return publicInfo;
 const u=await user(req);const a=checked(await db.from('telegram_accounts').select('telegram_id,display_name').eq('user_id',u.id).maybeSingle());
 const isAdmin=!!a&&adminIds().has(String(a.telegram_id));
 const until=checked(await db.rpc('filelab_pro_until',{p_user:u.id})) as string|null;
 const status=async()=>{const subs=checked(await db.from('filelab_orders').select('id,first_charge,canceled,expires_at,checkout_id,stars').eq('user_id',u.id).order('created_at',{ascending:false}).limit(30));const subscription=subs.find(s=>s.first_charge&&!s.canceled)||subs.find(s=>s.first_charge);const pending=subs.find(s=>!s.canceled&&!s.first_charge&&(s.checkout_id||Date.parse(s.expires_at)>Date.now()));return {...publicInfo,linked:!!a,name:a?.display_name||'',telegramId:a?String(a.telegram_id):null,pro:!!until&&Date.parse(until)>Date.now(),until,offlineLicense:await issueOfflineLicense(u.id,until,Deno.env.get('FILELAB_OFFLINE_PRO_PRIVATE_KEY')),isAdmin,subscription:subscription?{id:subscription.id,canceled:subscription.canceled,stars:subscription.stars}:null,pending:!!pending};};
 if(data.action==='status')return status();
 if(!a)throw new Error('not_linked');
 if(data.action==='invoice'){
  if(!plan.enabled)throw new Error('sales_disabled');
  if(data.termsVersion!=='2026-12-10')throw new Error('invalid_request');
  const result=await db.rpc('filelab_new_order',{p_user:u.id});if(result.error){const msg=result.error.message;throw new Error(['already_pro','subscription_exists','pending_order','sales_disabled'].includes(msg)?msg:'request_failed');}
  const order=Array.isArray(result.data)?result.data[0]:result.data;if(!order||!uuid(order.id))throw new Error('request_failed');if(order.invoice_url)return {link:order.invoice_url};const link=await bot('createInvoiceLink',{title:'FileLab Pro',description:'Доступ на 30 дней. Автоматическое продление каждые 30 дней. Отмена в любое время.',payload:order.id,provider_token:'',currency:'XTR',prices:[{label:'FileLab Pro · 30 дней',amount:order.stars}],subscription_period:2592000});
  if(typeof link!=='string'||new URL(link).origin!=='https://t.me')throw new Error('telegram_api_error');checked(await db.from('filelab_orders').update({invoice_url:link}).eq('id',order.id));return {link};
 }
 if(data.action==='redeem'){
  if(typeof data.code!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(data.code))throw new Error('invalid_promo');
  const result=await db.rpc('filelab_redeem',{p_user:u.id,p_hash:hex(await sha256(data.code))});if(result.error)throw new Error('invalid_promo');return {until:result.data};
 }
 if(data.action==='cancel'||data.action==='resume'){
  if(!uuid(data.orderId))throw new Error('invalid_request');const order=checked(await db.from('filelab_orders').select('*').eq('id',data.orderId).eq('user_id',u.id).maybeSingle());if(!order?.first_charge)throw new Error('no_subscription');
  const cancel=data.action==='cancel';if(!cancel){if(!until||Date.parse(until)<=Date.now())throw new Error('no_subscription');const other=checked(await db.from('filelab_orders').select('id').eq('user_id',u.id).neq('id',order.id).eq('canceled',false).not('first_charge','is',null).limit(1));if(other.length)throw new Error('subscription_exists');}
  await bot('editUserStarSubscription',{user_id:telegramId(a.telegram_id),telegram_payment_charge_id:order.first_charge,is_canceled:cancel});checked(await db.from('filelab_orders').update({canceled:cancel}).eq('id',order.id));return {ok:true};
 }
 if(typeof data.action==='string'&&data.action.startsWith('admin-')){
  if(!isAdmin)throw new Error('forbidden');
  if(!checked(await db.rpc('filelab_rate_allow',{p_bucket:`admin:${u.id}`,p_limit:90})))throw new Error('rate_limited');
  if(data.action==='admin-payments'){const rows=checked(await db.rpc('filelab_admin_payments',paymentFilter(data))) as any[];return {payments:rows.slice(0,30),hasMore:rows.length>30};}
  if(data.action==='admin-balance'){const balance=await bot('getMyStarBalance',{});return {balance:balance.amount,nanostars:balance.nanostar_amount??0,test:Deno.env.get('TELEGRAM_TEST_ENV')==='true'};}
  if(data.action==='admin-find-account'){
   const account=checked(await db.from('telegram_accounts').select('user_id,telegram_id,display_name,created_at').eq('telegram_id',accountInput(data)).maybeSingle());
   if(!account)return {account:null};const [entitlement,gift]=await Promise.all([db.rpc('filelab_pro_until',{p_user:account.user_id}),db.from('filelab_grants').select('expires_at').eq('user_id',account.user_id).maybeSingle()]);return {account:{...account,telegram_id:String(account.telegram_id),pro_until:checked(entitlement),gift_until:checked(gift)?.expires_at??null}};
  }
  if(data.action==='admin-refund-reconcile'){
   if(typeof data.chargeId!=='string'||data.chargeId.length>256)throw new Error('invalid_request');
   const p=checked(await db.from('filelab_payments').select('*').eq('charge_id',data.chargeId).single());if(p.refunded)return {ok:true};
   const claim=checked(await db.from('filelab_refund_requests').select('charge_id').eq('charge_id',p.charge_id).maybeSingle());if(!claim)throw new Error('invalid_request');
   const o=checked(await db.from('filelab_orders').select('user_id').eq('id',p.order_id).single());const owner=checked(await db.from('telegram_accounts').select('telegram_id').eq('user_id',o.user_id).single());const tg=telegramId(owner.telegram_id);
   const result=await bot('getStarTransactions',{offset:0,limit:100});if(!Array.isArray(result.transactions)||!result.transactions.some((t:unknown)=>matchesRefund(t,p.charge_id,tg,p.stars)))return {ok:false};
   checked(await db.rpc('filelab_finish_refund',{p_actor:u.id,p_charge:p.charge_id,p_tg:tg,p_stars:p.stars,p_order:p.order_id}));return {ok:true};
  }
  if(data.action==='admin-audit'){const rows=checked(await db.from('filelab_admin_log').select('id,actor,action,details,created_at').order('id',{ascending:false}).limit(50));return {rows};}

  if(data.action==='admin-summary'){const [summary,accounts,payments]=await Promise.all([db.rpc('filelab_admin_summary'),db.from('telegram_accounts').select('user_id,telegram_id,display_name,created_at').order('created_at',{ascending:false}).limit(100),db.from('filelab_payments').select('charge_id,stars,paid_at,expires_at,refunded,order_id').order('paid_at',{ascending:false}).limit(100)]);return {summary:checked(summary),accounts:checked(accounts),payments:checked(payments),plan};}
  if(data.action==='admin-promo'){
   if(!Number.isInteger(data.days)||data.days<1||data.days>365)throw new Error('invalid_request');const code=randomToken();checked(await db.from('filelab_promos').insert({code_hash:hex(await sha256(code)),days:data.days,expires_at:new Date(Date.now()+30*86400000).toISOString(),created_by:u.id}));checked(await db.from('filelab_admin_log').insert({actor:u.id,action:data.action,details:{days:data.days}}));return {code};
  }
  if(data.action==='admin-announcement'){
   if(typeof data.text!=='string'||data.text.length>300)throw new Error('invalid_request');checked(await db.from('filelab_plans').update({announcement:data.text.trim()}).eq('id','pro'));
  }else if(data.action==='admin-plan'){
   if(!Number.isInteger(data.stars)||data.stars<1||data.stars>10000||typeof data.enabled!=='boolean')throw new Error('invalid_request');if(data.enabled&&(!publicInfo.operator||!publicInfo.supportUrl.startsWith('https://')))throw new Error('invalid_request');
   checked(await db.from('filelab_plans').update({stars:data.stars,enabled:data.enabled}).eq('id','pro'));
  }else if(data.action==='admin-grant'){
   if(!uuid(data.userId)||!Number.isInteger(data.days)||data.days<0||data.days>365)throw new Error('invalid_request');if(data.days===0)checked(await db.from('filelab_grants').delete().eq('user_id',data.userId));else checked(await db.from('filelab_grants').upsert({user_id:data.userId,expires_at:new Date(Date.now()+data.days*86400000).toISOString()}));
  }else if(data.action==='admin-refund'){
   const input=refundInput(data);const p=checked(await db.from('filelab_payments').select('*').eq('charge_id',input.charge).single());
   if(p.refunded)return {ok:true};
   const o=checked(await db.from('filelab_orders').select('*').eq('id',p.order_id).single());const owner=checked(await db.from('telegram_accounts').select('telegram_id').eq('user_id',o.user_id).single());const tg=telegramId(owner.telegram_id);
   if(!checked(await db.rpc('filelab_claim_refund',{p_actor:u.id,p_charge:p.charge_id,p_reason:input.reason,p_ticket:input.ticket})))throw new Error('refund_review');
   try{
    if(o.first_charge&&!o.canceled){const active=checked(await db.from('filelab_payments').select('charge_id').eq('order_id',o.id).gt('expires_at',new Date().toISOString()).eq('refunded',false).limit(1));if(active.length){if(await bot('editUserStarSubscription',{user_id:tg,telegram_payment_charge_id:o.first_charge,is_canceled:true})!==true)throw new Error('telegram_api_error');checked(await db.from('filelab_orders').update({canceled:true}).eq('id',o.id));}}
    if(await bot('refundStarPayment',{user_id:tg,telegram_payment_charge_id:p.charge_id})!==true)throw new Error('telegram_api_error');
    checked(await db.rpc('filelab_finish_refund',{p_actor:u.id,p_charge:p.charge_id,p_tg:tg,p_stars:p.stars,p_order:o.id}));
   }catch{await db.from('filelab_refund_requests').update({state:'review',updated_at:new Date().toISOString()}).eq('charge_id',p.charge_id).neq('state','confirmed');throw new Error('refund_review');}
   try{await bot('sendMessage',{chat_id:tg,text:`FileLab: возвращено ${p.stars} Stars. Актуальный статус Pro доступен в профиле.`});}catch{/* best effort; refund already committed */}
   return {ok:true};
  }else throw new Error('invalid_request');
  checked(await db.from('filelab_admin_log').insert({actor:u.id,action:data.action,details:data.action==='admin-grant'?{userId:data.userId,days:data.days}:data.action==='admin-plan'?{stars:data.stars,enabled:data.enabled}:{}}));return {ok:true};
 }
 throw new Error('invalid_request');
}));
