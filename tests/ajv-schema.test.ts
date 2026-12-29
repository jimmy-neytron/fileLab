import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateDraft2020 as validate} from '../src/core/ajv-schema.ts';
const check=(data:unknown,schema:unknown)=>validate(JSON.stringify(data),JSON.stringify(schema));
test('unevaluatedProperties across allOf',()=>{const s={allOf:[{properties:{a:{type:'number'}}}],unevaluatedProperties:false};assert.deepEqual(check({a:1},s),[]);assert.ok(check({a:1,b:2},s).length);});
test('unevaluatedItems across allOf',()=>{const s={allOf:[{prefixItems:[{type:'number'}]}],unevaluatedItems:false};assert.deepEqual(check([1],s),[]);assert.ok(check([1,2],s).length);});
test('id and anchor resolve embedded resource',()=>{const s={$id:'https://example.test/root',$defs:{a:{$id:'child',$anchor:'value',type:'number'}},$ref:'child#value'};assert.deepEqual(check(1,s),[]);assert.ok(check('x',s).length);});
test('dynamic recursive reference',()=>{const s={$dynamicAnchor:'node',type:'object',properties:{value:{type:'number'},child:{$dynamicRef:'#node'}}};assert.deepEqual(check({value:1,child:{value:2}},s),[]);assert.ok(check({child:{value:'x'}},s).length);});
test('unregistered remote references fail synchronously',()=>assert.throws(()=>check(1,{$ref:'https://example.test/missing'})));
