import {uuid} from './security.ts';
export const categories=['payment','technical','account','feedback','other'] as const;
export const statuses=['open','waiting_user','resolved'] as const;
export function validateSupport(data:Record<string,unknown>){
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
export function canUseStaff(requested:boolean,telegramId:unknown,allowlist:string){return !requested|| (telegramId!=null&&String(telegramId)!=='0'&&allowlist.split(',').map(s=>s.trim()).includes(String(telegramId)));}
