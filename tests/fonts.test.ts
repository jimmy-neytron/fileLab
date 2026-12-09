import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {encodeWoff,decodeWoff,fontKind,validateSfnt,validateWoff2} from '../src/core/woff.ts';
const paths=[process.env.FILELAB_TEST_FONT||'/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf','/usr/share/fonts/truetype/adf/AccanthisADFStd-Regular.otf'];
function tables(bytes:Uint8Array){const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);const map=new Map<number,Uint8Array>();for(let i=0;i<v.getUint16(4);i++){const p=12+i*16,tag=v.getUint32(p),off=v.getUint32(p+8),len=v.getUint32(p+12);const data=bytes.slice(off,off+len);if(tag===0x68656164)data.fill(0,8,12);map.set(tag,data);}return map;}
for(const path of paths)test(`WOFF round trip: ${path.split('/').pop()}`,{skip:!existsSync(path)},async()=>{const input=new Uint8Array(await readFile(path));validateSfnt(input);const woff=await encodeWoff(input);assert.equal(fontKind(woff),'woff');assert.ok(woff.length<input.length);const decoded=await decodeWoff(woff);validateSfnt(decoded);assert.equal(fontKind(decoded),fontKind(input));const original=tables(input),result=tables(decoded);assert.equal(result.size,original.size);for(const [tag,data] of original)assert.deepEqual(result.get(tag),data,`table ${tag.toString(16)}`);const bad=woff.slice();new DataView(bad.buffer).setUint32(48,bad.length+1);await assert.rejects(decodeWoff(bad));});
test('reject corrupt font and WOFF2 header',()=>{assert.throws(()=>fontKind(new Uint8Array(10)));const bytes=new Uint8Array(48);new DataView(bytes.buffer).setUint32(0,0x774f4632);assert.throws(()=>validateWoff2(bytes));});
