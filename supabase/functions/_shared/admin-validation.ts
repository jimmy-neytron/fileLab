import {telegramId,uuid} from './security.ts';
const invalid=()=>{throw new Error('invalid_request');};
export function paymentFilter(data:Record<string,unknown>){
 const query=data.query??'',status=data.status??'all',page=data.page??0,ticket=data.ticketId??null;
 if(typeof query!=='string'||query.length>256||typeof status!=='string'||!['all','paid','refunded','review'].includes(status)||typeof page!=='number'||!Number.isInteger(page)||page<0||page>10000||(ticket!==null&&!uuid(ticket)))return invalid();
 const date=(v:unknown)=>{if(v===null||v===undefined||v==='')return null;if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)||!Number.isFinite(Date.parse(v)))return invalid();return v;};
 const from=date(data.from),to=date(data.to);if(from&&to&&from>=to)return invalid();
 return {p_query:query.trim(),p_status:status,p_from:from,p_to:to,p_ticket:ticket,p_page:page};
}
export function refundInput(data:Record<string,unknown>){
 const charge=data.chargeId,reason=data.reason,ticket=data.ticketId??null;
 if(typeof charge!=='string'||!charge.trim()||charge.length>256||typeof reason!=='string'||reason.trim().length<3||reason.trim().length>500||(ticket!==null&&!uuid(ticket)))return invalid();
 return {charge,reason:reason.trim(),ticket};
}
export function accountInput(data:Record<string,unknown>){return telegramId(data.telegramId);}
// A refund has the same transaction ID as the incoming payment, but an outgoing receiver.
export function matchesRefund(t:any,charge:string,owner:number,stars:number):boolean{
 return !!t&&t.id===charge&&t.amount===stars&&(t.nanostar_amount??0)===0&&t.receiver?.type==='user'&&t.receiver.user?.id===owner&&!t.source;
}
