<script setup lang="ts">
import { computed, ref } from 'vue';
import { textOperations, transformText, textStats, type TextOperation } from '../core/text-tools';
import { download } from '../core/utils';
const input = ref('');
const operation = ref<TextOperation>('unique');
const search = ref('');
const replacement = ref('');
const notice = ref('');
const output = computed(() => transformText(input.value, operation.value, search.value, replacement.value));
const stats = computed(() => textStats(input.value));
async function copy() {
 try { await navigator.clipboard.writeText(output.value); notice.value = 'Результат скопирован'; }
 catch { notice.value = 'Не удалось скопировать. Выделите результат вручную.'; }
}
function save() { download(new Blob([output.value], {type:'text/plain;charset=utf-8'}), 'textlab.txt'); }
</script>
<template>
 <div class="intro"><div><h1>TextLab</h1><p>Обработка текста без отправки на сервер.</p></div></div>
 <section class="panel textlab">
  <div class="field"><label for="text-operation">Операция</label><select id="text-operation" v-model="operation"><option v-for="item in textOperations" :key="item.id" :value="item.id">{{item.label}}</option></select></div>
  <div v-if="operation==='replace'" class="textlab-grid"><div class="field"><label for="text-search">Найти</label><input id="text-search" v-model="search"/></div><div class="field"><label for="text-replacement">Заменить на</label><input id="text-replacement" v-model="replacement"/></div></div>
  <div class="textlab-grid">
   <div class="field"><label for="text-input">Исходный текст</label><textarea id="text-input" v-model="input" rows="12" placeholder="Вставьте текст"/><small>{{stats.characters}} символов · {{stats.words}} слов · {{stats.lines}} строк</small><button class="secondary" @click="input='';notice=''">Очистить</button></div>
   <div class="field"><label for="text-output">Результат</label><textarea id="text-output" :value="output" rows="12" readonly/><div class="textlab-actions"><button class="primary" :disabled="!input" @click="copy">Копировать</button><button class="secondary" :disabled="!input" @click="save">Скачать TXT</button></div><small role="status">{{notice}}</small></div>
  </div>
 </section>
</template>
<style scoped>
.textlab{display:grid;gap:20px}.textlab-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.textlab textarea{resize:vertical;min-height:200px;font-family:monospace}.textlab-actions{display:flex;gap:8px;flex-wrap:wrap}@media(max-width:700px){.textlab-grid{grid-template-columns:1fr}}
</style>
