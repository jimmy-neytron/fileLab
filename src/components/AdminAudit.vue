<script setup lang="ts">
import {onMounted,ref} from 'vue';
import {api,friendly} from '../core/telegram';
type Entry={id:number;actor:string;action:string;details:Record<string,unknown>;created_at:string};
const rows=ref<Entry[]>([]),busy=ref(false),error=ref('');
const labels:Record<string,string>={'refund-requested':'Запрошен возврат','refund-confirmed':'Подтверждён возврат','admin-refund':'Возврат (ранее)','admin-plan':'Изменён тариф','admin-grant':'Изменён подарочный доступ','admin-promo':'Создан промокод','admin-announcement':'Изменено объявление'};
async function load(){if(busy.value)return;busy.value=true;error.value='';try{rows.value=(await api<{rows:Entry[]}>('billing',{action:'admin-audit'},true)).rows;}catch(e){error.value=friendly(e);}finally{busy.value=false;}}
onMounted(load);defineExpose({load});
</script>
<template><section class="panel payment-panel"><div class="payment-heading"><h2>Журнал действий</h2><button class="secondary compact" :disabled="busy" @click="load">Обновить</button></div><p v-if="error" role="alert">{{error}}</p><p v-else-if="!rows.length">{{busy?'Загружаем…':'Действий пока нет.'}}</p><details v-for="entry in rows" :key="entry.id" class="audit-row"><summary><b>{{labels[entry.action]||entry.action}}</b><small>{{new Date(entry.created_at).toLocaleString('ru-RU')}}</small></summary><small>Администратор: {{entry.actor}}</small><div v-for="(value,key) in entry.details" :key="key"><small>{{key}}: {{value}}</small></div></details><small>Последние 50 действий.</small></section></template>
