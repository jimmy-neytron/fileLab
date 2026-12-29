import {test,expect} from '@playwright/test';
import {readFile,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
const supported=spawnSync('ffmpeg',['-version']).status===0&&spawnSync('ffprobe',['-version']).status===0;
let dir:string;let source:Buffer;
test.beforeAll(async()=>{if(!supported)return;dir=await mkdtemp(join(tmpdir(),'filelab-browser-media-'));const path=join(dir,'source.mov');const result=spawnSync('ffmpeg',['-v','error','-y','-f','lavfi','-i','testsrc2=size=160x120:rate=24','-f','lavfi','-i','sine=frequency=440','-t','1.5','-c:v','libx264','-threads','1','-pix_fmt','yuv420p','-c:a','aac',path],{encoding:'utf8'});expect(result.status,result.stderr).toBe(0);source=await readFile(path);});
test.afterAll(async()=>{if(dir)await rm(dir,{recursive:true,force:true});});
for(const [tool,format,codec] of [['video','mp4','h264'],['video','webm','vp8'],['video','gif','gif'],['audio','mp3','mp3'],['audio','wav','pcm_s16le'],['audio','ogg','vorbis'],['audio','flac','flac']] as const){
 test(`browser FFmpeg: ${format} is downloadable and decodable`,async({page})=>{
  test.skip(!supported,'Install ffmpeg/ffprobe for fixtures and output validation');test.setTimeout(180_000);page.on('crash',()=>console.error('Chromium renderer crashed during '+format));page.on('pageerror',error=>console.error('Media page error:',error.message));await page.goto('/'+tool);
  await page.getByRole('button',{name:format.toUpperCase(),exact:true}).click();await page.getByLabel('Начало',{exact:true}).fill('0.2');await page.getByLabel('Конец',{exact:true}).fill('1.2');
  await page.locator('input[type=file]').setInputFiles({name:'source.mov',mimeType:'application/octet-stream',buffer:source});await page.locator('.settings-footer .primary').click();
  await expect(page.locator('.task-row[data-status=done]')).toHaveCount(1,{timeout:150_000});const pending=page.waitForEvent('download');await page.getByTitle('Скачать результат').click();const d=await pending;expect(d.suggestedFilename()).toBe('source.'+format);const path=join(dir,d.suggestedFilename());await writeFile(path,await readFile((await d.path())!));
  const probe=spawnSync('ffprobe',['-v','error','-show_streams','-of','json',path],{encoding:'utf8'});expect(probe.status,probe.stderr).toBe(0);const streams=JSON.parse(probe.stdout).streams as {codec_name:string;codec_type:string}[];expect(streams.some(s=>s.codec_name===codec)).toBeTruthy();expect(streams.some(s=>s.codec_type==='audio')).toBe(format!=='gif');
  const decoded=spawnSync('ffmpeg',['-v','error','-i',path,'-f','null','-'],{encoding:'utf8'});expect(decoded.status,decoded.stderr).toBe(0);
 });
}
