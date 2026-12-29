import {evaluateRegex,type RegexRequest} from './regex-tools';
self.addEventListener('message',(event:MessageEvent<RegexRequest>)=>{
 try{self.postMessage({ok:true,result:evaluateRegex(event.data)});}
 catch(error){self.postMessage({ok:false,error:error instanceof Error?error.message:String(error)});}
});
