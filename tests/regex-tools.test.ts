import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluateRegex} from '../src/core/regex-tools.ts';
const run=(pattern:string,text:string,flags='g',replacement='')=>evaluateRegex({pattern,text,flags,replacement});
test('global matches and offsets',()=>assert.deepEqual(run('a','aba').matches.map(m=>m.start),[0,2]));
test('non-global matches once',()=>assert.equal(run('a','aaa','').matches.length,1));
test('captures and named groups',()=>assert.deepEqual(run('(?<letter>a)(b)?','a').matches[0].groups,['a',null]));
test('named replacement',()=>assert.equal(run('(?<x>a)','a','g','$<x>!').replaced,'a!'));
test('zero length unicode matches',()=>assert.deepEqual(run('(?:)','😀','gu').matches.map(m=>m.start),[0,2]));
test('invalid pattern and flags',()=>{assert.throws(()=>run('[','a'));assert.throws(()=>run('a','a','gg'));});
test('caps displayed matches',()=>{const r=run('a','a'.repeat(1001));assert.equal(r.matches.length,1000);assert.equal(r.truncated,true);});
test('limits input size',()=>assert.throws(()=>run('a','a'.repeat(200001))));

test('bounds numbered and named replacement expansion',()=>{assert.throws(()=>run('(a+)','a'.repeat(10000),'g','$1'.repeat(100)));assert.throws(()=>run('(?<x>a+)','a'.repeat(10000),'g','$<x>'.repeat(100)));});
