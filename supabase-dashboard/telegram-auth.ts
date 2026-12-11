// FileLab 0.2.3 — standalone Dashboard deployment.
import {createClient} from 'npm:@supabase/supabase-js@2.49.4';
import {createRemoteJWKSet,jwtVerify} from 'npm:jose@5.10.0';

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

const jwks=createRemoteJWKSet(new URL('https://oauth.telegram.org/.well-known/jwks.json'));
function authFailure(stage:string,error:{code?:string}|null|undefined):never{const code=error?.code||'unknown';console.error('telegram-auth:',stage,/^[a-z0-9_]{1,64}$/.test(code)?code:'unknown');throw new Error(stage);}
async function sessionFor(id:number,name:string){
 const db=admin();let email=`tg-${hex(await hmac(env('FILELAB_IDENTITY_SECRET'),String(id))).slice(0,48)}@login.filelab.invalid`;
 let account=checked(await db.from('telegram_accounts').select('user_id').eq('telegram_id',id).maybeSingle());
 if(account){const existing=await db.auth.admin.getUserById(account.user_id);if(existing.error||!existing.data.user?.email)authFailure('identity_conflict',existing.error);if(existing.data.user.app_metadata.filelab_telegram_id!==String(id))throw new Error('identity_conflict');email=existing.data.user.email;}
 if(!account){
  const metadata={filelab_telegram_id:String(id)};
  let created=await db.auth.admin.createUser({email,email_confirm:true,app_metadata:metadata});
  // Some Auth deployments reject reserved domains. Use the configured app host only for new identities.
  if(created.error?.code==='email_address_invalid'){
   email=email.replace(/@.*$/,`@${new URL(appUrl()).hostname}`);
   created=await db.auth.admin.createUser({email,email_confirm:true,app_metadata:metadata});
  }
  if(created.error&&!['email_exists','user_already_exists'].includes(created.error.code||''))authFailure('account_create_failed',created.error);
 }

 const linkResult=await db.auth.admin.generateLink({type:'magiclink',email});if(linkResult.error)authFailure('session_failed',linkResult.error);const generated=linkResult.data;
 if(!generated.user||!generated.properties)throw new Error('session_failed');
 if(generated.user.app_metadata.filelab_telegram_id!==String(id)|| (account&&generated.user.id!==account.user_id))throw new Error('identity_conflict');
 if(!account){const inserted=await db.from('telegram_accounts').upsert({telegram_id:id,user_id:generated.user.id,display_name:name},{onConflict:'telegram_id',ignoreDuplicates:true});if(inserted.error)throw new Error('identity_conflict');account=checked(await db.from('telegram_accounts').select('user_id').eq('telegram_id',id).single());if(!account||account.user_id!==generated.user.id)throw new Error('identity_conflict');}
 if(!account)throw new Error('identity_conflict');
 checked(await db.from('telegram_accounts').update({display_name:name}).eq('user_id',account.user_id));
 const verifiedOtp=await publicAuth().auth.verifyOtp({token_hash:generated.properties.hashed_token,type:'email'});if(verifiedOtp.error)authFailure('session_failed',verifiedOtp.error);const result=verifiedOtp.data;if(!result.session||result.user?.id!==account.user_id)throw new Error('session_failed');
 return {access_token:result.session.access_token,refresh_token:result.session.refresh_token};
}
Deno.serve(browser(async(_req,data)=>{
 const db=admin();
 if(data.action==='mini'){
  const verified=await verifyInitData(data.initData,env('TELEGRAM_BOT_TOKEN'));
  checked(await db.from('filelab_login_replay').delete().lt('expires_at',new Date().toISOString()));
  const claim=await db.from('filelab_login_replay').insert({hash:verified.hash,expires_at:new Date(Date.now()+360000).toISOString()});if(claim.error)throw new Error(claim.error.code==='23505'?'login_replayed':'database_error');
  try{return await sessionFor(verified.id,verified.name);}catch(e){await db.from('filelab_login_replay').delete().eq('hash',verified.hash);throw e;}
 }
 if(data.action==='oidc-start'){
  if(Deno.env.get('TELEGRAM_TEST_ENV')==='true')throw new Error('invalid_request');
  if(!checked(await db.rpc('filelab_rate_allow',{p_bucket:'oidc-start',p_limit:120})))throw new Error('request_failed');
  if(typeof data.challenge!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(data.challenge))throw new Error('invalid_request');
  const state=randomToken(),nonce=randomToken();checked(await db.from('filelab_oidc').delete().lt('expires_at',new Date().toISOString()));
  checked(await db.from('filelab_oidc').insert({state,nonce,challenge:data.challenge,expires_at:new Date(Date.now()+300000).toISOString()}));
  const q=new URLSearchParams({client_id:env('TELEGRAM_CLIENT_ID'),redirect_uri:`${appUrl()}/`,response_type:'code',scope:'openid profile',state,nonce,code_challenge:data.challenge,code_challenge_method:'S256'});
  return {state,url:`https://oauth.telegram.org/auth?${q}`};
 }
 if(data.action==='oidc-finish'){
  if(typeof data.state!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(data.state)||typeof data.verifier!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(data.verifier)||typeof data.code!=='string'||data.code.length>4096)throw new Error('invalid_state');
  const challenge=base64url(await sha256(data.verifier));
  const claimed=checked(await db.from('filelab_oidc').delete().eq('state',data.state).eq('challenge',challenge).gt('expires_at',new Date().toISOString()).select('nonce').maybeSingle());if(!claimed)throw new Error('invalid_state');
  const client=env('TELEGRAM_CLIENT_ID');const resp=await fetch('https://oauth.telegram.org/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Authorization:`Basic ${btoa(`${client}:${env('TELEGRAM_CLIENT_SECRET')}`)}`},body:new URLSearchParams({grant_type:'authorization_code',code:data.code,redirect_uri:`${appUrl()}/`,client_id:client,code_verifier:data.verifier}),signal:AbortSignal.timeout(10000)});
  const tokens=await resp.json();if(!resp.ok||typeof tokens.id_token!=='string')throw new Error('invalid_state');
  const {payload}=await jwtVerify(tokens.id_token,jwks,{issuer:'https://oauth.telegram.org',audience:client,algorithms:['RS256'],requiredClaims:['exp','iat','sub','nonce'],maxTokenAge:'5m',clockTolerance:30});
  if(payload.nonce!==claimed.nonce)throw new Error('invalid_state');return sessionFor(telegramId(payload.id),typeof payload.name==='string'?payload.name.slice(0,120):'Telegram');
 }
 throw new Error('invalid_request');
}));
