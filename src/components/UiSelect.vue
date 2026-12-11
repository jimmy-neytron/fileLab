<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { Check, ChevronDown } from 'lucide-vue-next';

type SelectOption = { value: number; label: string };
const props = defineProps<{ id: string; modelValue: number; options: readonly SelectOption[]; disabled?: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: number] }>();
const root = ref<HTMLElement>();
const trigger = ref<HTMLButtonElement>();
const list = ref<HTMLElement>();
const open = ref(false);
const above = ref(false);
const active = ref(0);
const selected = computed(() => props.options.find(option => option.value === props.modelValue));
const activeId = computed(() => `${props.id}-option-${active.value}`);
const selectedIndex = () => Math.max(0, props.options.findIndex(option => option.value === props.modelValue));
function scrollActive() { void nextTick(() => list.value?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })); }
function close() { open.value = false; }
function show() {
  if (props.disabled || !props.options.length) return;
  active.value = selectedIndex();
  const rect = trigger.value?.getBoundingClientRect();
  above.value = !!rect && window.innerHeight - rect.bottom < Math.min(240, props.options.length * 37 + 12) && rect.top > window.innerHeight - rect.bottom;
  open.value = true;
  scrollActive();
}
function choose(index: number) {
  const option = props.options[index];
  if (!option) return;
  emit('update:modelValue', option.value);
  close();
  trigger.value?.focus();
}
function onKey(event: KeyboardEvent) {
  if (event.key === 'Tab') { close(); return; }
  if (event.key === 'Escape' && open.value) { event.preventDefault(); event.stopPropagation(); close(); return; }
  if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
    event.preventDefault();
    if (!open.value) { show(); return; }
    if (event.key === 'Home') active.value = 0;
    else if (event.key === 'End') active.value = props.options.length - 1;
    else active.value = Math.max(0, Math.min(props.options.length - 1, active.value + (event.key === 'ArrowDown' ? 1 : -1)));
    scrollActive();
    return;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (open.value) choose(active.value); else show();
  }
}
function outside(event: PointerEvent) { if (!root.value?.contains(event.target as Node)) close(); }
function focusOutside(event: FocusEvent) { if (!root.value?.contains(event.target as Node)) close(); }
onMounted(() => { document.addEventListener('pointerdown', outside); document.addEventListener('focusin', focusOutside); });
onBeforeUnmount(() => { document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', focusOutside); });
watch(() => props.modelValue, () => { if (open.value) active.value = selectedIndex(); });
</script>

<template>
  <div ref="root" class="ui-select" :class="{ 'is-open': open, 'opens-up': above }">
    <button :id="id" ref="trigger" type="button" :disabled="disabled" class="ui-select-trigger" role="combobox"
      aria-haspopup="listbox" :aria-labelledby="`${id}-label`" :aria-expanded="open" :aria-controls="open ? `${id}-list` : undefined"
      :aria-activedescendant="open ? activeId : undefined" @click="open ? close() : show()" @keydown="onKey">
      <span>{{ selected?.label ?? 'Выберите значение' }}</span><ChevronDown :size="16" class="ui-select-chevron" />
    </button>
    <div v-if="open" :id="`${id}-list`" ref="list" role="listbox" :aria-labelledby="`${id}-label`" class="ui-select-menu">
      <div v-for="(option, index) in options" :id="`${id}-option-${index}`" :key="option.value" role="option"
        :aria-selected="option.value === modelValue" :data-active="index === active" class="ui-select-option"
        @pointermove="active = index" @mousedown.prevent @click="choose(index)">
        <span>{{ option.label }}</span><Check v-if="option.value === modelValue" :size="15" />
      </div>
    </div>
  </div>
</template>
