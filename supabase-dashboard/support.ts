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

const categories=['payment','technical','account','feedback','other'] as const;
const statuses=['open','waiting_user','resolved'] as const;
function validateSupport(data:Record<string,unknown>){
 const action=data.action;
 if(typeof action!=='string'||!['list','detail','create','reply','resolve','reopen'].includes(action)|| (data.staff!==undefined&&typeof data.staff!=='boolean'))throw new Error('invalid_request');
 const staff=data.staff===true;
 if(action==='list'){
  const page=data.page??0;const status=data.status??'all';
  if(typeof page!=='number'||!Number.isInteger(page)||page<0||page>1000||typeof status!=='string'||!['all',...statuses].includes(status))throw new Error('invalid_request');
  return {action,staff,page,status};
 }
 if(!uuid(data.ticketId))throw new Error('invalid_request');
 const ticketId=data.ticketId;
 if(action==='create'||action==='reply'){
  if(!uuid(data.requestId)||typeof data.body!=='string'||!data.body.trim()||data.body.trim().length>4000||data.body.includes('\0'))throw new Error('invalid_request');
  const body=data.body.trim();const requestId=data.requestId;
  if(action==='create'){
   if(staff||typeof data.subject!=='string'||data.subject.trim().length<3||data.subject.trim().length>120||data.subject.includes('\0')||typeof data.category!=='string'||!(categories as readonly string[]).includes(data.category))throw new Error('invalid_request');
   return {action,staff,ticketId,requestId,body,subject:data.subject.trim(),category:data.category};
  }
  return {action,staff,ticketId,requestId,body};
 }
 return {action,staff,ticketId};
}
function canUseStaff(requested:boolean,telegramId:unknown,allowlist:string){return !requested|| (telegramId!=null&&String(telegramId)!=='0'&&allowlist.split(',').map(s=>s.trim()).includes(String(telegramId)));}

const columns='id,category,subject,status,created_at,updated_at';
const businessErrors=['ticket_not_found','ticket_limit','ticket_resolved','message_limit','invalid_request'];
Deno.serve(browser(async(req,data)=>{
 const u=await user(req);const input=validateSupport(data);const db=admin();
 if(input.staff){const a=checked(await db.from('telegram_accounts').select('telegram_id').eq('user_id',u.id).maybeSingle());if(!canUseStaff(true,a?.telegram_id,Deno.env.get('FILELAB_ADMIN_TELEGRAM_IDS')||''))throw new Error('forbidden');}
 const mutation=!['list','detail'].includes(input.action);
 if(!checked(await db.rpc('filelab_rate_allow',{p_bucket:`support:${mutation?'write':'read'}:${u.id}`,p_limit:mutation?20:90})))throw new Error('rate_limited');
 if(input.action==='list'){
  const page=input.page!,status=input.status!;
  let q=db.from('filelab_support_tickets').select(input.staff?`${columns},user_id`:columns);
  if(!input.staff)q=q.eq('user_id',u.id);if(status!=='all')q=q.eq('status',status);
  const rows=checked(await q.order('updated_at',{ascending:false}).order('id',{ascending:false}).range(page*30,page*30+30));
  return {tickets:rows.slice(0,30),hasMore:rows.length>30};
 }
 if(input.action==='detail'){
  let q=db.from('filelab_support_tickets').select(input.staff?`${columns},user_id`:columns).eq('id',input.ticketId!);if(!input.staff)q=q.eq('user_id',u.id);
  const ticket=checked(await q.maybeSingle());if(!ticket)throw new Error('ticket_not_found');
  const messages=checked(await db.from('filelab_support_messages').select('id,author_role,body,created_at').eq('ticket_id',input.ticketId!).order('created_at',{ascending:true}).order('id',{ascending:true}).limit(200));
  return {ticket,messages};
 }
 const result=await db.rpc('filelab_support_write',{p_actor:u.id,p_staff:input.staff,p_action:input.action,p_ticket:input.ticketId,p_request:input.requestId??null,p_category:input.category??null,p_subject:input.subject??null,p_body:input.body??null});
 if(result.error)throw new Error(businessErrors.includes(result.error.message)?result.error.message:'request_failed');
 const changed=result.data as {id:string;owner:string;fresh:boolean};
 // Notification is best effort AFTER commit. Never send private ticket text or payment IDs to chat.
 if(input.staff&&input.action==='reply'&&changed.fresh){try{const a=checked(await db.from('telegram_accounts').select('telegram_id').eq('user_id',changed.owner).maybeSingle());if(a)await bot('sendMessage',{chat_id:telegramId(a.telegram_id),text:'Поддержка FileLab ответила на ваше обращение.',reply_markup:{inline_keyboard:[[{text:'Открыть поддержку',web_app:{url:`${appUrl()}/support`}}]]}});}catch{/* The reply is stored; bot may be blocked or not started. */}}
 // Notify one configured administrator of new user messages, without including private text.
 if(!input.staff&&changed.fresh&&['create','reply'].includes(input.action)){try{const target=(Deno.env.get('FILELAB_ADMIN_TELEGRAM_IDS')||'').split(',').map(v=>v.trim()).find(v=>/^[1-9]\d{0,15}$/.test(v)&&Number.isSafeInteger(Number(v)));if(target)await bot('sendMessage',{chat_id:telegramId(target),text:'В поддержке FileLab новое сообщение от пользователя.',reply_markup:{inline_keyboard:[[{text:'Открыть обращения',web_app:{url:`${appUrl()}/admin/support`}}]]}});}catch{/* Optional alert; the ticket remains available in the admin panel. */}}
 return {id:changed.id};
}));
