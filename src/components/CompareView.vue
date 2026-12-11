<script setup lang="ts">
import { ref,watch,onBeforeUnmount,computed,nextTick } from 'vue';
import { Maximize2,X,Download } from 'lucide-vue-next';
import { formatBytes,savings,download,extension,canShareFile,shareFile } from '../core/utils';
import type {ToolId} from '../core/types';
import PreviewPane from './PreviewPane.vue';
import {imageSource} from '../core/file-formats';
const props=defineProps<{original:File;result:Blob;name:string;tool:ToolId}>();
const dialog=ref<HTMLDialogElement>(),trigger=ref<HTMLButtonElement>();const expanded=ref(false),mode=ref<'both'|'before'|'after'|'split'>('both'),position=ref(50);
const sample=ref('Съешь ещё этих мягких французских булок.\nThe quick brown fox jumps over the lazy dog.\n0123456789'),size=ref(28);
const shareAvailable=computed(()=>canShareFile(props.result,props.name));
const shareError=ref('');async function share(){shareError.value='';try{await shareFile(props.result,props.name);}catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))shareError.value='Не удалось открыть меню сохранения. Попробуйте скачать файл.';}}
const percent=computed(()=>savings(props.original.size,props.result.size));
const kind=(blob:Blob,name:string,source=false):'image'|'video'|'audio'|'font'|'text'=>{if(props.tool==='fonts')return 'font';if(props.tool==='data')return 'text';if(props.tool==='images'||props.tool==='svg'||extension(name)==='gif')return 'image';if(props.tool==='video'||(source&&props.tool==='audio'&&(blob.type.startsWith('video/')||['mp4','mov','mkv','avi','webm','m4v'].includes(extension(name)))))return 'video';return 'audio';};
const originalLabel=computed(()=>props.tool==='images'||props.tool==='svg'?'Исходное изображение':'Исходный файл');const resultLabel=computed(()=>props.tool==='images'||props.tool==='svg'?'Обработанное изображение':'Обработанный файл');
const originalKind=computed(()=>kind(props.original,props.original.name,true)),resultKind=computed(()=>kind(props.result,props.name));const canSplit=computed(()=>originalKind.value==='image'&&resultKind.value==='image'&&props.tool==='images');
const modes=computed<{value:'both'|'before'|'after'|'split';label:string}[]>(()=>[{value:'both',label:'До и после'},{value:'before',label:'Оригинал'},{value:'after',label:'Результат'},...(canSplit.value?[{value:'split' as const,label:'Шторка'}]:[])]);
const before=ref(''),after=ref(''),splitError=ref(false);
function release(){if(before.value)URL.revokeObjectURL(before.value);if(after.value)URL.revokeObjectURL(after.value);before.value='';after.value='';}
watch(()=>[props.original,props.result,mode.value,expanded.value] as const,()=>{release();splitError.value=false;if((!expanded.value||mode.value==='split')&&canSplit.value){before.value=URL.createObjectURL(imageSource(props.original,props.original.name));after.value=URL.createObjectURL(imageSource(props.result,props.name));}},{immediate:true});
let oldOverflow='';let locked=false;
async function open(){expanded.value=true;mode.value='both';await nextTick();if(!dialog.value||!expanded.value)return;oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';locked=true;dialog.value.showModal();}
function restore(){expanded.value=false;mode.value='both';if(locked){document.body.style.overflow=oldOverflow;locked=false;}void nextTick(()=>trigger.value?.focus());}
function close(){if(dialog.value?.open)dialog.value.close();restore();}
watch(()=>[props.original,props.result],()=>{mode.value='both';position.value=50;});onBeforeUnmount(()=>{release();if(locked)document.body.style.overflow=oldOverflow;});
</script>
<template>
 <section class="panel compare">
  <div class="section-heading"><div><h3>До и после</h3><p>{{name}}</p></div><div class="preview-actions"><span :class="['pill',percent>=0?'positive':'neutral']">{{percent>=0?'−':'+'}}{{Math.abs(percent)}}%</span><button ref="trigger" class="secondary compact" type="button" @click="open" title="На весь экран"><Maximize2 :size="16"/> <span>На весь экран</span></button></div></div>
  <Teleport to="body" :disabled="!expanded">
   <dialog v-if="expanded" ref="dialog" class="preview-dialog" aria-label="Полноэкранное сравнение" @close="restore" @cancel.prevent="close">
    <header class="preview-toolbar"><div><h2>До и после</h2><p>{{name}}</p></div><button class="secondary compact" @click="download(result,name)"><Download :size="16"/> Скачать</button><button v-if="shareAvailable" class="secondary compact" @click="share">Поделиться</button><button class="icon-button" title="Закрыть предпросмотр" autofocus @click="close"><X :size="24"/></button></header>
    <div class="preview-content"><p v-if="shareError" class="notice">{{shareError}}</p>
     <div class="segments preview-modes"><button v-for="item in modes" :key="item.value" :class="{active:mode===item.value}" @click="mode=item.value">{{item.label}}</button></div>
     <div v-if="tool==='fonts'" class="preview-controls"><textarea v-model="sample" aria-label="Текст предпросмотра" rows="2"/><label>Размер текста: {{size}} px <input v-model.number="size" type="range" min="12" max="96" aria-label="Размер шрифта"/></label></div>
     <div v-if="mode==='split'&&canSplit" class="preview-split"><div class="split-view"><img :src="before" alt="Оригинал" @error="splitError=true"/><img :src="after" class="overlay" alt="Результат" :style="{clipPath:`inset(0 0 0 ${position}%)`}" @error="splitError=true"/><span class="split-line" :style="{left:`${position}%`}"/></div><input v-model.number="position" type="range" min="0" max="100" aria-label="Граница сравнения"/><p v-if="splitError" class="error-text">Не удалось показать изображение. Скачайте файл, чтобы открыть его отдельно.</p></div>
     <div v-else class="comparison preview-grid" :class="{'single-preview':mode!=='both'}">
      <div v-if="mode!=='after'"><PreviewPane :blob="original" :name="original.name" :kind="originalKind" :sample="sample" :size="size" :label="originalLabel"/><div class="comparison-label"><span>Оригинал · {{original.name}}</span><b>{{formatBytes(original.size)}}</b></div></div>
      <div v-if="mode!=='before'"><PreviewPane :blob="result" :name="name" :kind="resultKind" :sample="sample" :size="size" :label="resultLabel"/><div class="comparison-label"><span>Результат · {{name}}</span><b>{{formatBytes(result.size)}}</b></div></div>
     </div>
    </div>
   </dialog>
  </Teleport>
  <template v-if="!expanded">
   <div v-if="tool==='fonts'" class="preview-controls"><textarea v-model="sample" aria-label="Текст предпросмотра" rows="2"/><label>Размер текста: {{size}} px <input v-model.number="size" type="range" min="12" max="96" aria-label="Размер шрифта"/></label></div>
   <div class="comparison preview-grid"><div><PreviewPane :blob="original" :name="original.name" :kind="originalKind" :sample="sample" :size="size" :label="originalLabel"/><div class="comparison-label"><span>Оригинал</span><b>{{formatBytes(original.size)}}</b></div></div><div><PreviewPane :blob="result" :name="name" :kind="resultKind" :sample="sample" :size="size" :label="resultLabel"/><div class="comparison-label"><span>Результат</span><b>{{formatBytes(result.size)}}</b></div></div></div>
   <div v-if="canSplit"><div class="split-view"><img :src="before" alt="Оригинал" @error="splitError=true"/><img :src="after" class="overlay" alt="Результат" :style="{clipPath:`inset(0 0 0 ${position}%)`}" @error="splitError=true"/><span class="split-line" :style="{left:`${position}%`}"/></div><input v-model.number="position" type="range" min="0" max="100" aria-label="Граница сравнения"/><p v-if="splitError" class="error-text">Не удалось показать изображение. Скачайте файл, чтобы открыть его отдельно.</p></div>
  </template>
 </section>
</template>
