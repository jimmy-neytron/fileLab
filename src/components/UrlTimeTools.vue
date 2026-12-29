<script setup lang="ts">
import {ref,computed,watch} from 'vue';
import {transformUrlText,inspectUrl,updateQuery,fromTimestamp,fromIsoDate,type QueryPair,type TimestampUnit} from '../core/url-time';
const props=defineProps<{mode:'url'|'timestamp'}>();
const url=ref('https://example.test/search?q=hello'),pairs=ref<(QueryPair&{id:number})[]>([]),base=ref(''),parts=ref<ReturnType<typeof inspectUrl>|null>(null);
let nextId=0;
const text=ref(''),encoding=ref<'encode'|'decode'>('encode'),form=ref(false);
const direction=ref<'timestamp'|'date'>('timestamp'),unit=ref<TimestampUnit>('seconds'),timestamp=ref('0'),date=ref('1970-01-01T00:00:00Z'),zone=ref('UTC');
const notice=ref(''),error=ref('');
function parse(){try{parts.value=inspectUrl(url.value);base.value=url.value;pairs.value=parts.value.query.map(p=>({...p,id:nextId++}));error.value='';}catch(e){error.value=String(e);parts.value=null;base.value='';pairs.value=[];}}
watch(url,()=>{parts.value=null;base.value='';pairs.value=[];error.value='';});
watch(()=>props.mode,()=>{notice.value='';error.value='';});
const edited=computed(()=>base.value?updateQuery(base.value,pairs.value):'');
const encoded=computed(()=>{try{return {value:transformUrlText(text.value,encoding.value,form.value),error:''};}catch(e){return {value:'',error:String(e)};}});
const time=computed(()=>{try{return {value:direction.value==='timestamp'?fromTimestamp(timestamp.value,unit.value,zone.value):fromIsoDate(date.value,zone.value),error:''};}catch(e){return {value:null,error:String(e)};}});
function now(){const ms=Date.now();timestamp.value=String(unit.value==='seconds'?ms/1000:ms);date.value=new Date(ms).toISOString();}
async function copy(value:string){try{await navigator.clipboard.writeText(value);notice.value='Скопировано';}catch{notice.value='Не удалось скопировать';}}
</script>
<template>
 <div class="ut-workspace">
 <template v-if="mode==='url'">
 <h3>URL Encoder / Decoder</h3>
 <div class="ut-row"><select v-model="encoding" aria-label="Операция"><option value="encode">Кодировать</option><option value="decode">Декодировать</option></select><label><input v-model="form" type="checkbox"/> Пробел как + (form)</label></div>
 <textarea v-model="text" aria-label="Исходный текст" rows="4" spellcheck="false"/><p v-if="encoded.error" role="alert">{{encoded.error}}</p><textarea :value="encoded.value" aria-label="Результат кодирования" readonly rows="4"/><button class="secondary" :disabled="!!encoded.error" @click="copy(encoded.value)">Копировать результат</button>
 <h3>Разбор URL и query-параметры</h3>
 <input v-model="url" aria-label="URL" spellcheck="false"/><button class="primary" @click="parse">Разобрать URL</button><p v-if="error" role="alert">{{error}}</p>
 <template v-if="parts">
 <dl><template v-for="key in ['protocol','hostname','port','pathname','hash'] as const" :key="key"><dt>{{key}}</dt><dd>{{parts[key]||'—'}}</dd></template></dl>
 <div v-for="(pair,index) in pairs" :key="pair.id" class="ut-query"><input v-model="pair.key" :aria-label="'Ключ '+(index+1)"/><input v-model="pair.value" :aria-label="'Значение '+(index+1)"/><button class="secondary" @click="pairs.splice(index,1)">Удалить</button></div>
 <button class="secondary" @click="pairs.push({id:nextId++,key:'',value:''})">Добавить параметр</button>
 <textarea :value="edited" readonly aria-label="Итоговый URL" rows="3"/><button class="secondary" @click="copy(edited)">Копировать URL</button>
 </template>
 <small>URL не открывается и не отправляется по сети. При изменении query выполняется нормализация кодирования.</small>
 </template>
 <template v-else>
 <h3>Unix Timestamp</h3>
 <select v-model="direction" aria-label="Направление"><option value="timestamp">Timestamp → дата</option><option value="date">Дата → Timestamp</option></select>
 <template v-if="direction==='timestamp'"><input v-model="timestamp" aria-label="Unix Timestamp" inputmode="decimal"/><select v-model="unit" aria-label="Единица"><option value="seconds">Секунды</option><option value="milliseconds">Миллисекунды</option></select></template>
 <template v-else><input v-model="date" aria-label="Дата ISO 8601" placeholder="2025-01-01T12:00:00+03:00"/><small>Укажите Z или явное смещение UTC.</small></template>
 <label for="ut-zone">Часовой пояс отображения</label><input id="ut-zone" v-model="zone" list="ut-zones"/><datalist id="ut-zones"><option v-for="z in ['UTC','Europe/Moscow','Europe/London','America/New_York','Asia/Tokyo']" :key="z" :value="z"/></datalist>
 <button class="secondary" @click="now">Текущее время</button>
 <p v-if="time.error" role="alert">{{time.error}}</p>
 <template v-if="time.value"><div v-for="(value,key) in time.value" :key="key" class="ut-result"><div><small>{{key}}</small><div>{{value}}</div></div><button class="secondary" @click="copy(String(value))">Копировать</button></div></template>
 </template>
 <p role="status">{{notice}}</p>
 </div>
</template>
<style scoped>
.ut-workspace{display:grid;gap:12px;min-width:0}.ut-row,.ut-result{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.ut-result{justify-content:space-between;border-bottom:1px solid var(--line);padding:8px 0;overflow-wrap:anywhere}.ut-query{display:grid;grid-template-columns:1fr 1fr auto;gap:8px}.ut-workspace dd{overflow-wrap:anywhere}.ut-workspace textarea{resize:vertical;font-family:monospace}@media(max-width:600px){.ut-query{grid-template-columns:1fr}}
</style>
