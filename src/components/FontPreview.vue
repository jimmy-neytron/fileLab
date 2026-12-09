<script setup lang="ts">
import {watch,ref,onBeforeUnmount} from 'vue';
const props=defineProps<{blob:Blob}>();const text=ref('Съешь ещё этих мягких французских булок.\nThe quick brown fox jumps over the lazy dog.\n0123456789');const size=ref(28);const family=ref('');const failure=ref(false);let face:FontFace|undefined;let generation=0;
async function load(){const token=++generation;if(face)document.fonts.delete(face);face=undefined;family.value='';failure.value=false;try{const next=new FontFace(`FileLabPreview${token}`,await props.blob.arrayBuffer());await next.load();if(token!==generation)return;document.fonts.add(next);face=next;family.value=next.family;}catch{if(token===generation)failure.value=true;}}
watch(()=>props.blob,load,{immediate:true});onBeforeUnmount(()=>{generation++;if(face)document.fonts.delete(face);});
</script>
<template><section class="panel"><div class="section-heading"><h3>Предпросмотр шрифта</h3><span>{{size}} px</span></div><textarea v-model="text" rows="3" aria-label="Текст предпросмотра"/><input type="range" v-model.number="size" min="12" max="64" aria-label="Размер шрифта"/><p v-if="failure" class="error-text">Браузер не смог загрузить шрифт.</p><p v-else class="font-preview" :style="{fontFamily:family,fontSize:`${size}px`}">{{text}}</p></section></template>
