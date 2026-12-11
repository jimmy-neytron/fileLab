// Loaded before the Telegram SDK and Vue. No secrets or remote requests.
(() => {
  const splash = document.getElementById('filelab-launch');
  const app = document.getElementById('app');
  if (!splash || !app) return;
  const status = document.getElementById('filelab-launch-status');
  const retry = document.getElementById('filelab-launch-retry');
  let mounted = false, finished = false, wait;
  try {
    const saved = JSON.parse(localStorage.getItem('filelab:theme') || 'null');
    if (saved === 'dark' || saved === 'light') document.documentElement.dataset.theme = saved;
  } catch { /* storage can be disabled in WebViews */ }
  app.inert = true;
  const stalled = setTimeout(() => {
    if (mounted || finished) return;
    splash.setAttribute('data-stalled', '');
    if (status) status.textContent = 'Не удалось открыть FileLab. Повторите загрузку.';
    if (retry) retry.hidden = false;
  }, 14000);
  retry?.addEventListener('click', () => location.reload());
  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(stalled); clearTimeout(wait);
    splash.setAttribute('data-finished', '');
    splash.setAttribute('aria-hidden', 'true');
    app.inert = false;
    setTimeout(() => splash.remove(), 320);
  }
  document.addEventListener('filelab:mounted', (event) => {
    if (finished || mounted) return;
    mounted = true; clearTimeout(stalled);
    if (event.detail?.telegram && !event.detail?.ready) {
      splash.removeAttribute('data-stalled');
      if (retry) retry.hidden = true;
      if (status) status.textContent = 'Подключаем ваш аккаунт…';
      // The UI can remain useful even when the network is slow.
      wait = setTimeout(finish, 8000);
    } else finish();
  });
  document.addEventListener('filelab:account-ready', finish);
})();
