import test from 'node:test';
import assert from 'node:assert/strict';
import {fitDimensions,outputName,uniqueName,savings,formatBytes} from '../src/core/utils.ts';
test('resize keeps aspect ratio and does not upscale',()=>{assert.deepEqual(fitDimensions(4000,2000,1920),{width:1920,height:960});assert.deepEqual(fitDimensions(300,800,1920),{width:300,height:800});assert.deepEqual(fitDimensions(1,9000,100),{width:1,height:100});});
test('result name has correct extension',()=>{assert.equal(outputName('photo.png','jpeg'),'photo.jpg');assert.equal(outputName('site.banner.jpg','webp'),'site.banner.webp');});
test('ZIP names cannot collide or create paths',()=>{const used=new Set<string>();assert.equal(uniqueName('banner.png',used),'banner.png');assert.equal(uniqueName('BANNER.png',used),'BANNER-2.png');assert.equal(uniqueName('../x.png',used),'.._x.png');});
test('size metrics can represent expansion',()=>{assert.equal(savings(100,40),60);assert.equal(savings(100,120),-20);assert.equal(savings(0,0),0);assert.equal(formatBytes(1048576),'1.00 МБ');});
