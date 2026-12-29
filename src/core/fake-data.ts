export const fieldTypes=['id','uuid','firstName','lastName','email','phone','city','address','integer','decimal','boolean','date','text','null'] as const;
export type FieldType=typeof fieldTypes[number];
export interface FakeField {name:string;type:FieldType}
export type FakeLocale='ru'|'en';
const dictionaries={
 ru:{firstName:['Анна','Иван','Мария','Алексей','Ольга'],lastName:['Смирнов','Иванов','Кузнецов','Попов','Соколов'],city:['Москва','Казань','Пермь','Тула','Омск'],street:['Учебная','Примерная','Тестовая'],text:['Тестовая запись','Пример данных','Учебный объект']},
 en:{firstName:['Alex','Sam','Jordan','Taylor','Morgan'],lastName:['Smith','Brown','Lee','Clark','Wilson'],city:['London','Bristol','York','Leeds','Bath'],street:['Example Street','Sample Road','Test Lane'],text:['Sample record','Test data','Example object']}
};
function randomSource(seed:string){
 let state=2166136261;
 for(const c of seed){state=Math.imul(state^c.codePointAt(0)!,16777619);}
 return ()=>{state=(state+0x6D2B79F5)|0;let t=Math.imul(state^(state>>>15),1|state);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};
}
export function generateFakeData(fields:FakeField[],count:number,locale:FakeLocale,seed:string){
 if(!Number.isInteger(count)||count<1||count>10000)throw Error('Количество записей: от 1 до 10 000');
 if(!fields.length||fields.length>50||fields.some(f=>!f.name.trim()||f.name.length>100||!fieldTypes.includes(f.type))||new Set(fields.map(f=>f.name)).size!==fields.length)throw Error('Укажите от 1 до 50 полей с уникальными непустыми именами');
 if(locale!=='ru'&&locale!=='en')throw Error('Неизвестная локаль');
 const random=randomSource(seed),dict=dictionaries[locale];
 const int=(max:number)=>Math.floor(random()*max);
 const pick=(items:string[])=>items[int(items.length)];
 const uuid=()=>Array.from({length:32},(_,i)=>i===12?'4':i===16?(8+int(4)).toString(16):int(16).toString(16)).join('').replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');
 return Array.from({length:count},(_,index)=>Object.fromEntries(fields.map(field=>{
 let value:string|number|boolean|null;
 switch(field.type){
 case 'id':value=index+1;break;
 case 'uuid':value=uuid();break;
 case 'firstName':value=pick(dict.firstName);break;
 case 'lastName':value=pick(dict.lastName);break;
 case 'email':value='user'+(index+1)+'-'+int(100000)+'@example.test';break;
 case 'phone':value=locale==='en'?'+44 7700 900'+String(int(1000)).padStart(3,'0'):'+7 000 '+String(int(10000000)).padStart(7,'0');break;
 case 'city':value=pick(dict.city);break;
 case 'address':value=pick(dict.city)+', '+pick(dict.street)+' '+(1+int(100));break;
 case 'integer':value=int(10001);break;
 case 'decimal':value=int(1000001)/100;break;
 case 'boolean':value=random()<0.5;break;
 case 'date':value=new Date(Date.UTC(2020,0,1)+int(3653)*86400000).toISOString().slice(0,10);break;
 case 'text':value=pick(dict.text);break;
 case 'null':value=null;break;
 }
 return [field.name,value];
 })));
}
