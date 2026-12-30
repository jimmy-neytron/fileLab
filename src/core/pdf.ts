import {PDFDocument,degrees,StandardFonts,rgb} from 'pdf-lib';
import {zipSync} from 'fflate';
import {stem,uniqueName} from './utils.ts';
import type {Options,Result} from './types.ts';

const MiB=1024*1024;
export const PDF_LIMITS={fileBytes:60*MiB,inputBytes:150*MiB,outputBytes:150*MiB,pages:2000,splitPages:300,selectionChars:10000};

/** Convert a point in visible (CropBox-relative) coordinates into PDF page coordinates. */
export function pdfVisiblePoint(crop:{x:number;y:number;width:number;height:number},rotation:number,x:number,y:number):{x:number;y:number}{
 const turn=((rotation%360)+360)%360;
 if(![0,90,180,270].includes(turn))throw new Error('Недопустимый угол страницы PDF.');
 const {x:bx,y:by,width,height}=crop;
 if(turn===90)return {x:bx+width-y,y:by+x};
 if(turn===180)return {x:bx+width-x,y:by+height-y};
 if(turn===270)return {x:bx+y,y:by+height-x};
 return {x:bx+x,y:by+y};
}

export function selectPdfPages(selection:string,count:number):number[]{
 if(!selection.trim()||selection.length>PDF_LIMITS.selectionChars)throw new Error('Укажите допустимый список страниц.');
 const indexes:number[]=[];const seen=new Set<number>();
 for(const token of selection.split(',')){
  const match=/^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(token);
  if(!match)throw new Error('Используйте номера и диапазоны страниц, например 3,1,5-7.');
  const start=Number(match[1]),end=Number(match[2]??match[1]);
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<1||end<start||end>count)throw new Error('Диапазон страниц выходит за границы PDF.');
  for(let n=start;n<=end;n++){if(seen.has(n))throw new Error('Номера страниц не должны повторяться.');seen.add(n);indexes.push(n-1);if(indexes.length>PDF_LIMITS.pages)throw new Error('Превышен лимит страниц PDF.');}
 }
 return indexes;
}

