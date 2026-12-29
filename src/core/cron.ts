const bounds=[[0,59],[0,23],[1,31],[1,12],[0,7]] as const;
export const cronLabels=['Минуты','Часы','Дни месяца','Месяцы','Дни недели'];
export const cronPresets=[['Каждую минуту','* * * * *'],['Каждые 5 минут','*/5 * * * *'],['Каждый час','0 * * * *'],['Ежедневно в 09:00','0 9 * * *'],['По будням в 09:00','0 9 * * 1-5'],['Первого числа месяца','0 0 1 * *']] as const;
export function parseCron(expression:string){
 const fields=expression.trim().split(/\s+/);
 if(fields.length!==5||expression.length>500)throw Error('Ожидаются пять полей CRON');
 return fields.map((field,index)=>{
  const [min,max]=bounds[index],values=new Set<number>();
  for(const part of field.split(',')){
   const match=/^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/.exec(part);
   if(!match)throw Error(cronLabels[index]+': неверный синтаксис');
   const step=match[2]?Number(match[2]):1;
   const range=match[1]==='*'?[min,max]:match[1].split('-').map(Number);
   const start=range[0],end=range[1]??(match[2]?max:start);
   if(start<min||end>max||start>end||step<1||!Number.isSafeInteger(step))throw Error(cronLabels[index]+': недопустимый диапазон или шаг');
   for(let n=start;n<=end;n+=step)values.add(index===4&&n===7?0:n);
  }
  return {values,wildcard:field.startsWith('*')};
 });
}
export function explainCron(expression:string){
 const fields=parseCron(expression);
 const names=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
 return fields.map((f,i)=>cronLabels[i]+': '+(f.values.size===(i===4?7:bounds[i][1]-bounds[i][0]+1)?'любые':[...f.values].sort((a,b)=>a-b).map(n=>i===4?names[n]:String(n)).join(', '))).join('; ')+(fields[2].wildcard||fields[4].wildcard?'':'. День месяца или день недели (достаточно одного совпадения).');
}
export function nextCron(expression:string,zone:string,after:Date,count=5):string[]{
 const f=parseCron(expression);
 if(!Number.isFinite(after.getTime())||!Number.isInteger(count)||count<1||count>20)throw Error('Некорректная дата или количество');
 const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'});
 const results:string[]=[];
 const start=Math.floor(after.getTime()/60000)*60000+60000;
 // Iterate absolute minutes so repeated local times are distinct and missing times are skipped.
 const limit=start+366*24*60*60000;
 for(let t=start;t<limit&&results.length<count;t+=60000){
  const parts=Object.fromEntries(formatter.formatToParts(t).map(p=>[p.type,p.value]));
  const minute=Number(parts.minute),hour=Number(parts.hour),day=Number(parts.day),month=Number(parts.month),year=Number(parts.year);
  if(!f[0].values.has(minute)||!f[1].values.has(hour)||!f[3].values.has(month))continue;
  const weekday=new Date(Date.UTC(year,month-1,day)).getUTCDay();
  const dom=f[2].values.has(day),dow=f[4].values.has(weekday);
  if(f[2].wildcard||f[4].wildcard?dom&&dow:dom||dow)results.push(new Date(t).toISOString());
 }
 return results;
}
