import test from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {unzipSync} from 'fflate';
import {processPdf,selectPdfPages,PDF_LIMITS} from '../src/core/pdf.ts';

async function fixture(name='sample.pdf'){
 const doc=await PDFDocument.create();
 for(const width of [100,200,300])doc.addPage([width,400]);
 return new File([new Uint8Array(await doc.save())],name,{type:'application/pdf'});
}
const options={pdfMode:'merge',start:0,end:0};
test('PDF selection preserves requested order and rejects invalid ranges',()=>{
 assert.deepEqual(selectPdfPages('3, 1-2',3),[2,0,1]);
 for(const value of ['', '0','4','3-1','1,1','1,,2','1e2'])assert.throws(()=>selectPdfPages(value,3));
});
test('PDF merge, range and arbitrary selection preserve page dimensions',async()=>{
 const file=await fixture();
 for(const [mode,expected] of [['merge',[100,200,300,100,200,300]],['range',[200,300,200,300]],['select',[300,100,300,100]]] as const){
  const result=await processPdf([file,file],{...options,pdfMode:mode,start:2,pdfPages:'3,1'});
  const doc=await PDFDocument.load(await result.blob.arrayBuffer());
  assert.deepEqual(doc.getPages().map(p=>p.getWidth()),expected);
 }
});
test('PDF split produces unique single-page documents',async()=>{
 const file=await fixture();
 const result=await processPdf([file,file],{...options,pdfMode:'split'});
 const entries=unzipSync(new Uint8Array(await result.blob.arrayBuffer()));
 assert.equal(Object.keys(entries).length,6);
 for(const bytes of Object.values(entries))assert.equal((await PDFDocument.load(bytes)).getPageCount(),1);
 assert.equal(result.blob.type,'application/zip');
});
test('PDF rejects oversized input before reading and malformed input',async()=>{
 const oversized={size:PDF_LIMITS.fileBytes+1,arrayBuffer(){throw new Error('must not read');}} as unknown as File;
 await assert.rejects(processPdf([oversized],options),/размер PDF/);
 await assert.rejects(processPdf([new File(['bad'],'bad.pdf')],options),/повреждён/);
});
