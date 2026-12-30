import { generateSchema, validateJson, parseBoundedJson } from './json-schema.ts';
import { generateTypes } from './type-generator.ts';
import { parse, stringify } from 'yaml';
export const devOperations = [
 ['convert','Конвертер JSON / YAML / XML / CSV'],['types','JSON → TypeScript'],['schema','JSON → JSON Schema'],['validate','Проверить JSON по схеме'],['regex','Regex Tester'],['fake','Генератор тестовых данных'],['cron','CRON Builder'],['openapi','OpenAPI Viewer'],['url','URL Encoder / Decoder'],['timestamp','Unix Timestamp'],['pretty','Форматировать JSON'],['minify','Сжать JSON'],['yaml','JSON → YAML'],['json','YAML → JSON'],['encode','Текст → Base64'],['decode','Base64 → текст'],['jwt','Декодировать JWT'],['uuid','Создать UUID v4'],['hash','SHA-256'],['compare','Сравнить JSON']
] as const;
export type DevOperation = typeof devOperations[number][0];
function decodeBase64(value:string):string {
 const normalized=value.replace(/-/g,'+').replace(/_/g,'/');
 return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(normalized),c=>c.charCodeAt(0)));
}
function canonical(value:unknown):unknown {
 if(Array.isArray(value))return value.map(canonical);
 if(value!==null&&typeof value==='object')return Object.fromEntries(Object.entries(value).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([key,item])=>[key,canonical(item)]));
 return value;
}
// Account for the expanded JSON representation before allocating the full
// string. YAML aliases may share large values or form cycles.
function yamlToBoundedJson(input:string):string{
 const value:unknown=parse(input,{maxAliasCount:50});
 let remaining=5000000,nodes=0;
 const active=new Set<object>();
 const charge=(n:number)=>{remaining-=n;if(remaining<0)throw Error('Превышен лимит размера результата');};
 function inspect(v:unknown,depth=0):void{
  if(++nodes>100000||depth>100)throw Error('Превышен лимит сложности данных');
  if(v===null||typeof v!=='object'){
   charge((JSON.stringify(v)??'null').length);
   return;
  }
  if(active.has(v))throw Error('Циклическая YAML ссылка');
  active.add(v);
  charge(2); // brackets
  const entries=Object.entries(v);
  for(let i=0;i<entries.length;i++){
   const [key,item]=entries[i];
   charge(1+2*(depth+1)+(i?1:0)); // newline, indent, comma
   if(!Array.isArray(v))charge(JSON.stringify(key).length+2);
   inspect(item,depth+1);
  }
  if(entries.length)charge(1+2*depth);
  active.delete(v);
 }
 inspect(value);
 return JSON.stringify(value,null,2);
}
export async function runDevTool(operation:DevOperation,input:string,second=''):Promise<string>{
 if(input.length>500000||second.length>500000)throw Error('Превышен лимит размера данных');
 const result=await execute(operation,input,second);
 if(result.length>5000000)throw Error('Превышен лимит размера результата');
 return result;
}
async function execute(operation:DevOperation,input:string,second:string):Promise<string>{
 switch(operation){
 case 'convert':throw new Error('Выберите исходный и выходной форматы');
 case 'types':return generateTypes(input);
 case 'schema':return generateSchema(input);
 case 'validate':{const errors=validateJson(input,second);return JSON.stringify({valid:!errors.length,errors},null,2);}
 case 'regex':throw new Error('Regex выполняется в отдельном Web Worker');
 case 'fake':throw new Error('Настройте поля генератора');
 case 'cron':throw new Error('Настройте расписание в CRON Builder');
 case 'openapi':throw new Error('Откройте спецификацию в OpenAPI Viewer');
 case 'url':case 'timestamp':throw new Error('Используйте настройки инструмента');
 case 'pretty':return JSON.stringify(parseBoundedJson(input),null,2);
 case 'minify':return JSON.stringify(parseBoundedJson(input));
 case 'yaml':return stringify(parseBoundedJson(input));
 case 'json':return yamlToBoundedJson(input);
 case 'encode':return btoa(Array.from(new TextEncoder().encode(input),byte=>String.fromCharCode(byte)).join(''));
 case 'decode':return decodeBase64(input);
 case 'jwt':{
 const parts=input.trim().split('.');
 if(parts.length!==3||!parts[0]||!parts[1])throw new Error('Ожидается JWT из трёх частей');
 return JSON.stringify({header:parseBoundedJson(decodeBase64(parts[0])),payload:parseBoundedJson(decodeBase64(parts[1])),signatureVerified:false},null,2);
 }
 case 'uuid':return crypto.randomUUID();
 case 'hash':return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input))),byte=>byte.toString(16).padStart(2,'0')).join('');
 case 'compare':return JSON.stringify(canonical(parseBoundedJson(input)))===JSON.stringify(canonical(parseBoundedJson(second)))?'JSON совпадают':'JSON различаются';
 }
}
