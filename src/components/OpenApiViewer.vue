<script setup lang="ts">
import {ref,computed,watch} from 'vue';
import {inspectOpenApi,type ApiDocument,type ApiOperation} from '../core/openapi';
const source=ref(''),query=ref(''),method=ref('all'),error=ref(''),document=ref<ApiDocument|null>(null);
let revision=0;
watch(source,()=>{revision++;document.value=null;error.value='';},{flush:'sync'});
function run(){try{document.value=inspectOpenApi(source.value);error.value='';}catch(e){document.value=null;error.value=e instanceof Error?e.message:String(e);}}
async function load(event:Event){const input=event.target as HTMLInputElement,file=input.files?.[0];input.value='';if(!file)return;const current=++revision;try{if(file.size>4000000)throw Error('Файл превышает 4 МБ');const value=await file.text();if(current!==revision)return;source.value=value;run();}catch(e){if(current===revision)error.value=String(e);}}
const groups=computed(()=>{const result=new Map<string,ApiOperation[]>();const q=query.value.trim().toLowerCase();for(const op of document.value?.operations??[]){if(method.value!=='all'&&op.method!==method.value)continue;if(q&&![op.path,op.method,op.summary,...op.tags].join(' ').toLowerCase().includes(q))continue;for(const tag of new Set(op.tags.length?op.tags:['Без тега'])){const list=result.get(tag)??[];list.push(op);result.set(tag,list);}}return [...result];});
const pretty=(value:unknown)=>JSON.stringify(value,null,2);
const sections=[['parameters','Параметры'],['requestBody','Тело запроса'],['responses','Ответы'],['security','Безопасность']] as const;
</script>
<template>
 <div class="api-workspace">
 <div class="field"><label for="api-file">Импорт JSON/YAML</label><input id="api-file" type="file" accept=".json,.yaml,.yml,application/json" @change="load"/></div>
 <div class="field"><label for="api-source">Спецификация OpenAPI</label><textarea id="api-source" v-model="source" rows="10" spellcheck="false"/></div>
 <button class="primary" @click="run">Открыть спецификацию</button>
 <p v-if="error" role="alert">{{error}}</p>
 <template v-if="document">
 <h2>{{document.title}}</h2><p>OpenAPI {{document.version}} · Операций: {{document.operations.length}}</p>
 <details v-if="document.issues.length" open><summary>Замечания к структуре: {{document.issues.length}}</summary><ul><li v-for="(issue,index) in document.issues" :key="index">{{issue}}</li></ul></details><p v-else>Базовая проверка структуры пройдена.</p>
 <div class="api-filters"><div class="field"><label for="api-query">Поиск</label><input id="api-query" v-model="query" placeholder="Путь, тег, описание"/></div><div class="field"><label for="api-method">HTTP-метод</label><select id="api-method" v-model="method"><option value="all">Все</option><option v-for="m in ['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS','TRACE']" :key="m">{{m}}</option></select></div></div>
 <p v-if="!groups.length">Операции не найдены.</p>
 <section v-for="[tag,operations] in groups" :key="tag"><h3>{{tag}}</h3><details v-for="op in operations" :key="op.method+op.path" class="api-operation"><summary><strong class="api-method">{{op.method}}</strong> <code>{{op.path}}</code> {{op.summary}}</summary><p v-if="op.details.description">{{op.details.description}}</p><template v-for="[key,label] in sections" :key="key"><div v-if="op.details[key]!==undefined"><h4>{{label}}</h4><pre>{{pretty(op.details[key])}}</pre></div></template></details></section>
 <section><h3>Схемы данных ({{Object.keys(document.schemas).length}})</h3><details v-for="(schema,name) in document.schemas" :key="name"><summary>{{name}}</summary><pre>{{pretty(schema)}}</pre></details></section>
 </template>
 <small>Локальный просмотр OpenAPI 3.0/3.1. Проверка структуры не заменяет полную проверку стандарта. Внешние ссылки не загружаются, запросы к API не выполняются.</small>
 </div>
</template>
<style scoped>
.api-workspace{display:grid;gap:16px;min-width:0}.api-filters{display:grid;grid-template-columns:2fr 1fr;gap:12px}.api-operation{border:1px solid var(--line);padding:12px;border-radius:8px;margin:8px 0}.api-workspace summary{cursor:pointer;overflow-wrap:anywhere}.api-method{color:var(--accent)}.api-workspace pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:400px;overflow:auto}.api-workspace textarea{font-family:monospace;resize:vertical}@media(max-width:600px){.api-filters{grid-template-columns:1fr}}
</style>
