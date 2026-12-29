type Shape={kind:'primitive';name:string}|{kind:'array';item:Shape}|{kind:'object';fields:Map<string,{shape:Shape;optional:boolean}>}|{kind:'union';items:Shape[]};
const primitive=(name:string):Shape=>({kind:'primitive',name});
function merge(a:Shape,b:Shape):Shape{
 if(a.kind==='primitive'&&a.name==='unknown')return b;
 if(b.kind==='primitive'&&b.name==='unknown')return a;
 if(a.kind==='object'&&b.kind==='object'){
  const fields=new Map<string,{shape:Shape;optional:boolean}>();
  for(const key of new Set([...a.fields.keys(),...b.fields.keys()])){
   const left=a.fields.get(key),right=b.fields.get(key);
   fields.set(key,left&&right?{shape:merge(left.shape,right.shape),optional:left.optional||right.optional}:{shape:(left??right)!.shape,optional:true});
  }
  return {kind:'object',fields};
 }
 if(a.kind==='array'&&b.kind==='array')return {kind:'array',item:merge(a.item,b.item)};
 if(a.kind==='primitive'&&b.kind==='primitive'&&a.name===b.name)return a;
 const items=a.kind==='union'?[...a.items]:[a];
 for(const item of b.kind==='union'?b.items:[b]){
  const index=items.findIndex(x=>x.kind===item.kind&&(x.kind!=='primitive'||item.kind==='primitive'&&x.name===item.name));
  if(index<0)items.push(item);else items[index]=merge(items[index],item);
 }
 return {kind:'union',items};
}
function infer(value:unknown,depth=0):Shape{
 if(depth>100)throw new Error('Слишком глубокая структура JSON');
 if(value===null)return primitive('null');
 if(Array.isArray(value))return {kind:'array',item:value.map(v=>infer(v,depth+1)).reduce(merge,primitive('unknown'))};
 if(typeof value==='object')return {kind:'object',fields:new Map(Object.entries(value).map(([key,v])=>[key,{shape:infer(v,depth+1),optional:false}]))};
 return primitive(typeof value);
}
function render(shape:Shape,depth=0):string{
 const indent='  '.repeat(depth);
 switch(shape.kind){
 case 'primitive':return shape.name;
 case 'array':return 'Array<'+render(shape.item,depth)+'>';
 case 'union':return shape.items.map(item=>render(item,depth)).join(' | ');
 case 'object':return shape.fields.size?'{\n'+Array.from(shape.fields,([key,field])=>indent+'  '+JSON.stringify(key)+(field.optional?'?':'')+': '+render(field.shape,depth+1)+';').join('\n')+'\n'+indent+'}':'Record<string, never>';
 }
}
export function generateTypes(input:string,name='Root',style:'interface'|'type'='interface'):string{
 if(['Array','Record'].includes(name)||!/^[A-Z][A-Za-z0-9_$]*$/.test(name))throw new Error('Имя типа должно начинаться с заглавной латинской буквы и содержать только допустимые символы');
 const shape=infer(JSON.parse(input));
 if(style==='interface'&&shape.kind==='object'&&shape.fields.size)return 'export interface '+name+' '+render(shape)+'\n';
 return 'export type '+name+' = '+render(shape)+';\n';
}
