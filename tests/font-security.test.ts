import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateWoff2} from '../src/core/woff.ts';
import {convertFont} from '../src/core/fonts.ts';

function header(){
 const bytes=new Uint8Array(64),v=new DataView(bytes.buffer);
 v.setUint32(0,0x774f4632);v.setUint32(4,0x00010000);v.setUint32(8,64);
 v.setUint16(12,1);v.setUint32(16,32);v.setUint32(20,8);
 return bytes;
}
test('WOFF2 rejects truncated header',()=>assert.throws(()=>validateWoff2(header().slice(0,20))));
test('WOFF2 rejects invalid lengths and flavor',()=>{
 for(const [offset,value] of [[4,0x74746366],[8,63],[16,0],[16,64*1024*1024+1],[20,0],[20,17]]){
  const bytes=header();new DataView(bytes.buffer).setUint32(offset,value);assert.throws(()=>validateWoff2(bytes));
 }
});
test('WOFF2 rejects invalid table count and reserved field',()=>{
 for(const [offset,value] of [[12,0],[12,4096],[14,1]]){
  const bytes=header();new DataView(bytes.buffer).setUint16(offset,value);assert.throws(()=>validateWoff2(bytes));
 }
});
test('font size limit rejects before reading bytes',async()=>{
 let read=false;
 const file={size:64*1024*1024+1,arrayBuffer:async()=>{read=true;throw Error('unexpected read');}} as unknown as File;
 await assert.rejects(convertFont(file,'woff2',()=>{}),/размер/);
 assert.equal(read,false);
});
