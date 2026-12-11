import {admin,appUrl,body,bot,checked,env,json} from '../_shared/server.ts';
import {equal,paymentFields,telegramId,uuid} from '../_shared/security.ts';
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
