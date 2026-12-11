<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue';
import { extension } from '../core/utils';
import { imageSource } from '../core/file-formats';
const props=defineProps<{blob:Blob;name:string;kind:'image'|'video'|'audio'|'font'|'text';sample:string;size:number;label:string}>();
const url=ref(''),family=ref(''),failure=ref(''),content=ref('');let face:FontFace|undefined;let generation=0;
const instance=crypto.randomUUID().replaceAll('-','');
function cleanup(){if(url.value)URL.revokeObjectURL(url.value);url.value='';if(face)document.fonts.delete(face);face=undefined;family.value='';}
function failed(){failure.value='Предпросмотр недоступен. Скачайте файл, чтобы открыть его отдельно.';}
watch(()=>[props.blob,props.kind,props.name] as const,async()=>{const token=++generation;cleanup();failure.value='';content.value='';try{
 if(props.kind==='font'){const next=new FontFace(`FileLabPreview${instance}${token}`,await props.blob.arrayBuffer());await next.load();if(token!==generation)return;document.fonts.add(next);face=next;family.value=next.family;}
 else if(props.kind==='text'){const text=await props.blob.slice(0,128*1024).text();if(token===generation)content.value=text+(props.blob.size>128*1024?'\n… Показано начало файла. Скачайте файл, чтобы увидеть его полностью.':'');}
 else if(props.kind==='image'){url.value=URL.createObjectURL(imageSource(props.blob,props.name));}
 else {const ext=extension(props.name);const mime:Record<string,string>={svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',mp4:'video/mp4',mov:'video/quicktime',webm:'video/webm',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',flac:'audio/flac'};url.value=URL.createObjectURL(props.blob.type&&props.blob.type!=='application/octet-stream'?props.blob:new Blob([props.blob],{type:mime[ext]||''}));}
}catch{if(token===generation)failed();}},{immediate:true});
onBeforeUnmount(()=>{generation++;cleanup();});
</script>
<template>
 <div class="preview-pane">
  <p v-if="failure" class="preview-failure">{{failure}}</p>
  <img v-else-if="kind==='image'&&url" :src="url" :alt="label" @error="failed"/>
  <video v-else-if="kind==='video'&&url" :src="url" controls playsinline preload="metadata" @error="failed"/>
  <audio v-else-if="kind==='audio'&&url" :src="url" controls preload="metadata" @error="failed"/>
  <p v-else-if="kind==='font'&&family" class="font-preview" :style="{fontFamily:family,fontSize:`${size}px`}">{{sample}}</p>
  <pre v-else-if="kind==='text'">{{content}}</pre>
  <p v-else class="preview-failure">Подготовка предпросмотра…</p>
 </div>
</template>
