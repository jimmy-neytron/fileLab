import {parse,stringify} from 'yaml';
export type DataFormat='json'|'yaml'|'xml'|'csv';
export type Separator=','|';'|'\t';
export function parseCsv(input:string,separator:Separator=','):Record<string,string>[]{
 const rows:string[][]=[];let row:string[]=[],field='',quoted=false,closed=false;
 const cell=()=>{row.push(field);field='';closed=false;};
 const line=()=>{cell();rows.push(row);row=[];};
 const source=input.replace(/^\uFEFF/,'');
 for(let i=0;i<source.length;i++){
  const c=source[i];
  if(quoted){if(c==='"'){if(source[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
  if(c===separator){cell();continue;}
  if(c==='\r'||c==='\n'){if(c==='\r'&&source[i+1]==='\n')i++;line();continue;}
  if(closed)throw new Error('Недопустимый символ после кавычек CSV');
  if(c==='"'){if(field)throw new Error('Некорректные кавычки CSV');quoted=true;}else field+=c;
 }
 if(quoted)throw new Error('Незакрытые кавычки CSV');
 if(row.length||field||closed)line();
 const headers=rows.shift();
 if(!headers||headers.some(h=>!h)||new Set(headers).size!==headers.length)throw new Error('CSV требует уникальные непустые заголовки');
 return rows.map((values,i)=>{if(values.length!==headers.length)throw new Error('Неверное число столбцов в строке '+(i+2));return Object.fromEntries(headers.map((h,j)=>[h,values[j]]));});
}
export function toCsv(value:unknown,separator:Separator=','):string{
 const rows=Array.isArray(value)?value:[value];
 if(!rows.length)throw new Error('Нет строк для CSV');
 if(rows.some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw new Error('CSV требует объект или массив объектов');
 const records=rows as Record<string,unknown>[];
 const headers=[...new Set(records.flatMap(Object.keys))];
 if(!headers.length||headers.some(h=>!h))throw new Error('Нет допустимых заголовков CSV');
 const quote=(s:string)=>(s===''&&headers.length===1)||s.includes(separator)||/["\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
 return [headers.map(quote).join(separator),...records.map(r=>headers.map(h=>{const v=Object.prototype.hasOwnProperty.call(r,h)?r[h]:null;return quote(v==null?'':typeof v==='object'?JSON.stringify(v):String(v));}).join(separator))].join('\r\n');
}
function parseXml(input:string):unknown{
 if(/<!DOCTYPE|<!ENTITY/i.test(input))throw new Error('DTD и XML entities не поддерживаются');
 const doc=new DOMParser().parseFromString(input,'application/xml');
 if(doc.getElementsByTagName('parsererror').length)throw new Error('Некорректный XML');
 function read(el:Element):unknown{
  const entries:Record<string,unknown>=Object.create(null);
  for(const attr of Array.from(el.attributes))entries['@'+attr.name]=attr.value;
  const children=Array.from(el.children);
  const text=Array.from(el.childNodes).filter(n=>n.nodeType===3||n.nodeType===4).map(n=>n.nodeValue??'').join('');
  if(!children.length&&!el.attributes.length)return text;
  if(text.trim())entries['#text']=text;
  for(const child of children){const key=child.tagName;const value=read(child);if(Object.prototype.hasOwnProperty.call(entries,key)){const previous=entries[key];entries[key]=Array.isArray(previous)?[...previous,value]:[previous,value];}else entries[key]=value;}
  return entries;
 }
 return {[doc.documentElement.tagName]:read(doc.documentElement)};
}
function toXml(value:unknown):string{
 const escape=(v:unknown)=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const name=(key:string)=>{if(!/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(key))throw new Error('Недопустимое имя XML: '+key);return key;};
 function node(key:string,v:unknown):string{
  name(key);
  if(Array.isArray(v))return v.map(item=>node(key,item)).join('');
  if(v!==null&&typeof v==='object'){
   const entries=Object.entries(v);
   const attrs=entries.filter(([k])=>k.startsWith('@')).map(([k,val])=>' '+name(k.slice(1))+'="'+escape(val)+'"').join('');
   return '<'+key+attrs+'>'+entries.filter(([k])=>!k.startsWith('@')).map(([k,val])=>k==='#text'?escape(val):node(k,val)).join('')+'</'+key+'>';
  }
  return '<'+key+'>'+escape(v)+'</'+key+'>';
 }
 const entries=value&&typeof value==='object'&&!Array.isArray(value)?Object.entries(value):[];
 const body=entries.length===1&&!Array.isArray(entries[0][1])&&!/^[@#]/.test(entries[0][0])?node(entries[0][0],entries[0][1]):node('root',Array.isArray(value)?{item:value}:value);
 const result='<?xml version="1.0" encoding="UTF-8"?>\n'+body;
 parseXml(result);return result;
}
export function convertData(input:string,from:DataFormat,to:DataFormat,separator:Separator=','):string{
 if(input.length>2000000)throw Error('Превышен лимит размера данных');
 if(!input.trim())throw new Error('Введите исходные данные');
 const value=from==='json'?JSON.parse(input):from==='yaml'?parse(input,{maxAliasCount:100}):from==='csv'?parseCsv(input,separator):parseXml(input);
 let nodes=0;const active=new Set<object>();function inspect(v:unknown,depth=0):void{if(++nodes>100000||depth>100)throw Error('Слишком сложные данные');if(v===null||typeof v!=='object')return;if(active.has(v))throw Error('Циклическая YAML ссылка');active.add(v);for(const x of Object.values(v))inspect(x,depth+1);active.delete(v);}inspect(value);
 if(to==='json')return JSON.stringify(value,null,2);
 if(to==='yaml')return stringify(value);
 if(to==='csv')return toCsv(value,separator);
 return toXml(value);
}
