if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
let deferredInstall;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferredInstall = e;
  const b = document.getElementById('installBtn');
  if (b) { b.style.display = 'inline-flex'; b.onclick = async () => { deferredInstall.prompt(); await deferredInstall.userChoice; b.style.display = 'none'; }; }
});
