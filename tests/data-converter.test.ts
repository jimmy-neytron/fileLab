import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseCsv,toCsv,convertData} from '../src/core/data-converter.ts';
test('CSV handles BOM, escaped quotes and multiline cells',()=>assert.deepEqual(parseCsv('\uFEFFname,note\r\nAda,"a""b\nc"'),[{name:'Ada',note:'a"b\nc'}]));
test('CSV supports semicolon and tab',()=>{assert.deepEqual(parseCsv('a;b\n1;2',';'),[{a:'1',b:'2'}]);assert.deepEqual(parseCsv('a\tb\n1\t2','\t'),[{a:'1',b:'2'}]);});
test('CSV rejects duplicate headers and uneven rows',()=>{assert.throws(()=>parseCsv('a,a\n1,2'));assert.throws(()=>parseCsv('a,b\n1'));});
test('CSV rejects invalid quotes',()=>{assert.throws(()=>parseCsv('a\n"x'));assert.throws(()=>parseCsv('a\n"x"y'));});
test('CSV preserves strings on roundtrip',()=>{const rows=[{a:'001',b:'a,b\n"c"'}];assert.deepEqual(parseCsv(toCsv(rows)),rows);});
test('CSV unions columns',()=>assert.equal(toCsv([{a:1},{b:2}]),'a,b\r\n1,\r\n,2'));
test('JSON YAML roundtrip',()=>assert.deepEqual(JSON.parse(convertData(convertData('{"a":[1,true]}','json','yaml'),'yaml','json')),{a:[1,true]}));
test('CSV JSON conversion',()=>assert.deepEqual(JSON.parse(convertData('a,b\n1,2','csv','json')),[{a:'1',b:'2'}]));
test('rejects XML DTD before parsing',()=>assert.throws(()=>convertData('<!DOCTYPE a><a/>','xml','json'),/DTD/));

test('converter rejects oversized and deeply nested input',()=>{assert.throws(()=>convertData(' '.repeat(2000001),'json','yaml'),/лимит/);assert.throws(()=>convertData('['.repeat(102)+'0'+']'.repeat(102),'json','yaml'),/сложные/);});
test('converter rejects cyclic YAML and excessive node counts',()=>{assert.throws(()=>convertData('a: &a [*a]','yaml','json'),/Циклическая|alias/i);assert.throws(()=>convertData(JSON.stringify(Array(100001).fill(0)),'json','yaml'),/сложные/);});
