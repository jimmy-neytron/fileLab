import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMediaArgs} from '../src/core/media-args.ts';
import {defaults} from '../src/core/catalog.ts';
test('MP4 retains optional audio, maps video, sets resolution and trim',()=>{
 const args=buildMediaArgs('input.mov','output.mp4','video',{...defaults('video'),videoHeight:720,fps:24,start:1,end:3});
 assert.ok(args.includes('0:a:0?'));assert.ok(args.includes('libx264'));assert.ok(args.includes('scale=-2:max(2\\,trunc(min(ih\\,720)/2)*2),fps=24'));assert.equal(args[args.indexOf('-t')+1],'2');
});
test('muted WebM and GIF do not retain audio',()=>{
 for(const format of ['webm','gif']){const args=buildMediaArgs('input.mov',`output.${format}`,'video',{...defaults('video'),format,mute:true});assert.ok(args.includes('-an'));assert.ok(!args.includes('0:a:0?'));}
});
test('audio codec mappings and bitrate',()=>{
 for(const [format,codec] of Object.entries({mp3:'libmp3lame',wav:'pcm_s16le',ogg:'libvorbis',flac:'flac'})){const args=buildMediaArgs('input.mp4',`output.${format}`,'audio',{...defaults('audio'),format});assert.ok(args.includes(codec));assert.ok(args.includes('0:a:0'));assert.equal(args.includes('-b:a'),['mp3','ogg'].includes(format));}
});
test('bad trim and unsupported output rejected',()=>{
 assert.throws(()=>buildMediaArgs('input','output','video',{...defaults('video'),start:5,end:2}));assert.throws(()=>buildMediaArgs('input','output','audio',{...defaults('audio'),format:'bad'}));
});

test('WebM bounds VP9 encoder resources and retains audio',()=>{const args=buildMediaArgs('in.mov','out.webm','video',{...defaults('video'),format:'webm'});for(const [key,value] of Object.entries({'-deadline':'realtime','-cpu-used':'6','-row-mt':'0','-tile-columns':'0','-lag-in-frames':'0','-pix_fmt':'yuv420p'}))assert.equal(args[args.indexOf(key)+1],value);assert.equal(args[args.lastIndexOf('-threads')+1],'1');assert.ok(args.includes('libvpx-vp9'));assert.ok(args.includes('libopus'));});
