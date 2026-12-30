import { computed, onMounted, onBeforeUnmount, ref, shallowRef } from 'vue';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type OfflineStatus = 'preparing' | 'ready' | 'error' | 'unavailable';

export function usePwa(enabled: boolean) {
  const online = ref(navigator.onLine);
  const displayMode = matchMedia('(display-mode: standalone)');
  const installed = ref(displayMode.matches);
  const status = ref<OfflineStatus>(enabled && import.meta.env.PROD && !!navigator.serviceWorker ? 'preparing' : 'unavailable');
  const prompt = shallowRef<InstallPrompt>();
  const updateReady = ref(false);
  const canInstall = computed(() => !installed.value && !!prompt.value && status.value === 'ready');
  let registration: ServiceWorkerRegistration | undefined;
  let checkGeneration = 0;
  let disposed = false;

  function capturePrompt(event: Event) {
    event.preventDefault();
    prompt.value = event as InstallPrompt;
  }
  function markInstalled() {
    installed.value = true;
    prompt.value = undefined;
    void navigator.storage?.persist?.().catch(() => {});
  }
  function displayChanged() { if (displayMode.matches) markInstalled(); }

  async function install() {
    const event = prompt.value;
    if (!canInstall.value || !event) return;
    prompt.value = undefined;
    try {
      await event.prompt();
      if ((await event.userChoice).outcome === 'accepted') markInstalled();
    } catch (error) {
      console.warn('[FileLab PWA]', error);
    }
  }

  async function checkReady(worker: ServiceWorker, repair = false) {
    const generation = ++checkGeneration;
    const channel = new MessageChannel();
    const ready = await new Promise<boolean>(resolve => {
      const timeout = setTimeout(() => resolve(false), repair ? 180000 : 3000);
      channel.port1.onmessage = event => {
        clearTimeout(timeout);
        resolve(event.data?.ready === true);
      };
      try {
        worker.postMessage({ type: repair ? 'FILELAB_PREPARE_OFFLINE' : 'FILELAB_OFFLINE_STATUS' }, [channel.port2]);
      } catch {
        clearTimeout(timeout);
        resolve(false);
      }
    });
    channel.port1.close();
    if (!disposed && generation === checkGeneration) status.value = ready ? 'ready' : 'error';
  }

  function inspectWorker() {
    if (!registration || disposed) return;
    updateReady.value = !!registration.waiting;
    if (registration.active) void checkReady(registration.active);
    else if (registration.installing) status.value = 'preparing';
  }
  function watchInstallation() {
    const worker = registration?.installing;
    if (!worker) return;
    if (!registration?.active) status.value = 'preparing';
    worker.addEventListener('statechange', () => {
      if (disposed) return;
      if (worker.state === 'redundant' && !registration?.active) status.value = 'error';
      if (worker.state === 'installed' || worker.state === 'activated') inspectWorker();
    });
  }
  async function prepare(repair = false) {
    if (status.value === 'unavailable' || disposed) return;
    try {
      let existing = !!registration;
      if (!registration) {
        registration = await navigator.serviceWorker.getRegistration();
        existing = !!registration;
        if (!registration) registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
        if (disposed) return;
        if (!registration) { status.value = 'unavailable'; return; }
        registration.addEventListener('updatefound', watchInstallation);
      }
      inspectWorker();
      watchInstallation();
      if (existing && online.value) {
        await registration.update();
        inspectWorker();
      }
      if (repair && registration.active && online.value) {
        status.value = 'preparing';
        await checkReady(registration.active, true);
      }
    } catch (error) {
      console.warn('[FileLab PWA]', error);
      if (!registration?.active) status.value = 'error';
    }
  }
  function connectionChanged() {
    online.value = navigator.onLine;
    if (online.value) void prepare();
  }
  onMounted(() => {
    window.addEventListener('online', connectionChanged);
    window.addEventListener('offline', connectionChanged);
    if (status.value === 'unavailable') return;
    window.addEventListener('beforeinstallprompt', capturePrompt);
    window.addEventListener('appinstalled', markInstalled);
    displayMode.addEventListener('change', displayChanged);
    navigator.serviceWorker.addEventListener('controllerchange', inspectWorker);
    void prepare();
  });
  onBeforeUnmount(() => {
    disposed = true;
    window.removeEventListener('online', connectionChanged);
    window.removeEventListener('offline', connectionChanged);
    window.removeEventListener('beforeinstallprompt', capturePrompt);
    window.removeEventListener('appinstalled', markInstalled);
    displayMode.removeEventListener('change', displayChanged);
    navigator.serviceWorker?.removeEventListener('controllerchange', inspectWorker);
    registration?.removeEventListener('updatefound', watchInstallation);
  });

  return { online, installed, status, canInstall, updateReady, install, prepare };
}
