import {admin,appUrl,bot,browser,checked,user} from '../_shared/server.ts';
import {validateSupport,canUseStaff} from '../_shared/support-validation.ts';
import {telegramId} from '../_shared/security.ts';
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
  const rows=checked(await q.order('updated_at',{ascending:false}).order('id',{ascending:false}).range(page*30,page*30+30));if(rows==null)throw new Error('database_error');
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
