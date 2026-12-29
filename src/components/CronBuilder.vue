<script setup lang="ts">
import {ref,computed,watch,onBeforeUnmount} from 'vue';
import {cronLabels,cronPresets,explainCron} from '../core/cron';
const expression=ref('*/5 * * * *'),zone=ref(Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC');
const fields=computed(()=>expression.value.trim().split(/\s+/));
const description=computed(()=>{try{return {text:explainCron(expression.value),error:''};}catch(e){return {text:'',error:e instanceof Error?e.message:String(e)};}});
const dates=ref<string[]>([]),error=ref(''),busy=ref(false),notice=ref('');
let worker:Worker|null=null,timer:ReturnType<typeof setTimeout>|undefined;
function stop(){worker?.terminate();worker=null;clearTimeout(timer);busy.value=false;}
watch([expression,zone],()=>{stop();dates.value=[];error.value='';notice.value='';},{flush:'sync'});
onBeforeUnmount(stop);
function setField(index:number,value:string){const parts=Array.from({length:5},(_,i)=>fields.value[i]||'*');parts[index]=value;expression.value=parts.join(' ');}
function run(){stop();dates.value=[];error.value='';try{const current=new Worker(new URL('../core/cron.worker.ts',import.meta.url),{type:'module'});worker=current;busy.value=true;current.onmessage=e=>{if(worker!==current)return;dates.value=e.data.dates??[];error.value=e.data.error??'';if(!error.value&&dates.value.length<5)notice.value='В пределах 366 дней найдено менее пяти запусков';stop();};current.onerror=()=>{error.value='Ошибка расчёта';stop();};timer=setTimeout(()=>{error.value='Превышен лимит расчёта (15 секунд)';stop();},15000);current.postMessage({expression:expression.value,zone:zone.value,after:new Date().toISOString()});}catch(e){error.value=String(e);stop();}}
function local(date:string){try{return new Intl.DateTimeFormat('ru-RU',{timeZone:zone.value,dateStyle:'medium',timeStyle:'long'}).format(new Date(date));}catch{return date;}}
async function copy(){try{await navigator.clipboard.writeText(expression.value);notice.value='Скопировано';}catch{notice.value='Не удалось скопировать';}}
</script>
<template>
 <div class="cron-workspace">
 <div class="field"><label for="cron-expression">CRON-выражение</label><input id="cron-expression" v-model="expression" spellcheck="false"/></div>
 <div class="cron-fields"><div v-for="(label,index) in cronLabels" :key="label" class="field"><label :for="'cron-'+index">{{label}}</label><input :id="'cron-'+index" :value="fields[index]||''" @change="setField(index,($event.target as HTMLInputElement).value)"/></div></div>
 <div class="cron-actions"><button v-for="preset in cronPresets" :key="preset[1]" class="secondary" @click="expression=preset[1]">{{preset[0]}}</button></div>
 <p v-if="description.error" role="alert">{{description.error}}</p><p v-else>{{description.text}}</p>
 <div class="field"><label for="cron-zone">Часовой пояс IANA</label><input id="cron-zone" v-model="zone" list="cron-zones"/><datalist id="cron-zones"><option v-for="item in ['UTC','Europe/Moscow','Europe/London','Europe/Berlin','Asia/Tokyo','America/New_York']" :key="item" :value="item"/></datalist></div>
 <div class="cron-actions"><button class="primary" :disabled="!!description.error||busy" @click="run">Ближайшие 5 запусков</button><button class="secondary" :disabled="!busy" @click="stop">Отменить</button><button class="secondary" :disabled="!!description.error" @click="copy">Копировать CRON</button></div>
 <p v-if="busy" role="status">Расчёт…</p><p v-if="error" role="alert">{{error}}</p><p role="status">{{notice}}</p>
 <ol><li v-for="date in dates" :key="date">{{local(date)}} <small>({{date}} UTC)</small></li></ol>
 <small>Пять числовых полей, списки, диапазоны и шаги. Поиск до 366 дней. При переводе часов пропущенные минуты не запускаются, повторяющиеся учитываются дважды. Поведение конкретного планировщика может отличаться.</small>
 </div>
</template>
<style scoped>
.cron-workspace{display:grid;gap:16px}.cron-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px}.cron-actions{display:flex;gap:8px;flex-wrap:wrap}.cron-workspace li{margin:8px 0;overflow-wrap:anywhere}
</style>
