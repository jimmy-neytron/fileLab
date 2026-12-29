import {nextCron} from './cron';
self.addEventListener('message',(event:MessageEvent<{expression:string;zone:string;after:string}>)=>{try{const {expression,zone,after}=event.data;self.postMessage({dates:nextCron(expression,zone,new Date(after))});}catch(e){self.postMessage({error:e instanceof Error?e.message:String(e)});}});
