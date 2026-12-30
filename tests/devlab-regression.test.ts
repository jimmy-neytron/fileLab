import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runDevTool} from '../src/core/dev-tools.ts';
import {validateJson} from '../src/core/json-schema.ts';
import {parseCsv,toCsv} from '../src/core/data-converter.ts';
test('base64 Unicode roundtrip',async()=>assert.equal(await runDevTool('decode',await runDevTool('encode','Привет 🌍')),'Привет 🌍'));
test('SHA256 known vector',async()=>assert.equal(await runDevTool('hash','abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'));
test('JWT is not signature verified',async()=>assert.equal(JSON.parse(await runDevTool('jwt','eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.')).signatureVerified,false));
test('CSV empty single column roundtrip',()=>assert.deepEqual(parseCsv(toCsv([{a:''}])),[{a:''}]));
test('allOf',()=>assert.equal(validateJson('2','{"allOf":[{"minimum":3},{"type":"number"}]}').length,1));
test('oneOf rejects overlapping matches',()=>assert.equal(validateJson('2','{"oneOf":[{"type":"number"},{"type":"integer"}]}').length,1));
test('not',()=>assert.equal(validateJson('null','{"not":{"type":"null"}}').length,1));
test('conditional required',()=>assert.equal(validateJson('{"kind":"a"}','{"if":{"properties":{"kind":{"const":"a"}}},"then":{"required":["value"]}}')[0].path,'/value'));

test('exclusive bounds reject equality',()=>{assert.equal(validateJson('3','{"exclusiveMinimum":3}').length,1);assert.equal(validateJson('3','{"exclusiveMaximum":3}').length,1);assert.equal(validateJson('3','{"exclusiveMinimum":2,"exclusiveMaximum":4}').length,0);});
test('object property limits',()=>{assert.equal(validateJson('{}','{"minProperties":1}').length,1);assert.equal(validateJson('{"a":1}','{"maxProperties":0}').length,1);});

test('invalid schema bounds rejected',()=>{for(const schema of ['{"minProperties":-1}','{"maxProperties":1.5}','{"exclusiveMinimum":"3"}'])assert.throws(()=>validateJson('{}',schema));});
test('propertyNames validates keys',()=>assert.equal(validateJson('{"abc":1}','{"propertyNames":{"minLength":4}}')[0].path,'/abc'));

test('local refs resolve escaped names',()=>assert.equal(validateJson('1','{"$defs":{"a/b":{"type":"string"}},"$ref":"#/$defs/a~1b"}').length,1));
test('external and cyclic refs rejected',()=>{assert.throws(()=>validateJson('1','{"$ref":"https://example.test/schema"}'));assert.throws(()=>validateJson('1','{"$ref":"#"}'));});
test('pattern requires worker opt-in',()=>{assert.throws(()=>validateJson('"abc"','{"pattern":"^a"}'));assert.equal(validateJson('"abc"','{"pattern":"^a"}',true).length,0);assert.equal(validateJson('"abc"','{"pattern":"^z"}',true).length,1);});

import {compareJson} from '../src/core/json-diff.ts';
test('DevLab rejects oversized text before processing',async()=>{for(const op of ['pretty','minify','yaml','json','encode','decode','jwt','hash'] as const)await assert.rejects(runDevTool(op,'x'.repeat(500001)),/лимит/);});
test('DevLab rejects deeply nested JSON',async()=>{await assert.rejects(runDevTool('pretty','['.repeat(102)+'0'+']'.repeat(102)),/лимит/);});
test('JSON Diff bounds input and changes',()=>{assert.throws(()=>compareJson(' '.repeat(500001),'[]'),/лимит/);assert.throws(()=>compareJson('[]',JSON.stringify(Array(1001).fill(1))),/лимит/);assert.equal(compareJson('[]',JSON.stringify(Array(1000).fill(1))).length,1000);});

test('YAML JSON conversion preserves ordinary aliases',async()=>{
 assert.deepEqual(JSON.parse(await runDevTool('json','a: &s [1, 2]\nb: *s')),{a:[1,2],b:[1,2]});
});
test('YAML JSON expansion is bounded before full serialization',async()=>{
 const input='a: &s '+ 'x'.repeat(120000)+'\nb: ['+Array(45).fill('*s').join(', ')+']';
 await assert.rejects(runDevTool('json',input),/лимит размера результата/);
});
test('YAML JSON rejects deep and cyclic input',async()=>{
 await assert.rejects(runDevTool('json','['.repeat(102)+'0'+']'.repeat(102)),/лимит/);
 await assert.rejects(runDevTool('json','a: &a [*a]'),/Циклическая YAML ссылка/);
});
