import test from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument,degrees} from 'pdf-lib';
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

test('PDF rotation applies only to selected pages and preserves existing rotation',async()=>{
 const doc=await PDFDocument.load(await (await fixture()).arrayBuffer());
 doc.getPage(0).setRotation(degrees(270));
 const file=new File([new Uint8Array(await doc.save())],'rotated.pdf');
 const result=await processPdf([file],{...options,pdfMode:'rotate',pdfPages:'1,3',pdfRotation:90});
 const output=await PDFDocument.load(await result.blob.arrayBuffer());
 assert.deepEqual(output.getPages().map(p=>p.getRotation().angle),[0,0,90]);
 await assert.rejects(processPdf([file],{...options,pdfMode:'rotate',pdfRotation:45}),/угол/);
});
test('PDF deletion retains order and rejects deleting every page',async()=>{
 const file=await fixture();
 const result=await processPdf([file],{...options,pdfMode:'delete',pdfPages:'2'});
 const doc=await PDFDocument.load(await result.blob.arrayBuffer());
 assert.deepEqual(doc.getPages().map(p=>p.getWidth()),[100,300]);
 await assert.rejects(processPdf([file],{...options,pdfMode:'delete',pdfPages:'1-3'}),/все страницы/);
});

test('PDF numbering and watermark add content to selected pages',async()=>{
 const file=await fixture();
 for(const pdfMode of ['number','watermark']){
  const result=await processPdf([file],{...options,pdfMode,pdfPages:'2',pdfMarkText:'TEST',pdfMarkSize:12,pdfNumberStart:7});
  const doc=await PDFDocument.load(await result.blob.arrayBuffer());
  assert.equal(doc.getPageCount(),3);
  assert.equal(doc.getPage(0).node.Contents(),undefined);
  assert.ok(doc.getPage(1).node.Contents());
  assert.equal(doc.getPage(2).node.Contents(),undefined);
 }
});
test('PDF watermark rejects unsupported text and excessive size',async()=>{
 const file=await fixture();
 await assert.rejects(processPdf([file],{...options,pdfMode:'watermark',pdfMarkText:'Тест'}),/латинские/);
 await assert.rejects(processPdf([file],{...options,pdfMode:'watermark',pdfMarkText:'TEST',pdfMarkSize:101}),/настройки/);
});
