const CACHE = 'life-shape-v49';
const CORE = ['./','index.html','auth.html','studio.html','manifest.webmanifest',
'css/base.css','css/theme.css','css/landing.css','css/auth.css','css/navbar.css','css/studio.css',
'js/ui/earth.js','js/ui/industry.js','js/ui/rail.js','js/core/config.js','js/core/theme.js','js/core/router.js','js/core/utils.js','js/core/pwa.js','js/core/storage.js','js/core/project.js',
'js/auth/auth.js','js/auth/session.js',
'js/engine/camera.js','js/engine/elements.js','js/engine/particles.js','js/engine/deform.js','js/engine/world.js','js/engine/renderer.js','js/engine/physics.js','js/engine/matter-states.js','js/engine/interactions.js',
'js/objects/object-model.js','js/objects/joints.js','js/ui/maker.js','js/objects/shapes.js','js/objects/vehicles.js','js/objects/shape-editor.js','js/objects/subdivide.js',
'js/characters/rig.js','js/characters/animator.js','js/characters/rules.js','js/characters/npc.js',
'js/recording/recorder.js','js/recording/aspect-ratios.js','js/recording/export.js',
'js/ui/toolbar.js','js/ui/catalog.js','js/ui/builder.js','js/characters/social.js','js/objects/buildings.js','js/ui/properties-panel.js','js/ui/color-picker.js','js/ui/navbar.js','js/ui/landing-demo.js','js/ui/studio-boot.js','js/objects/nature.js','js/ui/topbar.js','js/ui/joystick.js','js/ui/workshop.js',
'assets/icons/icon-192.png','assets/icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.url.includes('script.google.com')) return;
  const own = new URL(r.url).origin === location.origin;
  const net = () => fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(CACHE).then(x => x.put(r, c)); } return res; });
  e.respondWith(own ? net().catch(() => caches.match(r).then(h => h || (r.mode === 'navigate' ? caches.match('index.html') : undefined)))
                    : caches.match(r).then(h => h || net()));
});
