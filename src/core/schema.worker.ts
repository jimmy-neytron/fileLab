import {validateDraft2020} from './ajv-schema';
self.onmessage=(event:MessageEvent<{input:string;schema:string}>)=>{
 try{const errors=validateDraft2020(event.data.input,event.data.schema);self.postMessage({ok:true,result:JSON.stringify({valid:!errors.length,errors},null,2)});}
 catch(e){self.postMessage({ok:false,error:e instanceof Error?e.message:String(e)});}
};
