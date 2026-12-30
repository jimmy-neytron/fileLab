import {test} from 'node:test';
import assert from 'node:assert/strict';
import {identifyFile,acceptsFile,imageSource} from '../src/core/file-formats.ts';
import {normalizeOptions,snapshotOptions} from '../src/core/processing-options.ts';
import {defaults} from '../src/core/catalog.ts';
test('JPEG aliases and MIME types including missing or generic MIME',()=>{
 for(const name of ['фото.JPG','photo.jpeg','photo.JFIF','photo.jpe'])for(const type of ['','application/octet-stream','image/jpeg','image/jpg','video/mp4']){assert.equal(identifyFile({name,type}),'images');assert.equal(imageSource(new Blob(['x'],{type}),name).type,'image/jpeg');}
});
test('all eight tools recognize extensions and applicable MIME fallback',()=>{
 for(const [name,tool] of [['x.PNG','images'],['x.MOV','video'],['x.woff2','fonts'],['x.OPUS','audio'],['x.pdf','pdf'],['x.svg','svg'],['x.yml','data'],['x.txt','archives']] as const)assert.equal(identifyFile({name,type:''}),tool);
 assert.equal(identifyFile({name:'untitled',type:'image/jpeg'}),'images');assert.equal(identifyFile({name:'untitled',type:'application/pdf'}),'pdf');
 assert.ok(acceptsFile('audio',{name:'x.mov',type:''}));assert.ok(acceptsFile('video',{name:'x.gif',type:''}));assert.ok(!acceptsFile('images',{name:'x.svg',type:'image/svg+xml'}));assert.ok(!acceptsFile('video',{name:'x.jpeg',type:'image/jpeg'}));assert.ok(acceptsFile('archives',{name:'any.txt',type:''}));
});
test('legacy JPEG presets and browser format capability fallback',()=>{
 assert.equal(normalizeOptions('images',{format:'JPG'},['webp','jpeg','png']).format,'jpeg');assert.equal(normalizeOptions('images',{},['jpeg','png']).format,'jpeg');assert.equal(normalizeOptions('images',{format:'webp'},['jpeg','png']).format,'jpeg');assert.equal(normalizeOptions('video',{format:'invalid'}).format,'mp4');
});
test('invalid numeric settings reset safely, primitive snapshot clones proxies',()=>{
 const o=normalizeOptions('images',{quality:NaN,maxSide:-1,targetKB:Infinity,background:'invalid'});assert.equal(o.quality,82);assert.equal(o.maxSide,0);assert.equal(o.targetKB,0);assert.equal(o.background,'#ffffff');
 const proxy=new Proxy({...defaults('images'),unwanted:new Proxy({},{})},{});const copy=structuredClone(snapshotOptions(proxy));assert.deepEqual(copy,defaults('images'));
});

test('DocLab modes survive normalization and worker snapshot',()=>{
 for(const pdfMode of ['images-to-pdf','pdf-to-images','extract-text','ocr','compare','redact','optimize','scan']){
 const options=normalizeOptions('pdf',{pdfMode,pdfDpi:300,pdfImageFormat:'jpeg',pdfOcrLanguage:'rus',pdfRedaction:'10,20,30,40',pdfScanMode:'binary',pdfMarkColor:'#123456'});
 assert.equal(options.pdfMode,pdfMode);assert.deepEqual(snapshotOptions(options),options);assert.equal(options.pdfMarkColor,'#123456');
 }
 assert.equal(normalizeOptions('pdf',{pdfDpi:999}).pdfDpi,300);
 assert.equal(normalizeOptions('pdf',{pdfDpi:NaN}).pdfDpi,144);
});
