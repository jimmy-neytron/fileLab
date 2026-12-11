import { nextTick, onBeforeUnmount, ref } from 'vue';

export function useWorkspaceMotion() {
  const dragging = ref(false);
  const layoutAnimations = new Map<HTMLElement, Animation>();
  let morphVersion = 0;
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function dragOver(event: DragEvent) {
    if (event.dataTransfer && Array.from(event.dataTransfer.types).includes('Files')) {
      event.dataTransfer.dropEffect = 'copy';
      dragging.value = true;
    }
  }

  function dragLeave(event: DragEvent) {
    if (event.currentTarget instanceof Node && event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
    dragging.value = false;
  }

  // FLIP: preserve the visual positions of the same controls during reflow.
  async function morphZone(zone?: HTMLElement) {
    const version = ++morphVersion;
    if (!zone || reduced() || typeof zone.animate !== 'function') return;
    const elements = [...zone.querySelectorAll<HTMLElement>('.drop-copy, button, .upload-icon')];
    const before = elements.map(element => element.getBoundingClientRect());
    await nextTick();
    if (version !== morphVersion || !zone.isConnected || reduced()) return;
    elements.forEach((element, index) => {
      layoutAnimations.get(element)?.cancel();
      if (!element.isConnected) return;
      const after = element.getBoundingClientRect();
      const dx = before[index].left - after.left;
      const dy = before[index].top - after.top;
      if (Math.abs(dx) + Math.abs(dy) < 2) return;
      const animation = element.animate([
        { translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }
      ], { duration: 420, easing: 'cubic-bezier(.2,.75,.2,1)' });
      layoutAnimations.set(element, animation);
      const forget = () => { if (layoutAnimations.get(element) === animation) layoutAnimations.delete(element); };
      animation.onfinish = forget;
      animation.oncancel = forget;
    });
  }

  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onPreference = () => {
    if (!preference.matches) return;
    ++morphVersion;
    layoutAnimations.forEach(animation => animation.cancel());
    layoutAnimations.clear();
  };
  preference.addEventListener('change', onPreference);
  onBeforeUnmount(() => {
    preference.removeEventListener('change', onPreference);
    ++morphVersion;
    layoutAnimations.forEach(animation => animation.cancel());
    layoutAnimations.clear();
  });
  return { dragging, dragOver, dragLeave, reduced, morphZone };
}
