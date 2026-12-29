import {validateJson} from './json-schema';
self.onmessage=(event:MessageEvent<{input:string;schema:string}>)=>{
 try{const errors=validateJson(event.data.input,event.data.schema,true);self.postMessage({ok:true,result:JSON.stringify({valid:!errors.length,errors},null,2)});}
 catch(e){self.postMessage({ok:false,error:e instanceof Error?e.message:String(e)});}
};
