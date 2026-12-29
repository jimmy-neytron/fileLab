<script setup lang="ts">
import {computed,ref,watch,onBeforeUnmount} from 'vue';
import type {RegexResult} from '../core/regex-tools';
const pattern=ref(''),flags=ref('g'),text=ref(''),replacement=ref('');
const result=ref<RegexResult|null>(null),error=ref(''),busy=ref(false);
let worker:Worker|null=null,timer:ReturnType<typeof setTimeout>|undefined,debounce:ReturnType<typeof setTimeout>|undefined;
function stop(){worker?.terminate();worker=null;clearTimeout(timer);clearTimeout(debounce);busy.value=false;}
function run(){
 stop();result.value=null;error.value='';
 try{
 const current=new Worker(new URL('../core/regex.worker.ts',import.meta.url),{type:'module'});
 worker=current;busy.value=true;
 current.onmessage=(event)=>{if(worker!==current)return;if(event.data.ok)result.value=event.data.result;else error.value=event.data.error;stop();};
 current.onerror=()=>{if(worker===current){error.value='Ошибка выполнения регулярного выражения';stop();}};
 timer=setTimeout(()=>{if(worker===current){error.value='Превышен лимит времени (2 секунды). Упростите выражение.';stop();}},2000);
 current.postMessage({pattern:pattern.value,flags:flags.value,text:text.value,replacement:replacement.value});
 }catch(e){error.value=e instanceof Error?e.message:String(e);stop();}
}
watch([pattern,flags,text,replacement],()=>{stop();result.value=null;error.value='';debounce=setTimeout(run,350);},{flush:'sync'});
onBeforeUnmount(stop);
const segments=computed(()=>{const parts:{value:string;hit:boolean;empty?:boolean}[]=[];let cursor=0;for(const m of result.value?.matches??[]){if(m.start>cursor)parts.push({value:text.value.slice(cursor,m.start),hit:false});parts.push({value:m.value||'│',hit:true,empty:m.start===m.end});cursor=m.end;}if(cursor<text.value.length)parts.push({value:text.value.slice(cursor),hit:false});return parts;});
function toggle(flag:string,checked:boolean){flags.value=checked?flags.value+flag:flags.value.replace(flag,'');}
async function copy(){try{await navigator.clipboard.writeText(result.value?.replaced??'');}catch{error.value='Не удалось скопировать результат';}}
</script>
<template>
 <div class="regex-workspace">
 <div class="field"><label for="regex-pattern">Регулярное выражение</label><input id="regex-pattern" v-model="pattern" spellcheck="false" placeholder="(\\w+)"/></div>
 <fieldset class="regex-flags"><legend>Флаги JavaScript</legend><label v-for="flag in ['g','i','m','s','u','v','y','d']" :key="flag"><input type="checkbox" :checked="flags.includes(flag)" @change="toggle(flag,($event.target as HTMLInputElement).checked)"/> {{flag}}</label></fieldset>
 <div class="field"><label for="regex-text">Тестовый текст</label><textarea id="regex-text" v-model="text" rows="8" spellcheck="false"/></div>
 <div class="field"><label for="regex-replacement">Замена (с поддержкой $1, $&amp;, именованных групп)</label><input id="regex-replacement" v-model="replacement" spellcheck="false"/></div>
 <div class="regex-flags"><button class="primary" @click="run">Проверить</button><button class="secondary" :disabled="!busy" @click="stop">Отменить</button><span role="status">{{busy?'Выполняется…':''}}</span></div>
 <p v-if="error" role="alert">{{error}}</p>
 <template v-if="result">
 <p role="status">Совпадений: {{result.matches.length}}{{result.truncated?' (показаны первые 1000)':''}}</p>
 <pre class="regex-preview"><template v-for="(part,index) in segments" :key="index"><mark v-if="part.hit" :title="part.empty?'Совпадение нулевой длины':undefined">{{part.value}}</mark><template v-else>{{part.value}}</template></template></pre>
 <div class="regex-matches"><details v-for="(match,index) in result.matches" :key="index"><summary>{{index+1}}. {{match.start}}–{{match.end}}: {{match.value||'(пустое совпадение)'}}</summary><pre>{{JSON.stringify({groups:match.groups,named:match.named},null,2)}}</pre></details></div>
 <div class="field"><label for="regex-result">Результат замены</label><textarea id="regex-result" :value="result.replaced" readonly rows="6"/><button class="secondary" @click="copy">Копировать</button></div>
 </template>
 <small>Лимит: 200 000 символов текста, 1000 отображаемых совпадений. Выполнение локально в Web Worker.</small>
 </div>
</template>
<style scoped>
.regex-workspace{display:grid;gap:16px;min-width:0}.regex-flags{display:flex;flex-wrap:wrap;gap:12px;align-items:center}.regex-preview,.regex-matches pre{white-space:pre-wrap;overflow-wrap:anywhere}.regex-preview{border:1px solid var(--line);padding:12px;border-radius:8px;max-height:300px;overflow:auto}.regex-preview mark{background:#00dc82;color:#09090b;border-radius:2px}.regex-matches{max-height:320px;overflow:auto}.regex-matches details{padding:6px 0}.regex-matches summary{overflow-wrap:anywhere;cursor:pointer}
</style>
