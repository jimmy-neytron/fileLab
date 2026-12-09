import { nextTick, onBeforeUnmount, ref, shallowRef } from 'vue';

type Point = { x: number; y: number };
type Wave = Point & { id: number; diameter: number };

export function useWorkspaceMotion() {
  const wave = shallowRef<Wave | null>(null);
  const dragging = ref(false);
  let sequence = 0;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let origin: Point | undefined;
  const layoutAnimations = new Map<HTMLElement, Animation>();
  let morphVersion = 0;
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rememberOrigin(event?: MouseEvent) {
    const element = event?.currentTarget;
    if (element instanceof HTMLElement) {
      const rect = element.getBoundingClientRect();
      origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    } else origin = undefined;
  }

  function dropOrigin(event: DragEvent) {
    origin = { x: event.clientX, y: event.clientY };
    dragging.value = false;
  }

  function clearWave() {
    clearTimeout(timeout);
    wave.value = null;
  }

  function accepted() {
    const rect = document.querySelector('.dropzone')?.getBoundingClientRect();
    const point = origin ?? (rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 });
    origin = undefined;
    clearWave();
    if (reduced()) return;
    const x = Math.min(innerWidth, Math.max(0, point.x));
    const y = Math.min(innerHeight, Math.max(0, point.y));
    const diameter = Math.ceil(2.12 * Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
    const id = ++sequence;
    wave.value = { id, x, y, diameter };
    timeout = setTimeout(() => { if (wave.value?.id === id) clearWave(); }, 1100);
  }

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
    clearWave();
    layoutAnimations.forEach(animation => animation.cancel());
    layoutAnimations.clear();
  };
  preference.addEventListener('change', onPreference);
  onBeforeUnmount(() => {
    preference.removeEventListener('change', onPreference);
    ++morphVersion;
    clearWave();
    layoutAnimations.forEach(animation => animation.cancel());
    layoutAnimations.clear();
  });
  return { wave, dragging, rememberOrigin, dropOrigin, accepted, dragOver, dragLeave, reduced, morphZone };
}
