import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildMediaArgs} from '../src/core/media-args.ts';
import {defaults} from '../src/core/catalog.ts';
const enabled=spawnSync('ffmpeg',['-version']).status===0&&spawnSync('ffprobe',['-version']).status===0;
function ff(args:string[]){const p=spawnSync('ffmpeg',['-v','error',...args],{encoding:'utf8',timeout:30_000});assert.equal(p.status,0,p.stderr);}
function probe(path:string){const p=spawnSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',path],{encoding:'utf8',timeout:15_000});assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout);}
test('native FFmpeg: all seven outputs, real decoding, silence, trim and invalid audio', {skip:!enabled},()=>{
 const dir=mkdtempSync(join(tmpdir(),'filelab-media-'));try{
 const source=join(dir,'input.mov');const silent=join(dir,'silent.mp4');
 ff(['-y','-f','lavfi','-i','testsrc2=size=160x120:rate=24','-f','lavfi','-i','sine=frequency=440','-t','1.5','-c:v','libx264','-threads','1','-pix_fmt','yuv420p','-c:a','aac',source]);
 ff(['-y','-i',source,'-c:v','copy','-an',silent]);
 for(const format of ['mp4','webm','gif']){
   const out=join(dir,`out.${format}`);ff(buildMediaArgs(source,out,'video',{...defaults('video'),format,videoHeight:80,fps:15,start:.2,end:1.2}));const p=probe(out);const v=p.streams.find((s:any)=>s.codec_type==='video');assert.ok(v);assert.equal(v.height,80);assert.equal(v.codec_name,({mp4:'h264',webm:'vp9',gif:'gif'} as Record<string,string>)[format]);assert.equal(p.streams.some((s:any)=>s.codec_type==='audio'),format!=='gif');ff(['-i',out,'-f','null','-']);
 }
 for(const format of ['mp3','wav','ogg','flac']){const out=join(dir,`out.${format}`);ff(buildMediaArgs(source,out,'audio',{...defaults('audio'),format,start:.2,end:1.2}));const p=probe(out);assert.equal(p.streams.length,1);assert.equal(p.streams[0].codec_name,({mp3:'mp3',wav:'pcm_s16le',ogg:'vorbis',flac:'flac'} as Record<string,string>)[format]);assert.ok(Number(p.format.duration)>.5&&Number(p.format.duration)<1.5);ff(['-i',out,'-f','null','-']);}
 for(const [input,mute] of [[source,true],[silent,false]] as const){const out=join(dir,'silent-out.mp4');ff(buildMediaArgs(input,out,'video',{...defaults('video'),mute}));assert.ok(!probe(out).streams.some((s:any)=>s.codec_type==='audio'));}
 const failed=spawnSync('ffmpeg',['-v','error',...buildMediaArgs(silent,join(dir,'bad.mp3'),'audio',defaults('audio'))],{encoding:'utf8'});assert.notEqual(failed.status,0);
 const empty=spawnSync('ffmpeg',['-v','error',...buildMediaArgs(source,join(dir,'empty.mp4'),'video',{...defaults('video'),start:100})],{encoding:'utf8'});assert.notEqual(empty.status,0);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
