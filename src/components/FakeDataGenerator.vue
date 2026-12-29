<script setup lang="ts">
import {ref,watch,computed} from 'vue';
import {generateFakeData,fieldTypes,type FakeField,type FakeLocale} from '../core/fake-data';
import {toCsv} from '../core/data-converter';
import {stringify} from 'yaml';
import {download} from '../core/utils';
const fields=ref<(FakeField&{key:number})[]>([{key:1,name:'id',type:'id'},{key:2,name:'name',type:'firstName'},{key:3,name:'email',type:'email'}]);
let nextKey=4;
const count=ref(10),locale=ref<FakeLocale>('ru'),seed=ref('filelab'),format=ref<'json'|'csv'|'yaml'>('json');
const output=ref(''),error=ref(''),notice=ref('');
const preview=computed(()=>output.value.slice(0,30000));
watch([fields,count,locale,seed,format],()=>{output.value='';error.value='';notice.value='';},{deep:true,flush:'sync'});
function add(){fields.value.push({key:nextKey,name:'field_'+nextKey,type:'text'});nextKey++;}
function run(){try{error.value='';const data=generateFakeData(fields.value,count.value,locale.value,seed.value);output.value=format.value==='csv'?toCsv(data):format.value==='yaml'?stringify(data):JSON.stringify(data,null,2);}catch(e){output.value='';error.value=e instanceof Error?e.message:String(e);}}
async function copy(){try{await navigator.clipboard.writeText(output.value);notice.value='Скопировано';}catch{notice.value='Не удалось скопировать';}}
function save(){download(new Blob([output.value],{type:'text/plain;charset=utf-8'}),'fake-data.'+format.value);}
const cryptoSeed=()=>crypto.randomUUID();
const labels:Record<FakeField['type'],string>={id:'ID по порядку',uuid:'UUID v4',firstName:'Имя',lastName:'Фамилия',email:'Email',phone:'Тестовый телефон',city:'Город',address:'Условный адрес',integer:'Целое число',decimal:'Дробное число',boolean:'Boolean',date:'Дата',text:'Текст',null:'Null'};
</script>
<template>
 <div class="fake-workspace">
 <div class="fake-settings">
 <div class="field"><label for="fake-count">Количество записей</label><input id="fake-count" v-model.number="count" type="number" min="1" max="10000"/></div>
 <div class="field"><label for="fake-locale">Локаль</label><select id="fake-locale" v-model="locale"><option value="ru">Русская</option><option value="en">Английская</option></select></div>
 <div class="field"><label for="fake-seed">Seed</label><input id="fake-seed" v-model="seed"/><button class="secondary" @click="seed=cryptoSeed()">Новый seed</button></div>
 <div class="field"><label for="fake-format">Формат</label><select id="fake-format" v-model="format"><option value="json">JSON</option><option value="csv">CSV</option><option value="yaml">YAML</option></select></div>
 </div>
 <div class="fake-fields"><div v-for="(field,index) in fields" :key="field.key" class="fake-row"><div class="field"><label :for="'fake-name-'+field.key">Имя поля {{index+1}}</label><input :id="'fake-name-'+field.key" v-model="field.name"/></div><div class="field"><label :for="'fake-type-'+field.key">Тип</label><select :id="'fake-type-'+field.key" v-model="field.type"><option v-for="type in fieldTypes" :key="type" :value="type">{{labels[type]}}</option></select></div><button class="secondary" :disabled="fields.length===1" :aria-label="'Удалить поле '+(index+1)" @click="fields.splice(index,1)">Удалить</button></div></div>
 <div class="fake-actions"><button class="secondary" :disabled="fields.length>=50" @click="add">Добавить поле</button><button class="primary" @click="run">Сгенерировать</button></div>
 <p v-if="error" role="alert">{{error}}</p>
 <template v-if="output"><div class="field"><label for="fake-output">Результат</label><textarea id="fake-output" :value="preview" readonly rows="14" spellcheck="false"/><small v-if="output.length>preview.length">Предпросмотр ограничен 30 000 символов. Копирование и скачивание сохраняют весь результат.</small></div><div class="fake-actions"><button class="secondary" @click="copy">Копировать</button><button class="secondary" @click="save">Скачать</button><span role="status">{{notice}}</span></div></template>
 <small>Синтетические данные для тестов. Email использует example.test; телефоны и адреса не предназначены для связи. Seed не является криптографическим ключом.</small>
 </div>
</template>
<style scoped>
.fake-workspace,.fake-fields{display:grid;gap:16px}.fake-settings{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}.fake-row{display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end}.fake-actions{display:flex;flex-wrap:wrap;gap:8px}.fake-workspace textarea{font-family:monospace;resize:vertical}@media(max-width:600px){.fake-row{grid-template-columns:1fr}}
</style>
