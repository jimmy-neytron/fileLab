import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateDraft2020 as validate} from '../src/core/ajv-schema.ts';
const check=(data:unknown,schema:unknown)=>validate(JSON.stringify(data),JSON.stringify(schema));
test('unevaluatedProperties across allOf',()=>{const s={allOf:[{properties:{a:{type:'number'}}}],unevaluatedProperties:false};assert.deepEqual(check({a:1},s),[]);assert.ok(check({a:1,b:2},s).length);});
test('unevaluatedItems across allOf',()=>{const s={allOf:[{prefixItems:[{type:'number'}]}],unevaluatedItems:false};assert.deepEqual(check([1],s),[]);assert.ok(check([1,2],s).length);});
test('id and anchor resolve embedded resource',()=>{const s={$id:'https://example.test/root',$defs:{a:{$id:'child',$anchor:'value',type:'number'}},$ref:'child#value'};assert.deepEqual(check(1,s),[]);assert.ok(check('x',s).length);});
test('dynamic recursive reference',()=>{const s={$dynamicAnchor:'node',type:'object',properties:{value:{type:'number'},child:{$dynamicRef:'#node'}}};assert.deepEqual(check({value:1,child:{value:2}},s),[]);assert.ok(check({child:{value:'x'}},s).length);});
test('unregistered remote references fail synchronously',()=>assert.throws(()=>check(1,{$ref:'https://example.test/missing'})));

test('rejects oversized data and schema before compilation',()=>{
 assert.throws(()=>validate(' '.repeat(500001),'true'),/лимит/);
 assert.throws(()=>validate('1',' '.repeat(100001)),/лимит/);
});
test('rejects excessive nesting and nonfinite numbers',()=>{
 assert.throws(()=>validate('['.repeat(102)+'0'+']'.repeat(102),'true'),/лимит/);
 assert.throws(()=>validate('1e999','true'),/диапазон/);
});
test('rejects invalid schema shapes and unknown keywords',()=>{
 for(const schema of [null,[],42,{unknownRule:true},{pattern:'['}])assert.throws(()=>check(1,schema));
});
test('inherited properties do not satisfy required',()=>{
 for(const key of ['constructor','toString','__proto__'])assert.ok(check({},{required:[key]}).length);
 assert.deepEqual(check(JSON.parse('{"__proto__":1}'),{required:['__proto__']}),[]);
});
test('missing local references and unregistered dialects fail closed',()=>{
 assert.throws(()=>check(1,{$ref:'#/$defs/missing'}));
 assert.throws(()=>check(1,{$schema:'https://example.test/dialect'}));
});

test('Ajv rejects data exceeding node budget even within byte limit',()=>{
 const input='['+'0,'.repeat(100000)+'0]';
 assert.throws(()=>validate(input,'true'),/лимит сложности/);
});
test('Ajv accepts bounded recursive data and rejects invalid nested values',()=>{
 const schema={$defs:{node:{type:'object',properties:{value:{type:'integer'},next:{$ref:'#/$defs/node'}},required:['value']}},$ref:'#/$defs/node'};
 let data:unknown={value:1};
 for(let i=0;i<40;i++)data={value:i,next:data};
 assert.deepEqual(check(data,schema),[]);
 assert.ok(check({value:1,next:{value:'invalid'}},schema).length);
});
