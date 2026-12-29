<script setup lang="ts">
import { computed, ref, shallowRef, watch, onBeforeUnmount } from 'vue';
import { devOperations, runDevTool, type DevOperation } from '../core/dev-tools';
import { compareJson, type JsonChange } from '../core/json-diff';
import { convertData, type DataFormat, type Separator } from '../core/data-converter';
import { generateTypes } from '../core/type-generator';
import UrlTimeTools from './UrlTimeTools.vue';
import OpenApiViewer from './OpenApiViewer.vue';
import CronBuilder from './CronBuilder.vue';
import FakeDataGenerator from './FakeDataGenerator.vue';
import RegexTester from './RegexTester.vue';
import { download } from '../core/utils';
const operation=ref<DevOperation>('pretty');
const from=ref<DataFormat>('json');
const to=ref<DataFormat>('yaml');
const separator=ref<Separator>(',');
const dataFormats:DataFormat[]=['json','yaml','xml','csv'];
const typeName=ref('Root');
const typeStyle=ref<'interface'|'type'>('interface');
const input=ref('');
const second=ref('');
const output=ref('');
const error=ref('');
const notice=ref('');
const busy=ref(false);
const changes=shallowRef<JsonChange[]|null>(null);
const filter=ref<'all'|JsonChange['kind']>('all');
const counts=computed(()=>({added:changes.value?.filter(c=>c.kind==='added').length??0,removed:changes.value?.filter(c=>c.kind==='removed').length??0,changed:changes.value?.filter(c=>c.kind==='changed').length??0}));
const visibleChanges=computed(()=>changes.value?.filter(c=>filter.value==='all'||c.kind===filter.value)??[]);
const labels={added:'Добавлено',removed:'Удалено',changed:'Изменено'};
let revision=0;
let cancelSchema: (()=>void)|undefined;
onBeforeUnmount(()=>{revision++;cancelSchema?.();});
function schemaInWorker(input:string,schema:string):Promise<string>{return new Promise((resolve,reject)=>{
 const worker=new Worker(new URL('../core/schema.worker.ts',import.meta.url),{type:'module'});
 const finish=()=>{clearTimeout(timer);worker.terminate();cancelSchema=undefined;};
 const timer=setTimeout(()=>{finish();reject(Error('Превышен лимит времени проверки схемы'));},3000);
 cancelSchema=()=>{finish();reject(Error('Проверка отменена'));};
 worker.onmessage=e=>{finish();if(e.data.ok)resolve(e.data.result);else reject(Error(e.data.error));};
 worker.onerror=()=>{finish();reject(Error('Ошибка Web Worker'));};
 worker.postMessage({input,schema});
});}
watch([operation,input,second,from,to,separator,typeName,typeStyle],()=>{revision++;cancelSchema?.();changes.value=null;filter.value='all';output.value='';error.value='';notice.value='';busy.value=false;},{flush:'sync'});
async function run(){
 const current=++revision;
 busy.value=true;error.value='';notice.value='';output.value='';
 try{if(operation.value==='types'){output.value=generateTypes(input.value,typeName.value,typeStyle.value);return;}if(operation.value==='convert'){output.value=convertData(input.value,from.value,to.value,separator.value);return;}if(operation.value==='compare'){changes.value=compareJson(input.value,second.value);output.value=JSON.stringify(changes.value,null,2);filter.value='all';return;}const result=operation.value==='validate'?await schemaInWorker(input.value,second.value):await runDevTool(operation.value,input.value,second.value);if(current===revision)output.value=result;}
 catch(e){if(current===revision)error.value=e instanceof Error?e.message:'Не удалось обработать данные';}
 finally{if(current===revision)busy.value=false;}
}
async function copy(){try{await navigator.clipboard.writeText(output.value);notice.value='Скопировано';}catch{notice.value='Не удалось скопировать. Выделите результат вручную.';}}
function save(){download(new Blob([output.value],{type:'text/plain;charset=utf-8'}),'devlab.'+(operation.value==='types'?'ts':operation.value==='convert'?to.value:operation.value==='yaml'?'yaml':['pretty','minify','json','jwt','compare','schema','validate'].includes(operation.value)?'json':'txt'));}
</script>
<template>
 <div class="intro"><div><h1>DevLab</h1><p>Инструменты разработчика. Данные обрабатываются на вашем устройстве.</p></div></div>
 <section class="panel devlab">
  <div class="field"><label for="dev-operation">Операция</label><select id="dev-operation" v-model="operation"><option v-for="item in devOperations" :key="item[0]" :value="item[0]">{{item[1]}}</option></select></div>
  <template v-if="operation==='types'">
 <div class="dev-grid"><div class="field"><label for="type-name">Имя корневого типа</label><input id="type-name" v-model="typeName" placeholder="Root" spellcheck="false"/></div><div class="field"><label for="type-style">Объявление</label><select id="type-style" v-model="typeStyle"><option value="interface">interface</option><option value="type">type</option></select></div></div>
 <p class="hint">Необязательные поля определяются по объектам в массивах. Для корневого массива, примитива или пустого объекта используется type. Типы отражают только переданный пример JSON.</p>
 </template>
 <template v-if="operation==='convert'">
 <div class="dev-grid"><div class="field"><label for="convert-from">Исходный формат</label><select id="convert-from" v-model="from"><option v-for="format in dataFormats" :key="format" :value="format">{{format.toUpperCase()}}</option></select></div><div class="field"><label for="convert-to">Выходной формат</label><select id="convert-to" v-model="to"><option v-for="format in dataFormats" :key="format" :value="format">{{format.toUpperCase()}}</option></select></div></div>
 <div v-if="from==='csv'||to==='csv'" class="field"><label for="csv-separator">Разделитель CSV</label><select id="csv-separator" v-model="separator"><option value=",">Запятая</option><option value=";">Точка с запятой</option><option :value="'\t'">Табуляция</option></select><small>CSV использует заголовки; значения читаются как строки, вложенные объекты записываются как JSON. Открывайте недоверенные CSV в таблицах как текст.</small></div>
 <p v-if="from==='xml'||to==='xml'" class="hint">XML: атрибуты обозначаются @, текст — #text, повторяющиеся элементы — массивами. Типы и порядок смешанного содержимого могут не сохраниться.</p>
 </template>
 <p v-if="operation==='schema'||operation==='validate'" class="hint">Подмножество Draft 2020-12: type, properties, required, items, prefixItems, contains, minContains, maxContains, uniqueItems, dependentRequired, dependentSchemas, anyOf, allOf, oneOf, not, if/then/else, enum, const, additionalProperties, multipleOf, minimum, maximum, exclusiveMinimum, exclusiveMaximum, minProperties, maxProperties, propertyNames, minLength, maxLength, minItems, maxItems. Поддерживаются локальные $ref, $defs и pattern/patternProperties (Web Worker, лимит 3 секунды). Поддерживаются аннотации default, examples, deprecated, readOnly, writeOnly, title, description, $comment. Внешние ссылки и другие правила отклоняются. Ошибки содержат JSON Pointer (пустой путь — корень).</p>
 <p v-if="operation==='compare'" class="hint">Порядок ключей не учитывается. Массивы сравниваются по индексам. Пути представлены в формате JSON Pointer.</p>
  <p v-if="operation==='jwt'" class="hint">Декодирование JWT не проверяет подлинность подписи.</p>
  <UrlTimeTools v-if="operation==='url'||operation==='timestamp'" :mode="operation"/>
  <OpenApiViewer v-else-if="operation==='openapi'"/>
  <CronBuilder v-else-if="operation==='cron'"/>
  <FakeDataGenerator v-else-if="operation==='fake'"/>
  <RegexTester v-else-if="operation==='regex'"/>
  <div v-else class="dev-grid">
   <div class="field"><template v-if="operation!=='uuid'"><label for="dev-input">Исходные данные</label><textarea id="dev-input" v-model="input" rows="12" spellcheck="false" placeholder="Вставьте данные"/><template v-if="operation==='compare'||operation==='validate'"><label for="dev-second">{{operation==='validate'?'JSON Schema':'Второй JSON'}}</label><textarea id="dev-second" v-model="second" rows="8" spellcheck="false"/></template></template><button class="primary" :disabled="busy" @click="run">{{busy?'Обработка…':operation==='uuid'?'Создать UUID':'Выполнить'}}</button><button v-if="operation!=='uuid'" class="secondary" @click="input='';second=''">Очистить</button></div>
   <div class="field"><label for="dev-output">Результат</label><div v-if="operation==='compare' && changes!==null" id="dev-output" role="region" aria-label="Различия JSON">
 <p v-if="!changes.length" role="status">JSON совпадают.</p>
 <template v-else>
 <p role="status">Добавлено: {{counts.added}} · Удалено: {{counts.removed}} · Изменено: {{counts.changed}}</p>
 <label for="diff-filter">Показать</label><select id="diff-filter" v-model="filter"><option value="all">Все различия</option><option value="added">Добавленные</option><option value="removed">Удалённые</option><option value="changed">Изменённые</option></select>
 <div class="diff-list"><article v-for="change in visibleChanges" :key="change.path" class="diff-item"><strong :class="'diff-'+change.kind">{{labels[change.kind]}}</strong><code>{{change.path || '(корень)'}}</code><div v-if="'before' in change" class="diff-removed"><small>Было</small><pre>{{JSON.stringify(change.before,null,2)}}</pre></div><div v-if="'after' in change" class="diff-added"><small>Стало</small><pre>{{JSON.stringify(change.after,null,2)}}</pre></div></article></div>
 <p v-if="!visibleChanges.length">Нет различий выбранного типа.</p>
 </template>
 </div><textarea v-else id="dev-output" :value="output" rows="12" readonly spellcheck="false"/><div class="dev-actions"><button class="secondary" :disabled="!output" @click="copy">Копировать</button><button class="secondary" :disabled="!output" @click="save">Скачать</button></div><small role="status">{{notice}}</small></div>
  </div><p v-if="error" role="alert" class="error-text">{{error}}</p>
 </section>
</template>
<style scoped>
.devlab{display:grid;gap:20px}.dev-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.dev-grid textarea{resize:vertical;font-family:monospace;min-height:140px}.dev-actions{display:flex;gap:8px;flex-wrap:wrap}@media(max-width:700px){.dev-grid{grid-template-columns:1fr}}
.diff-list{display:grid;gap:8px;max-height:520px;overflow:auto;margin-top:12px}.diff-item{display:grid;gap:6px;border:1px solid var(--line);border-radius:8px;padding:10px;min-width:0}.diff-item code,.diff-item pre{overflow-wrap:anywhere;white-space:pre-wrap}.diff-item pre{margin:4px 0}.diff-added{color:var(--green);background:var(--green-bg);padding:6px;border-radius:4px}.diff-removed{color:var(--red);background:var(--red-bg);padding:6px;border-radius:4px}.diff-changed{color:var(--accent)}
</style>
