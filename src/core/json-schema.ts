type Schema=Record<string,unknown>;
export function inferSchema(v:unknown,depth=0):Schema{
 if(depth>100)throw Error('Слишком глубокие данные');
 if(v===null)return {type:'null'};
 if(Array.isArray(v)){const variants=[...new Map(v.map(x=>{const s=inferSchema(x,depth+1);return [JSON.stringify(s),s] as const;})).values()];return {type:'array',items:variants.length===0?{}:variants.length===1?variants[0]:{anyOf:variants}};}
 if(typeof v==='object'){const entries=Object.entries(v);return {type:'object',properties:Object.fromEntries(entries.map(([k,x])=>[k,inferSchema(x,depth+1)])),required:entries.map(([k])=>k)};}
 return {type:typeof v};
}
export function generateSchema(input:string){if(input.length>500000)throw Error('Превышен лимит размера JSON');return JSON.stringify({$schema:'https://json-schema.org/draft/2020-12/schema',...inferSchema(parseBoundedJson(input))},null,2);}
export type ValidationIssue={path:string;message:string};
const supported=new Set(['$schema','$defs','$ref','pattern','patternProperties','prefixItems','contains','minContains','maxContains','uniqueItems','dependentRequired','default','examples','deprecated','readOnly','writeOnly','$comment','dependentSchemas','title','description','type','properties','required','items','anyOf','allOf','oneOf','not','if','then','else','enum','const','additionalProperties','propertyNames','multipleOf','minimum','maximum','exclusiveMinimum','exclusiveMaximum','minProperties','maxProperties','minLength','maxLength','minItems','maxItems']);
const types=['null','boolean','number','integer','string','array','object'];
const object=(v:unknown):v is Schema=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function checkSchema(s:unknown,depth=0):void{
 if(depth>100)throw Error('Слишком глубокая схема');
 if(typeof s==='boolean')return;
 if(!object(s))throw Error('Схема должна быть объектом или boolean');
 for(const k of Object.keys(s))if(!supported.has(k))throw Error('Неподдерживаемое правило: '+k);
 if('$schema' in s&&s.$schema!=='https://json-schema.org/draft/2020-12/schema')throw Error('Поддерживается подмножество Draft 2020-12');
 if('type' in s){const t=Array.isArray(s.type)?s.type:[s.type];if(!t.length||t.some(x=>typeof x!=='string'||!types.includes(x))||new Set(t).size!==t.length)throw Error('Некорректный type');}
 if('required' in s&&(!Array.isArray(s.required)||s.required.some(x=>typeof x!=='string')||new Set(s.required).size!==s.required.length))throw Error('Некорректный required');
 if('$ref' in s&&(typeof s.$ref!=='string'||!(s.$ref==='#'||s.$ref.startsWith('#/'))))throw Error('Разрешены только локальные JSON Pointer ссылки');
 if('pattern' in s){if(typeof s.pattern!=='string'||s.pattern.length>1000)throw Error('Некорректный pattern');new RegExp(s.pattern,'u');}
 if('patternProperties' in s){if(!object(s.patternProperties))throw Error('Некорректный patternProperties');for(const [key,sub] of Object.entries(s.patternProperties)){if(key.length>1000)throw Error('Слишком длинный patternProperties');new RegExp(key,'u');checkSchema(sub,depth+1);}}
 if('$defs' in s){if(!object(s.$defs))throw Error('Некорректный $defs');Object.values(s.$defs).forEach(x=>checkSchema(x,depth+1));}
 if('dependentRequired' in s&&(!object(s.dependentRequired)||Object.values(s.dependentRequired).some(x=>!Array.isArray(x)||x.some(k=>typeof k!=='string')||new Set(x).size!==x.length)))throw Error('Некорректный dependentRequired');
 if('dependentSchemas' in s){if(!object(s.dependentSchemas))throw Error('Некорректный dependentSchemas');Object.values(s.dependentSchemas).forEach(x=>checkSchema(x,depth+1));}
 if('properties' in s){if(!object(s.properties))throw Error('Некорректный properties');Object.values(s.properties).forEach(x=>checkSchema(x,depth+1));}
 for(const k of ['items','contains','additionalProperties','propertyNames','not','if','then','else'])if(k in s)checkSchema(s[k],depth+1);
 for(const k of ['anyOf','allOf','oneOf','prefixItems'])if(k in s){const list=s[k];if(!Array.isArray(list)||!list.length)throw Error('Некорректный '+k);list.forEach(x=>checkSchema(x,depth+1));}
 for(const k of ['deprecated','readOnly','writeOnly'])if(k in s&&typeof s[k]!=='boolean')throw Error('Некорректный '+k);
 for(const k of ['title','description','$comment'])if(k in s&&typeof s[k]!=='string')throw Error('Некорректный '+k);
 if('examples' in s&&!Array.isArray(s.examples))throw Error('Некорректный examples');
 if('uniqueItems' in s&&typeof s.uniqueItems!=='boolean')throw Error('Некорректный uniqueItems');
 if('multipleOf' in s&&(typeof s.multipleOf!=='number'||!Number.isFinite(s.multipleOf)||s.multipleOf<=0))throw Error('Некорректный multipleOf');
 if('enum' in s&&(!Array.isArray(s.enum)||!s.enum.length))throw Error('Некорректный enum');
 for(const k of ['minimum','maximum','exclusiveMinimum','exclusiveMaximum','minProperties','maxProperties','minLength','maxLength','minItems','maxItems','minContains','maxContains'])if(k in s&&(typeof s[k]!=='number'||!Number.isFinite(s[k])||(!['minimum','maximum','exclusiveMinimum','exclusiveMaximum'].includes(k)&&(!Number.isInteger(s[k])||Number(s[k])<0))))throw Error('Некорректный '+k);
}
function equal(a:unknown,b:unknown,budget:{remaining:number},depth=0):boolean{
 if(--budget.remaining<0||depth>100)throw Error('Превышен лимит сложности сравнения');
 if(a===b)return true;
 if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((x,i)=>equal(x,b[i],budget,depth+1));
 if(object(a)&&object(b))return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.prototype.hasOwnProperty.call(b,k)&&equal(a[k],b[k],budget,depth+1));
 return false;
}
// Compare decimal representations with integer arithmetic, avoiding binary division rounding.
function isMultiple(value:number,divisor:number):boolean{if(!Number.isFinite(value))return false;const parts=(n:number)=>{const [mantissa,exponent='0']=String(n).split('e');const [whole,fraction='']=mantissa.split('.');return {coefficient:BigInt(whole+fraction),power:Number(exponent)-fraction.length};};const a=parts(value),b=parts(divisor),power=Math.min(a.power,b.power);return (a.coefficient*10n**BigInt(a.power-power))%(b.coefficient*10n**BigInt(b.power-power))===0n;}
const pointer=(p:string,k:string)=>p+'/'+k.replace(/~/g,'~0').replace(/\//g,'~1');
function resolveRef(root:unknown,ref:string):unknown{
 let target=root;const fragment=decodeURIComponent(ref.slice(1));if(!fragment)return target;
 for(const token of fragment.slice(1).split('/')){if(/~(?![01])/u.test(token))throw Error('Некорректный JSON Pointer');const key=token.replace(/~1/g,'/').replace(/~0/g,'~');if(target===null||typeof target!=='object'||!Object.prototype.hasOwnProperty.call(target,key))throw Error('Ссылка не найдена: '+ref);target=(target as Schema)[key];}return target;
}
function validate(v:unknown,s:unknown,p:string,depth=0,budget:{remaining:number;root:unknown;allowPattern:boolean}={remaining:100000,root:s,allowPattern:false}):ValidationIssue[]{
 if(--budget.remaining<0)throw Error('Превышен лимит сложности валидации');
 if(depth>100)throw Error('Слишком глубокие данные');
 const errors:ValidationIssue[]=[];const fail=(message:string,path=p)=>{if(--budget.remaining<0)throw Error('Превышен лимит сложности валидации');errors.push({path,message});};
 if(s===true)return errors;if(s===false){fail('Значение запрещено схемой');return errors;}if(!object(s))throw Error('Некорректная схема');
 if(typeof s.$ref==='string'){const target=resolveRef(budget.root,s.$ref);checkSchema(target);errors.push(...validate(v,target,p,depth+1,budget));}
 if(typeof s.pattern==='string'){if(!budget.allowPattern)throw Error('pattern доступен только в Web Worker');if(typeof v==='string'&&!new RegExp(s.pattern,'u').test(v))fail('Не соответствует pattern');}
 const actual=v===null?'null':Array.isArray(v)?'array':typeof v;
 if('type' in s&&!(Array.isArray(s.type)?s.type:[s.type]).some(t=>t===actual||t==='integer'&&typeof v==='number'&&Number.isInteger(v)))fail('Ожидаемый тип: '+String(s.type));
 if(Array.isArray(s.enum)&&!s.enum.some(x=>equal(x,v,budget)))fail('Значение отсутствует в enum');
 if('const' in s&&!equal(s.const,v,budget))fail('Значение не совпадает с const');
 if(Array.isArray(s.anyOf)&&!s.anyOf.some(x=>validate(v,x,p,depth+1,budget).length===0))fail('Не соответствует ни одному варианту anyOf');
 if(Array.isArray(s.allOf))for(const x of s.allOf)errors.push(...validate(v,x,p,depth+1,budget));
 if(Array.isArray(s.oneOf)&&s.oneOf.filter(x=>validate(v,x,p,depth+1,budget).length===0).length!==1)fail('Требуется ровно один вариант oneOf');
 if('not' in s&&validate(v,s.not,p,depth+1,budget).length===0)fail('Значение соответствует запрещённой схеме not');
 if('if' in s){const branch=validate(v,s.if,p,depth+1,budget).length===0?'then':'else';if(branch in s)errors.push(...validate(v,s[branch],p,depth+1,budget));}
 if(typeof v==='number'){if(typeof s.multipleOf==='number'&&!isMultiple(v,s.multipleOf))fail('Не кратно multipleOf');if(typeof s.exclusiveMinimum==='number'&&v<=s.exclusiveMinimum)fail('Не больше exclusiveMinimum');if(typeof s.exclusiveMaximum==='number'&&v>=s.exclusiveMaximum)fail('Не меньше exclusiveMaximum');if(typeof s.minimum==='number'&&v<s.minimum)fail('Меньше minimum');if(typeof s.maximum==='number'&&v>s.maximum)fail('Больше maximum');}
 const size=typeof v==='string'?[...v].length:Array.isArray(v)?v.length:null;
 if(size!==null){const min=typeof v==='string'?s.minLength:s.minItems,max=typeof v==='string'?s.maxLength:s.maxItems;if(typeof min==='number'&&size<min)fail('Недостаточная длина');if(typeof max==='number'&&size>max)fail('Превышена длина');}
 if(Array.isArray(v)&&s.uniqueItems===true){const seen=new Set<string>();const canonical=(x:unknown,depth=0):string=>{if(depth>100||--budget.remaining<0)throw Error('Превышен лимит сложности валидации');if(Array.isArray(x))return '['+x.map(y=>canonical(y,depth+1)).join(',')+']';if(object(x))return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k],depth+1)).join(',')+'}';return JSON.stringify(x);};for(const x of v){const key=canonical(x);if(seen.has(key)){fail('Элементы массива должны быть уникальными');break;}seen.add(key);}}
 if(Array.isArray(v)&&'contains' in s){let count=0;for(const x of v)if(!validate(x,s.contains,p,depth+1,budget).length)count++;if(count<(typeof s.minContains==='number'?s.minContains:1)||typeof s.maxContains==='number'&&count>s.maxContains)fail('Количество совпадений contains вне границ');}
 if(Array.isArray(v)){const prefix=Array.isArray(s.prefixItems)?s.prefixItems:[];v.forEach((x,i)=>{if(i<prefix.length)errors.push(...validate(x,prefix[i],pointer(p,String(i)),depth+1,budget));else if('items' in s)errors.push(...validate(x,s.items,pointer(p,String(i)),depth+1,budget));});}
 if(object(v)){if(object(s.dependentRequired))for(const [key,list] of Object.entries(s.dependentRequired))if(Object.hasOwn(v,key)&&Array.isArray(list))for(const required of list)if(!Object.hasOwn(v,required))fail('Зависимое поле отсутствует',pointer(p,required));if(object(s.dependentSchemas))for(const [key,sub] of Object.entries(s.dependentSchemas))if(Object.hasOwn(v,key))errors.push(...validate(v,sub,p,depth+1,budget));if('propertyNames' in s)for(const key of Object.keys(v))errors.push(...validate(key,s.propertyNames,pointer(p,key),depth+1,budget));const count=Object.keys(v).length;if(typeof s.minProperties==='number'&&count<s.minProperties)fail('Недостаточно свойств');if(typeof s.maxProperties==='number'&&count>s.maxProperties)fail('Слишком много свойств');const props=object(s.properties)?s.properties:{};const patterns=object(s.patternProperties)?Object.entries(s.patternProperties).map(([key,sub])=>({regex:new RegExp(key,'u'),sub})):[];if(patterns.length&&!budget.allowPattern)throw Error('patternProperties доступен только в Web Worker');if(Array.isArray(s.required))for(const k of s.required)if(!Object.prototype.hasOwnProperty.call(v,k))fail('Обязательное поле отсутствует',pointer(p,k));for(const [k,x] of Object.entries(v)){let matched=Object.hasOwn(props,k);if(matched)errors.push(...validate(x,props[k],pointer(p,k),depth+1,budget));for(const {regex,sub} of patterns){if(--budget.remaining<0)throw Error('Превышен лимит сложности валидации');if(regex.test(k)){matched=true;errors.push(...validate(x,sub,pointer(p,k),depth+1,budget));}}if(!matched&&'additionalProperties' in s)errors.push(...validate(x,s.additionalProperties,pointer(p,k),depth+1,budget));}}
 return errors;
}
export function parseBoundedJson(source:string):unknown{const root:unknown=JSON.parse(source);let nodes=0;const visit=(v:unknown,depth=0):void=>{if(++nodes>100000||depth>100)throw Error('Превышен лимит сложности JSON');if(typeof v==='number'&&!Number.isFinite(v))throw Error('Число вне поддерживаемого диапазона');if(v!==null&&typeof v==='object')for(const child of Object.values(v))visit(child,depth+1);};visit(root);return root;}
export function validateJson(input:string,schema:string,allowPattern=false){if(input.length>500000||schema.length>100000)throw Error('Превышен лимит размера JSON или схемы');const s=parseBoundedJson(schema);checkSchema(s);return validate(parseBoundedJson(input),s,'',0,{remaining:100000,root:s,allowPattern});}
