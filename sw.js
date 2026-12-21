const CACHE = 'life-shape-v1';
const CORE = ['./','index.html','auth.html','studio.html','manifest.webmanifest',
'css/base.css','css/theme.css','css/landing.css','css/auth.css','css/navbar.css','css/studio.css',
'js/core/config.js','js/core/theme.js','js/core/router.js','js/core/utils.js','js/core/pwa.js',
'js/auth/auth.js','js/auth/session.js',
'js/engine/camera.js','js/engine/world.js','js/engine/renderer.js','js/engine/physics.js','js/engine/matter-states.js','js/engine/interactions.js',
'js/objects/object-model.js','js/objects/shapes.js','js/objects/shape-editor.js','js/objects/subdivide.js',
'js/characters/rig.js','js/characters/animator.js','js/characters/rules.js','js/characters/npc.js',
'js/recording/recorder.js','js/recording/aspect-ratios.js','js/recording/export.js',
'js/ui/toolbar.js','js/ui/properties-panel.js','js/ui/color-picker.js','js/ui/navbar.js','js/ui/landing-demo.js','js/ui/studio-boot.js',
'assets/icons/icon-192.png','assets/icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;               // auth POSTs always go to the network
  if (r.url.includes('script.google.com')) return;
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
    return res;
  }).catch(() => r.mode === 'navigate' ? caches.match('index.html') : undefined)));
});
