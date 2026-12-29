import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateSchema,validateJson} from '../src/core/json-schema.ts';
test('generated schema accepts sample',()=>{const input='{"a":[1,null,{"x":true}]}';assert.deepEqual(validateJson(input,generateSchema(input)),[]);});
test('required nested property path',()=>assert.equal(validateJson('{"a":{}}','{"properties":{"a":{"required":["b"]}}}')[0].path,'/a/b'));
test('array index path',()=>assert.equal(validateJson('[1,"x"]','{"items":{"type":"number"}}')[0].path,'/1'));
test('additional properties and escaped paths',()=>assert.equal(validateJson('{"a/b~":1}','{"additionalProperties":false}')[0].path,'/a~1b~0'));
test('enum compares objects structurally',()=>assert.deepEqual(validateJson('{"b":2,"a":1}','{"enum":[{"a":1,"b":2}]}'),[]));
test('length counts Unicode code points',()=>assert.deepEqual(validateJson('"😀"','{"maxLength":1}'),[]));
test('rejects external references even on unused branches',()=>assert.throws(()=>validateJson('1','{"anyOf":[{},{"$ref":"x"}]}'),/только локальные/));
test('rejects invalid schema',()=>assert.throws(()=>validateJson('1','{"minItems":-1}')));
test('checks numeric bounds',()=>assert.equal(validateJson('2','{"minimum":3}').length,1));
test('accepts nullable union',()=>assert.deepEqual(validateJson('null','{"type":["string","null"]}'),[]));

test('prefixItems validates tuple and items validates remainder',()=>{const schema='{"prefixItems":[{"type":"string"},{"type":"number"}],"items":false}';assert.deepEqual(validateJson('["a",1]',schema),[]);assert.equal(validateJson('["a",1,2]',schema)[0].path,'/2');assert.equal(validateJson('[1]',schema)[0].path,'/0');});

test('dependentRequired uses own properties',()=>{const s='{"dependentRequired":{"a":["b"]}}';assert.equal(validateJson('{"a":null}',s)[0].path,'/b');assert.deepEqual(validateJson('{}',s),[]);assert.deepEqual(validateJson('{"a":1,"b":2}',s),[]);});
test('dependentSchemas applies to entire object',()=>assert.equal(validateJson('{"a":1}','{"dependentSchemas":{"a":{"required":["b"]}}}')[0].path,'/b'));

test('contains counts matching items',()=>{const s='{"contains":{"type":"number"},"minContains":2,"maxContains":3}';assert.equal(validateJson('[1,"a"]',s).length,1);assert.deepEqual(validateJson('[1,2,"a"]',s),[]);assert.equal(validateJson('[1,2,3,4]',s).length,1);assert.deepEqual(validateJson('[]','{"contains":true,"minContains":0}'),[]);});

test('uniqueItems compares objects independent of key order',()=>{assert.equal(validateJson('[{"a":1,"b":2},{"b":2,"a":1}]','{"uniqueItems":true}').length,1);assert.deepEqual(validateJson('[1,"1",null]','{"uniqueItems":true}'),[]);assert.throws(()=>validateJson('[]','{"uniqueItems":1}'));});

test('schema generation rejects oversized input',()=>assert.throws(()=>generateSchema(' '.repeat(500001)),/лимит/));

test('schema annotations do not impose assertions',()=>{assert.deepEqual(validateJson('42','{"default":0,"examples":[1],"readOnly":true,"deprecated":true,"$comment":"metadata"}'),[]);assert.throws(()=>validateJson('42','{"readOnly":"yes"}'));});

test('patternProperties combines matching schemas and excludes additional properties',()=>{const s='{"properties":{"abc":{"type":"number"}},"patternProperties":{"^a":{"minimum":2},"c$":{"maximum":4}},"additionalProperties":false}';assert.deepEqual(validateJson('{"abc":3}',s,true),[]);assert.equal(validateJson('{"abc":1}',s,true)[0].path,'/abc');assert.equal(validateJson('{"other":3}',s,true)[0].path,'/other');assert.throws(()=>validateJson('{"abc":3}',s),/Web Worker/);});

test('multipleOf handles decimal fractions and rejects invalid divisors',()=>{assert.deepEqual(validateJson('0.3','{"multipleOf":0.1}'),[]);assert.deepEqual(validateJson('-3e-7','{"multipleOf":1e-7}'),[]);assert.equal(validateJson('0.31','{"multipleOf":0.1}').length,1);assert.throws(()=>validateJson('1','{"multipleOf":0}'));});

test('rejects nonfinite numbers and excessive nesting even under true schema',()=>{assert.throws(()=>validateJson('1e999','true'),/диапазона/);assert.throws(()=>generateSchema('1e999'),/диапазона/);assert.throws(()=>validateJson('['.repeat(102)+'0'+']'.repeat(102),'true'),/сложности/);});
