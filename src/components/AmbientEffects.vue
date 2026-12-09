<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { mountSnow } from '../core/snow-field';

defineProps<{ winter: boolean }>();
const canvas = ref<HTMLCanvasElement | null>(null);
const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduced = ref(preference.matches);
function updatePreference() { reduced.value = preference.matches; }
// The canvas is removed when snow is disabled; stop frames and listeners immediately.
watch(canvas, (element, _previous, onCleanup) => {
  if (element) onCleanup(mountSnow(element));
}, { flush: 'post' });
onMounted(() => preference.addEventListener('change', updatePreference));
onBeforeUnmount(() => preference.removeEventListener('change', updatePreference));
</script>

<template>
  <Teleport to="body">
    <div v-if="!reduced && winter" class="ambient-effects" aria-hidden="true">
      <canvas ref="canvas" class="snow-field" />
    </div>
  </Teleport>
</template>
