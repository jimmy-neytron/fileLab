import { mkdir, copyFile, readFile, writeFile, rm } from 'node:fs/promises';
// Small static chunks avoid large-file delivery problems on Netlify's CDN.
const dir='public/engines/ffmpeg-0.12.10';
const source='node_modules/@ffmpeg/core/dist/esm';
await rm(dir,{recursive:true,force:true});await mkdir(dir,{recursive:true});
await copyFile(`${source}/ffmpeg-core.js`,`${dir}/ffmpeg-core.js`);
const bytes=await readFile(`${source}/ffmpeg-core.wasm`);
if(bytes.subarray(0,4).toString('hex')!=='0061736d')throw new Error('FFmpeg WASM has an invalid header');
const parts=[];const chunkSize=8*1024*1024;
for(let offset=0;offset<bytes.length;offset+=chunkSize){const name=`core-${parts.length}.wasm`;await writeFile(`${dir}/${name}`,bytes.subarray(offset,offset+chunkSize));parts.push(name);}
await writeFile(`${dir}/manifest.json`,JSON.stringify({parts,size:bytes.length}));
