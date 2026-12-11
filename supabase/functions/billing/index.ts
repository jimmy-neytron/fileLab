import {admin,appUrl,bot,browser,checked,env,user} from '../_shared/server.ts';
import {uuid,telegramId,randomToken,sha256,hex} from '../_shared/security.ts';
const adminIds=()=>new Set((Deno.env.get('FILELAB_ADMIN_TELEGRAM_IDS')||'').split(',').map(v=>v.trim()).filter(Boolean));
Deno.serve(browser(async(req,data)=>{
 const db=admin();const plan=checked(await db.from('filelab_plans').select('stars,enabled,announcement').eq('id','pro').single());
 const supportUrl=new URL(`${appUrl()}/support`);
 const publicInfo={announcement:plan.announcement,stars:plan.stars,salesEnabled:plan.enabled,botUsername:env('TELEGRAM_BOT_USERNAME'),supportUrl:supportUrl.href,termsUrl:`${appUrl()}/terms`,privacyUrl:`${appUrl()}/privacy`,operator:Deno.env.get('FILELAB_OPERATOR')||''};
 if(data.action==='plan')return publicInfo;
 const u=await user(req);const a=checked(await db.from('telegram_accounts').select('telegram_id,display_name').eq('user_id',u.id).maybeSingle());
 const isAdmin=!!a&&adminIds().has(String(a.telegram_id));
 const until=checked(await db.rpc('filelab_pro_until',{p_user:u.id})) as string|null;
 const status=async()=>{const subs=checked(await db.from('filelab_orders').select('id,first_charge,canceled,expires_at,checkout_id,stars').eq('user_id',u.id).order('created_at',{ascending:false}).limit(30));const subscription=subs.find(s=>s.first_charge&&!s.canceled)||subs.find(s=>s.first_charge);const pending=subs.find(s=>!s.canceled&&!s.first_charge&&(s.checkout_id||Date.parse(s.expires_at)>Date.now()));return {...publicInfo,linked:!!a,name:a?.display_name||'',telegramId:a?String(a.telegram_id):null,pro:!!until&&Date.parse(until)>Date.now(),until,isAdmin,subscription:subscription?{id:subscription.id,canceled:subscription.canceled,stars:subscription.stars}:null,pending:!!pending};};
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
   if(typeof data.chargeId!=='string'||data.chargeId.length>256)throw new Error('invalid_request');const p=checked(await db.from('filelab_payments').select('*').eq('charge_id',data.chargeId).single());if(!p.refunded){const o=checked(await db.from('filelab_orders').select('*').eq('id',p.order_id).single());const owner=checked(await db.from('telegram_accounts').select('telegram_id').eq('user_id',o.user_id).single());if(o.first_charge&&!o.canceled){await bot('editUserStarSubscription',{user_id:telegramId(owner.telegram_id),telegram_payment_charge_id:o.first_charge,is_canceled:true});checked(await db.from('filelab_orders').update({canceled:true}).eq('id',o.id));}await bot('refundStarPayment',{user_id:telegramId(owner.telegram_id),telegram_payment_charge_id:p.charge_id});checked(await db.rpc('filelab_record_refund',{p_order:o.id,p_tg:owner.telegram_id,p_stars:p.stars,p_charge:p.charge_id}));}
  }else throw new Error('invalid_request');
  checked(await db.from('filelab_admin_log').insert({actor:u.id,action:data.action,details:data}));return {ok:true};
 }
 throw new Error('invalid_request');
}));
