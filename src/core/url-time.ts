export type QueryPair={key:string;value:string};
export function transformUrlText(value:string,mode:'encode'|'decode',form=false){
 return mode==='encode'?(form?encodeURIComponent(value).replace(/%20/g,'+'):encodeURIComponent(value)):decodeURIComponent(form?value.replace(/\+/g,' '):value);
}
function httpUrl(input:string){const url=new URL(input);if(!['http:','https:'].includes(url.protocol))throw Error('Поддерживаются абсолютные HTTP/HTTPS URL');return url;}
export function inspectUrl(input:string){
 const u=httpUrl(input);
 return {protocol:u.protocol,hostname:u.hostname,port:u.port,pathname:u.pathname,hash:u.hash,query:Array.from(u.searchParams,([key,value])=>({key,value}))};
}
export function updateQuery(input:string,pairs:QueryPair[]){
 const u=httpUrl(input);u.search='';for(const {key,value} of pairs)u.searchParams.append(key,value);return u.href;
}
export type TimestampUnit='seconds'|'milliseconds';
function result(ms:number,zone:string){
 if(!Number.isSafeInteger(ms)||Math.abs(ms)>8640000000000000)throw Error('Дата вне допустимого диапазона или точность меньше миллисекунды');
 const date=new Date(ms);
 return {seconds:ms/1000,milliseconds:ms,iso:date.toISOString(),local:new Intl.DateTimeFormat('ru-RU',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',fractionalSecondDigits:3,timeZoneName:'short',hourCycle:'h23'}).format(date)};
}
export function fromTimestamp(input:string,unit:TimestampUnit,zone:string){
 if(!/^[+-]?\d+(?:\.\d{1,3})?$/.test(input.trim()))throw Error('Введите числовой Unix Timestamp');
 const n=Number(input);return result(unit==='seconds'?Math.round(n*1000):n,zone);
}
export function fromIsoDate(input:string,zone:string){
 const m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/.exec(input.trim());
 if(!m)throw Error('Введите ISO 8601 с Z или явным смещением, например 2025-01-01T12:00:00+03:00');
 const [,y,mo,d,h,mi,s='0']=m;
 const year=Number(y),month=Number(mo),day=Number(d);
 const leap=year%4===0&&(year%100!==0||year%400===0);
 if(month<1||month>12||day<1||day>[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month-1]||Number(h)>23||Number(mi)>59||Number(s)>59)throw Error('Некорректная календарная дата');
 return result(Date.parse(input.trim()),zone);
}
