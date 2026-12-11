<script setup lang="ts">
import { Check } from 'lucide-vue-next';
withDefaults(defineProps<{modelValue:boolean;disabled?:boolean;description?:string}>(),{disabled:false,description:''});
const emit=defineEmits<{'update:modelValue':[value:boolean]}>();
</script>
<template>
 <label class="ui-checkbox check" :class="{'is-disabled':disabled}">
  <input type="checkbox" :checked="modelValue" :disabled="disabled" @change="emit('update:modelValue',($event.target as HTMLInputElement).checked)"/>
  <span class="checkbox-mark" aria-hidden="true"><Check :size="15" :stroke-width="3"/></span>
  <span class="checkbox-copy"><span><slot/></span><small v-if="description">{{description}}</small></span>
 </label>
</template>
<style scoped>
.ui-checkbox{position:relative;display:flex;align-items:flex-start;gap:11px;cursor:pointer;min-height:44px;padding:10px 8px;border-radius:9px;font-size:13px;line-height:1.5;transition:background .15s ease;color:var(--text)}
.ui-checkbox:hover:not(.is-disabled){background:var(--subtle)}
.ui-checkbox input{position:absolute;opacity:0;width:1px;height:1px;padding:0;margin:0}
.checkbox-mark{width:21px;height:21px;flex:0 0 21px;display:grid;place-items:center;border:1.5px solid var(--muted);background:var(--input);border-radius:6px;color:white;transition:background .16s,border-color .16s,box-shadow .16s}
.checkbox-mark svg{opacity:0;transform:scale(.6);transition:opacity .14s,transform .18s}
input:checked+.checkbox-mark{background:var(--accent);border-color:var(--accent)}
input:checked+.checkbox-mark svg{opacity:1;transform:scale(1)}
input:focus-visible+.checkbox-mark{outline:2px solid var(--accent);outline-offset:3px}
.checkbox-copy{display:grid;gap:3px;min-width:0;padding-top:1px}.checkbox-copy small{color:var(--muted);line-height:1.4}
.is-disabled{opacity:.55;cursor:not-allowed}
@media(prefers-reduced-motion:reduce){.ui-checkbox,.checkbox-mark,.checkbox-mark svg{transition:none}}
@media(forced-colors:active){.checkbox-mark{border-color:ButtonText}input:checked+.checkbox-mark{background:Highlight;color:HighlightText}input:focus-visible+.checkbox-mark{outline-color:Highlight}}
</style>
