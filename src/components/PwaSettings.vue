<script setup lang="ts">
import { Download, CheckCircle2, HardDrive, RefreshCw } from 'lucide-vue-next';
import type { usePwa } from '../core/use-pwa';

defineProps<{ pwa: ReturnType<typeof usePwa> }>();
</script>

<template>
  <section v-if="pwa.status.value !== 'unavailable'" class="panel">
    <div class="section-heading">
      <div><h2>Приложение на устройстве</h2><p>Установка и работа без интернета</p></div>
      <HardDrive :size="23"/>
    </div>
    <p v-if="pwa.status.value === 'preparing'" role="status">Загружаем инструменты для офлайн-работы… Оставьте FileLab открытым.</p>
    <p v-else-if="pwa.status.value === 'ready'" role="status"><CheckCircle2 :size="16"/> Готово к работе без интернета</p>
    <template v-else>
      <p role="status">Офлайн-ресурсы ещё не готовы. Подключитесь к интернету и повторите загрузку.</p>
      <button class="secondary" :disabled="!pwa.online.value" @click="pwa.prepare(true)"><RefreshCw :size="16"/>Повторить загрузку</button>
    </template>
    <p v-if="pwa.updateReady.value">Обновление загружено. Закройте все окна FileLab и откройте приложение снова.</p>
    <p v-if="pwa.installed.value">FileLab установлен на устройстве.</p>
    <button v-else-if="pwa.canInstall.value" class="primary" @click="pwa.install"><Download :size="17"/>Установить FileLab</button>
    <p v-else-if="pwa.status.value === 'ready'">Для установки воспользуйтесь меню браузера или значком установки в адресной строке.</p>
  </section>
</template>
