if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // ask the browser not to wipe saved data
const isStandalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
let deferredInstall;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredInstall = e;
  const b = document.getElementById('installBtn');
  if (b && !isStandalone) { b.style.display = 'inline-flex'; b.onclick = async () => { deferredInstall.prompt(); await deferredInstall.userChoice; b.style.display = 'none'; }; }
});
window.addEventListener('appinstalled', () => { const b = document.getElementById('installBtn'); if (b) b.style.display = 'none'; });
