<script setup lang="ts">
import UiCheckbox from './UiCheckbox.vue';
import { computed } from 'vue';
import UiSelect from './UiSelect.vue';
import {formats} from '../core/catalog';
import {availableImageFormats} from '../core/processing-options';
import type {Options,ToolId} from '../core/types';
const props=defineProps<{tool:ToolId;modelValue:Options;pro?:boolean}>();const emit=defineEmits<{(e:'update:modelValue',v:Options):void;(e:'upgrade'):void}>();
function set<K extends keyof Options>(key:K,value:Options[K]){if(!props.pro&&['targetKB','fps','bitrate'].includes(key)){emit('upgrade');return;}emit('update:modelValue',{...props.modelValue,[key]:value});}
const o=computed(()=>props.modelValue);
const imageFormats=availableImageFormats();
const outputFormats=computed(()=>props.tool==='images'?imageFormats:formats[props.tool]);
const number=(e:Event)=>Number((e.target as HTMLInputElement).value)||0;
const value=(e:Event)=>(e.target as HTMLInputElement).value;
</script>
<template>
 <div class="options">
  <div v-if="outputFormats.length>1" class="field"><label>Формат результата</label><div class="segments"><button v-for="f in outputFormats" :key="f" :class="{active:o.format===f}" @click="set('format',f)">{{f==='sfnt'?'Авто TTF/OTF':f.toUpperCase()}}</button></div></div>
  <template v-if="tool==='images'||tool==='video'">
   <div v-if="o.format!=='png'&&o.format!=='gif'" class="field"><label>Качество <b>{{o.quality}}%</b></label><input type="range" min="5" max="100" :value="o.quality" @input="set('quality',number($event))"/><div class="range-label"><span>Меньший размер</span><span>Лучшее качество</span></div></div>
  </template>
  <template v-if="tool==='images'">
   <div class="field"><label id="maxside-label" for="maxside">Максимальная длина стороны</label><UiSelect id="maxside" :model-value="o.maxSide" :options="[{value:0,label:'Оригинальный размер'},{value:2560,label:'2560 px'},{value:1920,label:'1920 px'},{value:1280,label:'1280 px'},{value:800,label:'800 px'},{value:400,label:'400 px'}]" @update:model-value="set('maxSide',$event)"/></div>
   <div class="field" v-if="o.format!=='png'"><label for="target">Желаемый размер, КБ (0 — без ограничения) <button v-if="!pro" class="inline-pro" @click="emit('upgrade')">PRO</button></label><input id="target" :disabled="!pro" type="number" min="0" max="40000" :value="o.targetKB" @input="set('targetKB',Math.max(0,number($event)))"/><small>Мы подберём качество для заданного размера. Если этого недостаточно, уменьшите разрешение.</small></div>
   <div v-if="o.format==='jpeg'" class="field"><label>Фон прозрачных областей</label><input type="color" :value="o.background" @input="set('background',value($event))"/></div>
   <div class="hint">При преобразовании удаляются метаданные. Для анимированных изображений сохраняется один кадр. PNG использует сжатие без потерь.</div>
  </template>
  <template v-if="tool==='video'">
   <div class="field"><label id="height-label" for="height">Разрешение (максимальная высота)</label><UiSelect id="height" :model-value="o.videoHeight" :options="[{value:0,label:'Оригинальное'},{value:1080,label:'1080p'},{value:720,label:'720p'},{value:480,label:'480p'},{value:360,label:'360p'}]" @update:model-value="set('videoHeight',$event)"/></div>
   <div class="field"><label id="fps-label" for="fps">Частота кадров <button v-if="!pro" class="inline-pro" @click="emit('upgrade')">PRO</button></label><UiSelect id="fps" :disabled="!pro" :model-value="o.fps" :options="[{value:0,label:'Авто (GIF: 15)'},{value:15,label:'15 FPS'},{value:24,label:'24 FPS'},{value:30,label:'30 FPS'},{value:60,label:'60 FPS'}]" @update:model-value="set('fps',$event)"/></div>
   <UiCheckbox v-if="o.format!=='gif'" :model-value="o.mute" @update:model-value="set('mute',$event)">Удалить аудиодорожку</UiCheckbox>
  </template>
  <div v-if="tool==='audio'&&['mp3','ogg'].includes(o.format)" class="field"><label id="bitrate-label" for="bitrate">Битрейт <button v-if="!pro" class="inline-pro" @click="emit('upgrade')">PRO</button></label><UiSelect id="bitrate" :disabled="!pro" :model-value="o.bitrate" :options="[{value:96,label:'96 кбит/с'},{value:128,label:'128 кбит/с'},{value:192,label:'192 кбит/с'},{value:256,label:'256 кбит/с'},{value:320,label:'320 кбит/с'}]" @update:model-value="set('bitrate',$event)"/></div>
  <div v-if="tool==='audio'||tool==='video'" class="field"><label>Обрезка (секунды)</label><div class="two"><div><small>Начало</small><input aria-label="Начало" type="number" min="0" step="0.1" :value="o.start" @input="set('start',Math.max(0,number($event)))"/></div><div><small>Конец (0 — до конца)</small><input aria-label="Конец" type="number" min="0" step="0.1" :value="o.end" @input="set('end',Math.max(0,number($event)))"/></div></div><small>При первой обработке может потребоваться загрузка дополнительных компонентов. Оставьте вкладку открытой до завершения.</small></div>
  <div v-if="tool==='fonts'" class="hint">WOFF и WOFF2 подходят для веб-проектов. Выберите «Авто TTF/OTF», чтобы восстановить исходный формат шрифта. Формы символов сохраняются, преобразование между типами контуров не поддерживается. Убедитесь, что лицензия разрешает конвертацию.</div>
  <template v-if="tool==='pdf'"><div class="field"><label>Операция</label><div class="segments"><button :class="{active:o.pdfMode==='merge'}" @click="set('pdfMode','merge')">Объединить</button><button :class="{active:o.pdfMode==='range'}" @click="set('pdfMode','range')">Извлечь диапазон</button><button :class="{active:o.pdfMode==='select'}" @click="set('pdfMode','select')">Выбрать страницы</button><button :class="{active:o.pdfMode==='split'}" @click="set('pdfMode','split')">Разделить PDF</button><button :class="{active:o.pdfMode==='rotate'}" @click="set('pdfMode','rotate')">Повернуть страницы</button><button :class="{active:o.pdfMode==='delete'}" @click="set('pdfMode','delete')">Удалить страницы</button></div></div><div v-if="o.pdfMode==='range'" class="field"><label>Страницы (из каждого PDF)</label><div class="two"><input aria-label="Первая страница" type="number" min="1" :value="o.start||1" @input="set('start',Math.max(1,number($event)))"/><input aria-label="Последняя страница, 0 до конца" type="number" min="0" :value="o.end" @input="set('end',Math.max(0,number($event)))"/></div><small>0 в конце означает последнюю страницу.</small></div><div v-if="['select','rotate','delete'].includes(o.pdfMode)" class="field"><label>Номера страниц (из каждого PDF)</label><input aria-label="Номера страниц" maxlength="10000" placeholder="3,1,5-7" :value="o.pdfPages||''" @input="set('pdfPages',value($event))"/><small>Для выбора порядок сохраняется; для поворота пустой список означает все страницы. Повторы запрещены.</small></div><div v-if="o.pdfMode==='rotate'" class="field"><label>Поворот по часовой стрелке</label><div class="segments"><button v-for="angle in [90,180,270]" :key="angle" :class="{active:o.pdfRotation===angle}" @click="set('pdfRotation',angle)">{{angle}}°</button></div></div><div v-if="o.pdfMode==='split'" class="hint">Каждая страница будет отдельным PDF в ZIP. До 300 страниц.</div><div class="hint">Текст и изображения копируются без растеризации. Интерактивные формы и цифровые подписи могут не сохраниться.</div></template>
  <div v-if="tool==='archives'" class="hint">Файлы с одинаковыми именами будут переименованы, чтобы в архиве сохранились все оригиналы.</div>
  <div v-if="tool==='svg'" class="hint">Из векторной графики удаляются избыточные данные. Оптимизация не проверяет файлы на наличие опасного содержимого.</div>
  <div v-if="tool==='data'&&o.format==='json'" class="field"><label>Представление</label><div class="segments"><button :class="{active:o.dataMode==='pretty'}" @click="set('dataMode','pretty')">Форматировать</button><button :class="{active:o.dataMode==='minify'}" @click="set('dataMode','minify')">Минифицировать</button></div></div>
 </div>
</template>
