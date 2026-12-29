import {convertFont} from './fonts';
import {errorText} from './utils';
import type {Options} from './types';

self.onmessage=async({data}:{data:{files:File[];options:Options}})=>{
  try{
    const file=data.files[0];
    if(!file)throw new Error('Добавьте файлы для обработки.');
    const result=await convertFont(file,data.options.format,(progress,message)=>self.postMessage({type:'progress',progress,message}));
    self.postMessage({type:'result',result});
  }catch(error){
    self.postMessage({type:'error',message:errorText(error)});
  }
};
