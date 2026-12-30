import type { Options, ToolId } from './types';
export const tools = [
 {id:'images',name:'Изображения',short:'Фото',description:'Уменьшайте размер изображений, меняйте разрешение и формат.',formats:'JPG · PNG · WEBP',accept:'image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif,image/x-icon,.jpg,.jpeg,.jpe,.jfif,.png,.webp,.avif,.bmp,.gif,.ico',tone:'purple',icon:'Image',action:'Оптимизировать фото'},
 {id:'video',name:'Видео',short:'Видео',description:'Сжимайте видео, меняйте разрешение и обрезайте лишнее.',formats:'MP4 · WEBM · GIF',accept:'video/*,.mov,.mkv,.avi,.m4v,.gif,.mpeg,.mpg,.3gp,.ts,.mts,.m2ts,.flv,.ogv,.wmv',tone:'blue',icon:'Film',action:'Сжать видео'},
 {id:'fonts',name:'Шрифты',short:'Шрифты',description:'Преобразуйте шрифты в форматы для сайтов и приложений.',formats:'TTF · OTF · WOFF · WOFF2',accept:'.ttf,.otf,.woff,.woff2',tone:'orange',icon:'Type',action:'Конвертировать шрифты'},
 {id:'audio',name:'Аудио',short:'Аудио',description:'Меняйте формат аудио, обрезайте записи и извлекайте звук из видео.',formats:'MP3 · WAV · OGG · FLAC',accept:'audio/*,video/*,.flac,.m4a,.aac,.mov,.mkv,.avi,.opus,.aiff,.wma,.amr',tone:'pink',icon:'Music2',action:'Обработать аудио'},
 {id:'pdf',name:'PDF',short:'PDF',description:'Объединяйте документы и сохраняйте нужные страницы.',formats:'PDF',accept:'.pdf,.jpg,.jpeg,.png,.webp',tone:'red',icon:'FileText',action:'Обработать PDF'},
 {id:'archives',name:'Архивы',short:'Архивы',description:'Собирайте несколько файлов в один ZIP-архив.',formats:'ZIP',accept:'',tone:'green',icon:'Archive',action:'Создать архив'},
 {id:'svg',name:'SVG',short:'SVG',description:'Уменьшайте размер векторной графики.',formats:'SVG',accept:'.svg',tone:'teal',icon:'Shapes',action:'Оптимизировать SVG'},
 {id:'data',name:'Данные',short:'Данные',description:'Форматируйте, сокращайте и преобразуйте JSON и YAML.',formats:'JSON · YAML',accept:'.json,.yaml,.yml',tone:'slate',icon:'Braces',action:'Обработать данные'},
] as const;
export const getTool=(id:ToolId)=>tools.find(t=>t.id===id)!;
export const defaults=(tool:ToolId):Options=>({format:({images:'webp',video:'mp4',fonts:'woff2',audio:'mp3',pdf:'pdf',archives:'zip',svg:'svg',data:'json'})[tool],quality:82,maxSide:0,targetKB:0,background:'#ffffff',videoHeight:1080,fps:0,mute:false,bitrate:192,start:0,end:0,pdfMode:'merge',pdfDpi:144,pdfImageFormat:'png',pdfOcrLanguage:'both',pdfRedaction:'',pdfScanMode:'gray',pdfPages:'',pdfRotation:90,pdfMarkText:'CONFIDENTIAL',pdfMarkSize:24,pdfMarkOpacity:0.3,pdfMarkColor:'#808080',pdfMarkAngle:45,pdfMarkPosition:'bottom-center',pdfNumberStart:1,dataMode:'pretty'});
export const formats:Record<ToolId,string[]>={images:['webp','jpeg','png'],video:['mp4','webm','gif'],fonts:['woff2','woff','sfnt','ttf','otf'],audio:['mp3','wav','ogg','flac'],pdf:['pdf'],archives:['zip'],svg:['svg'],data:['json','yaml']};
export const limits:Record<ToolId,number>={images:40,video:150,fonts:20,audio:100,pdf:60,archives:150,svg:5,data:5};
export const grouped=(tool:ToolId)=>tool==='pdf'||tool==='archives';
