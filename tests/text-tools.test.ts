import { test } from 'node:test';
import assert from 'node:assert/strict';
import { transformText, textStats } from '../src/core/text-tools.ts';

test('deduplicates lines preserving order',()=>assert.equal(transformText('b\r\na\r\nb','unique'),'b\na'));
test('sorts numeric lines naturally',()=>assert.equal(transformText('10\n2\n1','sort'),'1\n2\n10'));
test('trims each line',()=>assert.equal(transformText(' a \n b ','trim'),'a\nb'));
test('removes whitespace-only lines',()=>assert.equal(transformText('a\n  \n\nb','empty'),'a\nb'));
test('converts Cyrillic case',()=>{
 assert.equal(transformText('Привет','upper'),'ПРИВЕТ');
 assert.equal(transformText('ПРИВЕТ','lower'),'привет');
});
test('extracts unique URLs',()=>assert.equal(transformText('https://example.com https://example.com','links'),'https://example.com'));
test('extracts unique emails',()=>assert.equal(transformText('a@example.com b@example.com a@example.com','emails'),'a@example.com\nb@example.com'));
test('replaces literal text, not regular expressions',()=>{
 assert.equal(transformText('a.b a.b','replace','.','!'),'a!b a!b');
 assert.equal(transformText('abc','replace','','x'),'abc');
});
test('counts Unicode code points and UTF-8 bytes',()=>assert.deepEqual(textStats('я 😀'),{characters:3,words:2,lines:1,bytes:7}));
test('handles empty input',()=>assert.deepEqual(textStats(''),{characters:0,words:0,lines:0,bytes:0}));