export async function processPdf(files:File[],options:Pick<Options,'pdfMode'|'start'|'end'> & Partial<Options>,report:(progress:number,message:string)=>void=()=>{}):Promise<Result>{
 const inputBytes=files.reduce((sum,file)=>sum+file.size,0);
 if(!files.length||files.some(file=>!file.size||file.size>PDF_LIMITS.fileBytes)||inputBytes>PDF_LIMITS.inputBytes)throw new Error('Недопустимый размер PDF.');
 const rotation=options.pdfRotation??90;
 if(options.pdfMode==='rotate'&&![90,180,270].includes(rotation))throw new Error('Недопустимый угол поворота.');
 const split=options.pdfMode==='split';const result=await PDFDocument.create();
 const marking=options.pdfMode==='number'||options.pdfMode==='watermark';
 const unicode=options.pdfMode==='watermark'&&/[^\x20-\x7e]/.test(options.pdfMarkText??'');
 let font=marking?await result.embedFont(StandardFonts.Helvetica):null;
 let unicodeFonts: {latin:NonNullable<typeof font>;cyrillic:NonNullable<typeof font>}|null=null;
 if(unicode){
  const {default:fontkit}=await import('@pdf-lib/fontkit');
  result.registerFontkit(fontkit);
  const {loadPdfUnicodeFonts}=await import('./pdf-font.ts');
  const bytes=await loadPdfUnicodeFonts();
  unicodeFonts={
   latin:await result.embedFont(bytes.latin,{subset:true}),
   cyrillic:await result.embedFont(bytes.cyrillic,{subset:true})
  };
 }
 const entries:Record<string,Uint8Array>=Object.create(null);const names=new Set<string>();
 let pages=0,sourcePages=0,outputBytes=0;
 for(const [i,file] of files.entries()){
  let doc:PDFDocument;
  try{doc=await PDFDocument.load(await file.arrayBuffer(),{throwOnInvalidObject:true});}catch{throw new Error('Не удалось открыть PDF: документ повреждён или защищён паролем.');}
  const count=doc.getPageCount();sourcePages+=count;
  if(!count||sourcePages>PDF_LIMITS.pages)throw new Error('Превышен лимит страниц PDF или документ пуст.');
  let indexes=doc.getPageIndices();
  if(options.pdfMode==='range'){
   const start=Math.max(1,Math.trunc(options.start||1)),end=Math.trunc(options.end||count);
   if(start>end||end>count)throw new Error('Диапазон страниц выходит за границы PDF.');
   indexes=indexes.slice(start-1,end);
  }else if(options.pdfMode==='select')indexes=selectPdfPages(options.pdfPages??'',count);
  if(options.pdfMode==='delete'){
   const removed=new Set(selectPdfPages(options.pdfPages??'',count));
   indexes=indexes.filter(index=>!removed.has(index));
   if(!indexes.length)throw new Error('Нельзя удалить все страницы PDF.');
  }
  const rotated=options.pdfMode==='rotate'?new Set(selectPdfPages(options.pdfPages?.trim()||'1-'+count,count)):null;
  const marked=marking?new Set(selectPdfPages(options.pdfPages?.trim()||'1-'+count,count)):null;
  pages+=indexes.length;
  if(pages>(split?PDF_LIMITS.splitPages:PDF_LIMITS.pages))throw new Error('Превышен лимит страниц PDF.');
  if(split){
   for(const index of indexes){
    const single=await PDFDocument.create();const [page]=await single.copyPages(doc,[index]);single.addPage(page);
    const bytes=await single.save({useObjectStreams:true});outputBytes+=bytes.length;
    if(outputBytes>PDF_LIMITS.outputBytes)throw new Error('Превышен лимит размера результата PDF.');
    entries[uniqueName(stem(file.name)+'-page-'+(index+1)+'.pdf',names)]=bytes;
    report(20+Math.round(65*(i+(index+1)/count)/files.length),'Разделение страниц');
   }
  }else{const copied=await result.copyPages(doc,indexes);for(const [position,page] of copied.entries()){if(rotated?.has(indexes[position]))page.setRotation(degrees(((page.getRotation().angle+rotation)%360+360)%360));if(font&&marked?.has(indexes[position])){
 const number=options.pdfMode==='number';
 const text=number?String((options.pdfNumberStart??1)+pages-indexes.length+position):(options.pdfMarkText??'CONFIDENTIAL').trim();
 if(!text||text.length>200||/[^\x20-\x7e\u0400-\u04ff]/u.test(text))throw new Error('Водяной знак: неподдерживаемые символы или длина (до 200).');
 const runs:{text:string;font:NonNullable<typeof font>}[]=[];
 for(const char of text){
  const cp=char.codePointAt(0)!;
  const selected=unicodeFonts
   ? (unicodeFonts.latin.getCharacterSet().includes(cp)?unicodeFonts.latin:unicodeFonts.cyrillic.getCharacterSet().includes(cp)?unicodeFonts.cyrillic:null)
   : font.getCharacterSet().includes(cp)?font:null;
  if(!selected)throw new Error('Водяной знак: шрифт не содержит символ '+char);
  const last=runs[runs.length-1];
  if(last?.font===selected)last.text+=char;else runs.push({text:char,font:selected});
 }
 const size=options.pdfMarkSize??24,opacity=number?1:options.pdfMarkOpacity??0.3,angle=number?0:options.pdfMarkAngle??45;
 const color=options.pdfMarkColor??'#808080';
 if(!Number.isFinite(size)||size<8||size>100||!Number.isFinite(opacity)||opacity<0.05||opacity>1||!Number.isFinite(angle)||Math.abs(angle)>90||!/^#[\da-f]{6}$/i.test(color))throw new Error('Некорректные настройки надписи PDF.');
 const {x:bx,y:by,width:rawWidth,height:rawHeight}=page.getCropBox();
 const turn=((page.getRotation().angle%360)+360)%360;
 const width=turn===90||turn===270?rawHeight:rawWidth;
 const height=turn===90||turn===270?rawWidth:rawHeight;
 const widthText=runs.reduce((sum,run)=>sum+run.font.widthOfTextAtSize(run.text,size),0);
 const heightText=Math.max(...runs.map(run=>run.font.heightAtSize(size)));
 const radians=angle*Math.PI/180,cos=Math.cos(radians),sin=Math.sin(radians);
 const extentX=Math.abs(widthText*cos)+Math.abs(heightText*sin),extentY=Math.abs(widthText*sin)+Math.abs(heightText*cos);
 if(extentX+16>width||extentY+16>height)throw new Error('Надпись не помещается на странице PDF.');
 const cx=number&&options.pdfMarkPosition==='bottom-right'?bx+width-8-widthText/2:bx+width/2;
 const cy=number?(options.pdfMarkPosition==='top-center'?by+height-8-heightText/2:by+8+heightText/2):by+height/2;
 const vx=cx-bx-(widthText*cos-heightText*sin)/2,vy=cy-by-(widthText*sin+heightText*cos)/2;
 let offset=0;
 for(const run of runs){
  const sx=vx+offset*cos,sy=vy+offset*sin;
  const {x,y}=pdfVisiblePoint({x:bx,y:by,width:rawWidth,height:rawHeight},turn,sx,sy);
  page.drawText(run.text,{x,y,size,font:run.font,rotate:degrees(angle+turn),opacity,color:rgb(...[1,3,5].map(index=>parseInt(color.slice(index,index+2),16)/255) as [number,number,number])});
  offset+=run.font.widthOfTextAtSize(run.text,size);
 }
 }result.addPage(page);}report(20+Math.round(65*(i+1)/files.length),'Копирование страниц');}
 }
 const bytes=split?zipSync(entries,{level:0}):await result.save({useObjectStreams:true});
 if(bytes.length>PDF_LIMITS.outputBytes)throw new Error('Превышен лимит размера результата PDF.');
 return {name:split?'pdf-pages.zip':options.pdfMode==='merge'?'merged.pdf':stem(files[0].name)+'-pages.pdf',blob:new Blob([new Uint8Array(bytes)],{type:split?'application/zip':'application/pdf'}),inputBytes,note:pages+' стр. · формы и подписи могут не сохраниться'};
}
