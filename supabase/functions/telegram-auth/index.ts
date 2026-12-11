import {createRemoteJWKSet,jwtVerify} from 'npm:jose@5.10.0';
import {admin,appUrl,browser,checked,env,publicAuth} from '../_shared/server.ts';
import {base64url,hex,hmac,randomToken,sha256,telegramId,verifyInitData} from '../_shared/security.ts';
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
