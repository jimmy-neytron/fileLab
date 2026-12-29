<script setup lang="ts">
import { ref, watch } from 'vue';
import { devOperations, runDevTool, type DevOperation } from '../core/dev-tools';
import { download } from '../core/utils';
const operation=ref<DevOperation>('pretty');
const input=ref('');
const second=ref('');
const output=ref('');
const error=ref('');
const notice=ref('');
const busy=ref(false);
let revision=0;
watch([operation,input,second],()=>{revision++;output.value='';error.value='';notice.value='';busy.value=false;},{flush:'sync'});
async function run(){
 const current=++revision;
 busy.value=true;error.value='';notice.value='';output.value='';
 try{const result=await runDevTool(operation.value,input.value,second.value);if(current===revision)output.value=result;}
 catch(e){if(current===revision)error.value=e instanceof Error?e.message:'Не удалось обработать данные';}
 finally{if(current===revision)busy.value=false;}
}
async function copy(){try{await navigator.clipboard.writeText(output.value);notice.value='Скопировано';}catch{notice.value='Не удалось скопировать. Выделите результат вручную.';}}
function save(){download(new Blob([output.value],{type:'text/plain;charset=utf-8'}),'devlab.'+(operation.value==='yaml'?'yaml':['pretty','minify','json','jwt'].includes(operation.value)?'json':'txt'));}
</script>
<template>
 <div class="intro"><div><h1>DevLab</h1><p>Инструменты разработчика. Данные обрабатываются на вашем устройстве.</p></div></div>
 <section class="panel devlab">
  <div class="field"><label for="dev-operation">Операция</label><select id="dev-operation" v-model="operation"><option v-for="item in devOperations" :key="item[0]" :value="item[0]">{{item[1]}}</option></select></div>
  <p v-if="operation==='jwt'" class="hint">Декодирование JWT не проверяет подлинность подписи.</p>
  <div class="dev-grid">
   <div class="field"><template v-if="operation!=='uuid'"><label for="dev-input">Исходные данные</label><textarea id="dev-input" v-model="input" rows="12" spellcheck="false" placeholder="Вставьте данные"/><template v-if="operation==='compare'"><label for="dev-second">Второй JSON</label><textarea id="dev-second" v-model="second" rows="8" spellcheck="false"/></template></template><button class="primary" :disabled="busy" @click="run">{{busy?'Обработка…':operation==='uuid'?'Создать UUID':'Выполнить'}}</button><button v-if="operation!=='uuid'" class="secondary" @click="input='';second=''">Очистить</button></div>
   <div class="field"><label for="dev-output">Результат</label><textarea id="dev-output" :value="output" rows="12" readonly spellcheck="false"/><div class="dev-actions"><button class="secondary" :disabled="!output" @click="copy">Копировать</button><button class="secondary" :disabled="!output" @click="save">Скачать</button></div><small role="status">{{notice}}</small></div>
  </div><p v-if="error" role="alert" class="error-text">{{error}}</p>
 </section>
</template>
<style scoped>
.devlab{display:grid;gap:20px}.dev-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.dev-grid textarea{resize:vertical;font-family:monospace;min-height:140px}.dev-actions{display:flex;gap:8px;flex-wrap:wrap}@media(max-width:700px){.dev-grid{grid-template-columns:1fr}}
</style>
