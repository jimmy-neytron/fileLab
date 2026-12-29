import {parse} from 'yaml';
type Obj=Record<string,unknown>;
const obj=(v:unknown):v is Obj=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const methods=['get','put','post','delete','options','head','patch','trace'];
export interface ApiOperation {method:string;path:string;tags:string[];summary:string;details:Obj}
export interface ApiDocument {title:string;version:string;operations:ApiOperation[];schemas:Obj;issues:string[]}
export function inspectOpenApi(source:string):ApiDocument{
 if(source.length>2000000)throw Error('Спецификация превышает 2 млн символов');
 const root:unknown=parse(source,{maxAliasCount:50});
 if(!obj(root)||typeof root.openapi!=='string'||!/^3\.[01]\.\d+$/.test(root.openapi))throw Error('Ожидается OpenAPI 3.0 или 3.1');
 // Bound expanded YAML aliases and reject cycles before rendering or serializing.
 let nodes=0;const active=new Set<object>();
 function inspect(value:unknown,depth=0):void{if(++nodes>100000||depth>100)throw Error('Слишком сложная спецификация');if(value===null||typeof value!=='object')return;if(active.has(value))throw Error('Циклическая YAML ссылка');active.add(value);for(const child of Object.values(value))inspect(child,depth+1);active.delete(value);}
 inspect(root);
 const issues:string[]=[],operations:ApiOperation[]=[];
 const info=obj(root.info)?root.info:{};
 if(typeof info.title!=='string'||typeof info.version!=='string')issues.push('info.title и info.version обязательны');
 if(root.openapi.startsWith('3.0.')&&!obj(root.paths))issues.push('paths обязателен для OpenAPI 3.0');
 if(root.paths!==undefined&&!obj(root.paths))issues.push('paths должен быть объектом');
 function resolve(value:unknown):unknown{
  const seen=new Set<string>();
  while(obj(value)&&typeof value.$ref==='string'){
   const ref=value.$ref;if(!ref.startsWith('#/')||seen.has(ref)||seen.size>=50)return value;
   seen.add(ref);let target:unknown=root;
   for(const token of ref.slice(2).split('/')){const key=decodeURIComponent(token).replace(/~1/g,'/').replace(/~0/g,'~');target=obj(target)&&Object.prototype.hasOwnProperty.call(target,key)?target[key]:undefined;}
   if(target===undefined){issues.push('Не найдена ссылка '+ref);return value;}value=target;
  }return value;
 }
 for(const [path,raw] of Object.entries(obj(root.paths)?root.paths:{})){
  if(path.startsWith('x-'))continue;
  if(!path.startsWith('/'))issues.push('Некорректный путь: '+path);
  const item=resolve(raw);if(!obj(item)){issues.push('Некорректный Path Item: '+path);continue;}
  for(const method of methods){if(!(method in item))continue;const op=item[method];if(!obj(op)){issues.push(method+' '+path+': операция должна быть объектом');continue;}
   if(!obj(op.responses)||!Object.keys(op.responses).length)issues.push(method+' '+path+': отсутствуют responses');
   const parameters=new Map<string,unknown>();
   for(const p of [...(Array.isArray(item.parameters)?item.parameters:[]),...(Array.isArray(op.parameters)?op.parameters:[])]){const v=resolve(p);parameters.set(obj(v)&&typeof v.name==='string'?String(v.in)+':'+v.name:JSON.stringify(p),v);}
   operations.push({method:method.toUpperCase(),path,tags:Array.isArray(op.tags)?op.tags.filter((t):t is string=>typeof t==='string'):[],summary:typeof op.summary==='string'?op.summary:'',details:{...op,parameters:[...parameters.values()],requestBody:resolve(op.requestBody),responses:obj(op.responses)?Object.fromEntries(Object.entries(op.responses).map(([k,v])=>[k,resolve(v)])):op.responses}});
  }
 }
 const components=obj(root.components)?root.components:{};
 if(components.schemas!==undefined&&!obj(components.schemas))issues.push('components.schemas должен быть объектом');
 return {title:typeof info.title==='string'?info.title:'Без названия',version:root.openapi,operations,schemas:obj(components.schemas)?components.schemas:{},issues};
}
