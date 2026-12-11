import {processImage,ImageCompatibilityError} from './image';
import {errorText} from './utils';
self.onmessage=async ({data})=>{try{const result=await processImage(data.file,data.options,(progress,message)=>self.postMessage({type:'progress',progress,message}));self.postMessage({type:'result',result});}catch(e){self.postMessage({type:'error',message:errorText(e),compatible:e instanceof ImageCompatibilityError||(e instanceof DOMException&&['NotSupportedError','InvalidStateError','EncodingError'].includes(e.name))});}};
