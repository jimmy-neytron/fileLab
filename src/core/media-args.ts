import type {Options,ToolId} from './types';

/** Build the same FFmpeg command for the browser engine and integration tests. */
export function buildMediaArgs(input:string,output:string,tool:ToolId,o:Options):string[]{
    if(!Number.isFinite(o.start)||!Number.isFinite(o.end)||o.start<0||o.end<0)throw new Error('Неверные параметры обрезки.');
    const args=['-hide_banner','-y','-filter_threads','1','-abort_on','empty_output'];if(o.start>0)args.push('-ss',String(o.start));args.push('-threads','1','-i',input);if(o.end>o.start)args.push('-t',String(o.end-o.start));else if(o.end>0)throw new Error('Конец должен быть позже начала.');
    if(tool==='audio'){
      args.push('-vn','-map','0:a:0');const codecs:Record<string,string>={mp3:'libmp3lame',wav:'pcm_s16le',ogg:'libvorbis',flac:'flac'};if(!codecs[o.format])throw new Error('Неизвестный формат аудио.');args.push('-c:a',codecs[o.format]);if(['mp3','ogg'].includes(o.format))args.push('-b:a',`${o.bitrate}k`);
    }else{
      args.push('-map','0:v:0');const filters:string[]=[];
      if(o.videoHeight>0)filters.push(`scale=-2:max(2\\,trunc(min(ih\\,${o.videoHeight})/2)*2)`);else if(o.format!=='gif')filters.push('scale=max(2\\,trunc(iw/2)*2):max(2\\,trunc(ih/2)*2)');
      if(o.fps>0)filters.push(`fps=${o.fps}`);else if(o.format==='gif')filters.push('fps=15');
      if(o.format==='gif'){const filter=[...filters,'split[a][b];[a]palettegen[p];[b][p]paletteuse'].join(',');args.push('-vf',filter,'-an','-loop','0');}
      else {if(filters.length)args.push('-vf',filters.join(','));if(o.mute)args.push('-an');else args.push('-map','0:a:0?');const crf=Math.round(38-o.quality*.24);if(o.format==='mp4')args.push('-c:v','libx264','-preset','fast','-crf',String(crf),'-pix_fmt','yuv420p','-movflags','+faststart');else if(o.format==='webm')args.push('-c:v','libvpx-vp9','-crf',String(Math.round(50-o.quality*.35)),'-b:v','0','-deadline','realtime','-cpu-used','6','-threads','1','-row-mt','0','-tile-columns','0','-lag-in-frames','0','-pix_fmt','yuv420p');else throw new Error('Неизвестный формат видео.');if(!o.mute)args.push('-c:a',o.format==='mp4'?'aac':'libopus','-b:a','128k');}
    }
    args.push(output);
    return args;
}
