export type JsonValue = null | boolean | number | string | JsonValue[] | {[key:string]:JsonValue};
export type JsonChange = {kind:'added';path:string;after:JsonValue}|{kind:'removed';path:string;before:JsonValue}|{kind:'changed';path:string;before:JsonValue;after:JsonValue};
function parseInput(input:string,label:string):JsonValue {
 try{return JSON.parse(input) as JsonValue;}catch{throw new Error(label+': некорректный JSON');}
}
function pointer(path:string,key:string){return path+'/'+key.replace(/~/g,'~0').replace(/\//g,'~1');}
function object(value:JsonValue):value is {[key:string]:JsonValue}{return value!==null&&typeof value==='object'&&!Array.isArray(value);}
export function compareJson(first:string,second:string):JsonChange[]{
 const changes:JsonChange[]=[];
 const pending:{before:JsonValue;after:JsonValue;path:string}[]=[{before:parseInput(first,'Первый JSON'),after:parseInput(second,'Второй JSON'),path:''}];
 while(pending.length){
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
 return changes.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
}
