import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspectOpenApi} from '../src/core/openapi.ts';
const base={openapi:'3.0.3',info:{title:'Test',version:'1'},paths:{}};
test('reads JSON',()=>assert.equal(inspectOpenApi(JSON.stringify(base)).title,'Test'));
test('reads YAML 3.1',()=>assert.equal(inspectOpenApi('openapi: 3.1.0\ninfo: {title: Test, version: "1"}\npaths: {}').version,'3.1.0'));
test('rejects unsupported versions',()=>assert.throws(()=>inspectOpenApi('swagger: "2.0"')));
test('reports missing required structure',()=>assert.equal(inspectOpenApi('openapi: 3.0.0').issues.length,2));
test('reads operation tags and responses',()=>{const d=inspectOpenApi(JSON.stringify({...base,paths:{'/users':{get:{tags:['Users'],responses:{200:{description:'OK'}}}}}}));assert.equal(d.operations[0].method,'GET');assert.deepEqual(d.operations[0].tags,['Users']);assert.equal(d.issues.length,0);});
test('resolves local response references',()=>{const d=inspectOpenApi(JSON.stringify({...base,paths:{'/x':{get:{responses:{200:{$ref:'#/components/responses/Ok'}}}}},components:{responses:{Ok:{description:'OK'}},schemas:{User:{type:'object'}}}}));assert.deepEqual(d.operations[0].details.responses,{'200':{description:'OK'}});assert.ok(d.schemas.User);});
test('external references stay unresolved',()=>{const d=inspectOpenApi(JSON.stringify({...base,paths:{'/x':{get:{responses:{200:{$ref:'https://example.test/schema'}}}}}}));assert.deepEqual(d.operations[0].details.responses,{'200':{$ref:'https://example.test/schema'}});});
test('reports missing responses',()=>assert.equal(inspectOpenApi(JSON.stringify({...base,paths:{'/x':{get:{}}}})).issues.length,1));

test('rejects cyclic YAML aliases',()=>assert.throws(()=>inspectOpenApi('openapi: 3.1.0\ninfo: {title: Test, version: v1}\ncomponents:\n  schemas: &loop\n    self: *loop'),/Циклическая|alias/i));
