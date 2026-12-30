export type ToolId = 'images'|'video'|'fonts'|'audio'|'pdf'|'archives'|'svg'|'data';
export type Page = 'home'|'history'|'presets'|'settings'|'pro'|'admin'|'support'|'admin-support'|'terms'|'privacy'|'textlab'|'devlab'|ToolId;
export interface Options { format:string; quality:number; maxSide:number; targetKB:number; background:string; videoHeight:number; fps:number; mute:boolean; bitrate:number; start:number; end:number; pdfMode:string; pdfRasterLimit?:number; pdfRedaction?:string; pdfScanMode?:'gray'|'binary'; pdfOcrLanguage?:'rus'|'eng'|'both'; pdfDpi?:number; pdfImageFormat?:'png'|'jpeg'; pdfPages?:string; pdfRotation?:number; pdfMarkText?:string; pdfMarkSize?:number; pdfMarkOpacity?:number; pdfMarkColor?:string; pdfMarkAngle?:number; pdfMarkPosition?:string; pdfNumberStart?:number; dataMode:string; }
export interface Result {name:string;blob:Blob;inputBytes:number;note?:string;}
export interface HistoryEntry { id:string; tool:ToolId; name:string; input_bytes:number; output_bytes:number; created_at:string; }
export interface Preset {id:string;tool:ToolId;name:string;options:Options;created_at:string;}
export type TaskStatus='queued'|'running'|'done'|'error'|'cancelled';
export interface Task {id:string;files:File[];name:string;tool:ToolId;options:Options;status:TaskStatus;progress:number;message:string;result?:Result;}
