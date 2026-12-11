// FileLab 0.2.3 — standalone Dashboard deployment.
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
function browser(handler:(req:Request,data:any)=>Promise<unknown>){return async(req:Request)=>{const headers=cors(req);if(!headers)return json({error:'origin_not_allowed'},403);if(req.method==='OPTIONS')return new Response(null,{status:204,headers});if(req.method!=='POST')return json({error:'method_not_allowed'},405,headers);try{return json(await handler(req,await body(req)),200,headers);}catch(e){const code=e instanceof Error?e.message:'request_failed';const known=['unauthorized','forbidden','invalid_init','expired_init','invalid_signature','invalid_hash','duplicate_field','invalid_identity','login_replayed','invalid_state','sales_disabled','pending_order','already_pro','subscription_exists','no_subscription','invalid_request','invalid_promo','not_linked','telegram_api_error','ticket_not_found','ticket_limit','ticket_resolved','message_limit','rate_limited','account_create_failed','session_failed','identity_conflict','server_configuration'];console.warn('filelab request rejected',known.includes(code)?code:'request_failed');return json({error:known.includes(code)?code:'request_failed'},code==='unauthorized'?401:code==='forbidden'?403:code==='ticket_not_found'?404:code==='rate_limited'?429:['server_configuration','account_create_failed','session_failed','identity_conflict'].includes(code)?503:400,headers);}};}

Deno.serve(async(req)=>{
 if(req.method!=='POST')return json({ok:false},405);
 try{
  const secret=env('TELEGRAM_WEBHOOK_SECRET');if(!equal(req.headers.get('x-telegram-bot-api-secret-token')||'',secret)){console.warn('webhook: secret_mismatch');return json({ok:false},403);}
  const update=await body(req);const m0=update.message;
  if(m0?.chat?.type==='private'&&typeof m0.text==='string'&&m0.text.trim().split(/\s+/)[0].split('@')[0]==='/id'){await bot('sendMessage',{chat_id:telegramId(m0.chat.id),text:`Ваш Telegram ID: ${telegramId(m0.from?.id)}`});return json({ok:true});}
  const db=admin();
  if(update.pre_checkout_query){const q=update.pre_checkout_query;let ok=false;try{if(q.currency==='XTR'&&uuid(q.invoice_payload)&&Number.isInteger(q.total_amount)&&q.total_amount>0)ok=checked(await db.rpc('filelab_checkout',{p_order:q.invoice_payload,p_tg:telegramId(q.from.id),p_stars:q.total_amount,p_checkout:q.id}))===true;}catch{/* fail closed */}
   await bot('answerPreCheckoutQuery',{pre_checkout_query_id:q.id,ok,...(!ok?{error_message:'Счёт недоступен. Откройте FileLab и проверьте состояние подписки.'}:{})});return json({ok:true});}
  const m=update.message;
  if(m?.successful_payment){const p=m.successful_payment;if(m.chat?.type!=='private'||p.is_recurring!==true||!Number.isInteger(p.subscription_expiration_date)||!Number.isInteger(m.date))throw new Error('invalid_payment');
   await db.rpc('filelab_record_payment',{...paymentFields(p),p_tg:telegramId(m.from.id),p_paid:new Date(m.date*1000).toISOString(),p_expires:new Date(p.subscription_expiration_date*1000).toISOString(),p_first:p.is_first_recurring===true}).then(checked);
   return json({ok:true});}
  if(m?.refunded_payment){if(m.chat?.type!=='private')throw new Error('invalid_refund');const p=m.refunded_payment;await db.rpc('filelab_record_refund',{...paymentFields(p),p_tg:telegramId(m.chat.id)}).then(checked);return json({ok:true});}
  if(m?.chat?.type==='private'&&typeof m.text==='string'){
   const command=m.text.trim().split(/\s+/)[0].split('@')[0];const url=appUrl();const support=`${url}/support`; const keyboard={inline_keyboard:[[{text:'Открыть FileLab',web_app:{url}}],[{text:'FileLab Pro',web_app:{url:`${url}/pro`}},{text:'Поддержка',web_app:{url:support}}]]};
   const messages:Record<string,string>={'/start':'Добро пожаловать в FileLab! Сжимайте и конвертируйте файлы прямо на своём устройстве.','/help':'Откройте FileLab, выберите инструмент и добавьте файлы. Поддержка доступна по кнопке ниже.','/terms':`Условия использования: ${url}/terms\nПолитика конфиденциальности: ${url}/privacy`,'/privacy':`Политика конфиденциальности: ${url}/privacy`,'/support':'Откройте поддержку FileLab по кнопке ниже. Вы сможете создать обращение и следить за ответами.','/paysupport':'Откройте поддержку по кнопке ниже и выберите «Оплата и подписка». Укажите дату покупки и опишите проблему. Не отправляйте пароли или коды входа.','/id':`Ваш Telegram ID: ${m.from.id}`,'/profile':'Ваш профиль и подписка доступны в настройках FileLab.','/news':'Следите за обновлениями в приложении.','/pro':'FileLab Pro — пакетная обработка и синхронизация. Цена и условия доступны в приложении.'};
   if(messages[command])await bot('sendMessage',{chat_id:m.chat.id,text:messages[command],reply_markup:keyboard,link_preview_options:{is_disabled:true}});
  }
  return json({ok:true});
 }catch(e){const code=e instanceof Error?e.message:'';console.error('webhook: failed', ['server_configuration','telegram_api_error','invalid_identity','invalid_payment','invalid_refund','invalid_body','body_too_large'].includes(code)?code:'processing_failed');return json({ok:false},500);}
});
