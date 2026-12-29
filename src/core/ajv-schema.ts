import Ajv2020 from 'ajv/dist/2020.js';
import {parseBoundedJson} from './json-schema.ts';
export function validateDraft2020(input:string,schema:string){
 if(input.length>500000||schema.length>100000)throw Error('Превышен лимит размера JSON или схемы');
 const data=parseBoundedJson(input),definition=parseBoundedJson(schema);
 if(typeof definition!=='boolean'&&(definition===null||typeof definition!=='object'||Array.isArray(definition)))throw Error('Некорректная схема');
 // Synchronous compilation only: no loadSchema, compileAsync or remote retrieval.
 const ajv=new Ajv2020({strictSchema:true,strictTypes:false,strictTuples:false,strictRequired:false,allErrors:false,validateFormats:false,ownProperties:true,addUsedSchema:false,code:{optimize:0}});
 ajv.addKeyword({keyword:'$anchor',schemaType:'string'});
 const validate=ajv.compile(definition as object|boolean);
 if(validate(data))return [];
 return (validate.errors??[]).map(e=>({path:e.instancePath+(e.keyword==='required'?'/'+String(e.params.missingProperty).replace(/~/g,'~0').replace(/\//g,'~1'):''),message:e.message??e.keyword}));
}
