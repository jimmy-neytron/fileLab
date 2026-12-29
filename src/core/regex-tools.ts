export interface RegexRequest {pattern:string;flags:string;text:string;replacement:string}
export interface RegexMatch {start:number;end:number;value:string;groups:(string|null)[];named:Record<string,string|null>}
export interface RegexResult {matches:RegexMatch[];replaced:string;truncated:boolean}
export function evaluateRegex(request:RegexRequest):RegexResult{
 const {pattern,flags,text,replacement}=request;
 if(text.length>200000||pattern.length>5000||replacement.length>10000)throw Error('Превышен допустимый размер данных');
 const regex=new RegExp(pattern,flags);
 const matches:RegexMatch[]=[];
 let truncated=false, captureSize=0;
 const iterator=regex.global?text.matchAll(regex):[regex.exec(text)];
 for(const match of iterator){
  if(!match)continue;
  if(matches.length>=1000){truncated=true;break;}
  captureSize+=match.reduce((sum,value)=>sum+(value?.length??0),0)+Object.values(match.groups??{}).reduce((sum,value)=>sum+(value?.length??0),0);if(captureSize>2000000){truncated=true;break;}
  matches.push({start:match.index,end:match.index+match[0].length,value:match[0],groups:match.slice(1).map(x=>x??null),named:Object.fromEntries(Object.entries(match.groups??{}).map(([k,v])=>[k,v??null]))});
 }
 regex.lastIndex=0;
 // Bound worst-case replacement expansion before allocating the output.
 if((text.length+1)*(replacement.length+text.length*Math.ceil(replacement.length/2))>50000000&&/\$[&`'0-9<]/u.test(replacement))throw Error('Слишком большой потенциальный результат замены');
 if((text.length+1)*replacement.length>50000000)throw Error('Слишком большой потенциальный результат замены');
 return {matches,replaced:text.replace(regex,replacement),truncated};
}
