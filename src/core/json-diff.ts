import {parseBoundedJson} from './json-schema.ts';
export type JsonValue = null | boolean | number | string | JsonValue[] | {[key:string]:JsonValue};
export type JsonChange = {kind:'added';path:string;after:JsonValue}|{kind:'removed';path:string;before:JsonValue}|{kind:'changed';path:string;before:JsonValue;after:JsonValue};
function parseInput(input:string,label:string):JsonValue {
 if(input.length>500000)throw Error(label+': превышен лимит размера JSON');
 try{return parseBoundedJson(input) as JsonValue;}catch(e){throw new Error(label+': '+(e instanceof Error?e.message:String(e)));}
}
function pointer(path:string,key:string){return path+'/'+key.replace(/~/g,'~0').replace(/\//g,'~1');}
function object(value:JsonValue):value is {[key:string]:JsonValue}{return value!==null&&typeof value==='object'&&!Array.isArray(value);}
export function compareJson(first:string,second:string):JsonChange[]{
 const changes:JsonChange[]=[];
 const pending:{before:JsonValue;after:JsonValue;path:string}[]=[{before:parseInput(first,'Первый JSON'),after:parseInput(second,'Второй JSON'),path:''}];
 while(pending.length){
  if(changes.length>1000)throw Error('Превышен лимит различий JSON (1000)');
  const {before,after,path}=pending.pop()!;
  if(before===after)continue;
  if(Array.isArray(before)&&Array.isArray(after)){
   for(let index=0;index<Math.max(before.length,after.length);index++){
    const child=pointer(path,String(index));
    if(index>=before.length)changes.push({kind:'added',path:child,after:after[index]});
    else if(index>=after.length)changes.push({kind:'removed',path:child,before:before[index]});
    else pending.push({before:before[index],after:after[index],path:child});
   }
  }else if(object(before)&&object(after)){
   for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
    const child=pointer(path,key);
    if(!Object.prototype.hasOwnProperty.call(before,key))changes.push({kind:'added',path:child,after:after[key]});
    else if(!Object.prototype.hasOwnProperty.call(after,key))changes.push({kind:'removed',path:child,before:before[key]});
    else pending.push({before:before[key],after:after[key],path:child});
   }
  }else changes.push({kind:'changed',path,before,after});
 }
 if(changes.length>1000)throw Error('Превышен лимит различий JSON (1000)');
 return changes.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
