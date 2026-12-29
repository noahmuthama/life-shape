// Plants, clouds, text, sky and time of day.
(function () {
  const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? v : d, num = (v, a, b, d) => Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : d;
  const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const N = LS.nature = {
    plants: [], clouds: [], texts: [], seeds: [], placing: null, time: 10, day: 240, frozen: false, sel: null,
    light() { return Math.max(0, Math.min(1, Math.sin((this.time - 6) / 12 * Math.PI) * 2 + .3)); },
    data() { const { plants, clouds, texts, time, day, frozen } = this; return JSON.parse(JSON.stringify({ plants, clouds, texts, time: Math.round(time * 10) / 10, day, frozen })); },
    load(d) {
      d = d || {}; const list = a => Array.isArray(a) ? a.slice(0, 500) : []; this.seeds = [];
      this.plants = list(d.plants).map(p => this.plant(p)); this.clouds = list(d.clouds).map(c => ({ x: num(c.x, -1e6, 1e6, 0), y: num(c.y, -3000, -60, -300), s: num(c.s, .2, 100, 1), type: ['white', 'rain', 'storm'].includes(c.type) ? c.type : 'white', shape: ['puffy', 'flat', 'wispy', 'tower', 'drawn'].includes(c.shape) ? c.shape : 'puffy', pts: this.plant({ leafPts: c.pts }).leafPts }));
      this.texts = list(d.texts).map(t => ({ x: num(t.x, -1e6, 1e6, 0), y: num(t.y, -3000, 0, -100), s: num(t.s, .2, 100, 1), text: String(t.text || '').slice(0, 80), col: hex(t.col, '#1f5bff') }));
      this.time = num(d.time, 0, 24, 10); this.day = num(d.day, 30, 3600, 240); this.frozen = !!d.frozen; this.sel = null;
    },
    plant(p) { const pts = a => Array.isArray(a) ? a.slice(0, 80).map(q => [num(q[0], -1, 1, 0), num(q[1], -1, 1, 0)]) : null, one = (v, l) => l.includes(v) ? v : l[0];
      return { x: num(p.x, -1e6, 1e6, 0), h: num(p.h, 10, 1e5, 100), leaf: hex(p.leaf, '#1fa971'), flower: hex(p.flower, '#ff7eb6'), fruit: hex(p.fruit, '#e8453c'), speed: num(p.speed, .25, 4, 1), g: num(p.g, .05, 1, .05), f: num(p.f, 0, 1, 0), n: num(p.n, 0, 6, 6), s: 1, wet: 0,
        stem: one(p.stem, ['tree', 'bush', 'vine', 'cactus', 'maize']), leafShape: one(p.leafShape, ['oval', 'pointed', 'round', 'needle', 'drawn']), fruitShape: one(p.fruitShape, ['round', 'long', 'heart', 'cluster', 'drawn']), petals: one(String(p.petals), ['5', '3', '4', '6', '8', 'drawn']), leafPts: pts(p.leafPts), flowerPts: pts(p.flowerPts), fruitPts: pts(p.fruitPts) }; },
    shape(c, kind, pts, x, y, r, col, a) {
      c.save(); c.translate(x, y); c.rotate(a || 0); c.fillStyle = col; c.beginPath();
      if (kind === 'drawn' && pts) pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0] * r, q[1] * r));
      else if (kind === 'pointed') { c.moveTo(-r, 0); c.quadraticCurveTo(0, -r, r, 0); c.quadraticCurveTo(0, r, -r, 0); }
      else if (kind === 'heart') { c.moveTo(0, r); c.bezierCurveTo(-r * 1.6, -r * .2, -r * .6, -r * 1.4, 0, -r * .4); c.bezierCurveTo(r * .6, -r * 1.4, r * 1.6, -r * .2, 0, r); }
      else if (kind === 'cluster') [[-.5, -.4], [.5, -.4], [0, .1], [0, .8]].forEach(q => { c.moveTo(q[0] * r + r * .5, q[1] * r); c.arc(q[0] * r, q[1] * r, r * .5, 0, 7); });
      else c.ellipse(0, 0, kind === 'long' ? r * .55 : r, kind === 'needle' ? r * .18 : kind === 'oval' ? r * .55 : kind === 'long' ? r * 1.4 : r, 0, 0, 7);
      c.fill(); c.restore();
    },
    drawPlant(c, p) {
      const h = p.h * p.g, r = h * .32, leaf = Math.max(4, h * .09), line = (w, col, a) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); a.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.stroke(); };
      let spots;
      if (p.stem === 'maize') { line(Math.max(2, h * .045), '#6a9a2b', [[0, 0], [0, -h]]);
        for (let i = 1; i < 7; i++) { const s = i % 2 ? 1 : -1, y = -h * i / 8; this.shape(c, p.leafShape, p.leafPts, s * h * .14, y - h * .04, h * .16, p.leaf, s * (i > 3 ? -.5 : -.2)); }
        for (let i = -2; i <= 2; i++) line(Math.max(1, h * .012), p.flower, [[0, -h], [i * h * .05, -h * 1.12]]);
        spots = [[h * .06, -h * .45], [-h * .06, -h * .57], [h * .05, -h * .68]]; }
      else if (p.stem === 'cactus') { line(h * .18, p.leaf, [[0, 0], [0, -h]]); line(h * .11, p.leaf, [[0, -h * .4], [-r, -h * .5], [-r, -h * .8]]); line(h * .11, p.leaf, [[0, -h * .25], [r, -h * .35], [r, -h * .6]]); spots = [[0, -h], [-r, -h * .8], [r, -h * .6], [0, -h * .7], [-r, -h * .65], [0, -h * .5]]; }
      else {
        const top = p.stem === 'tree' ? [[0, -h], [-r * .8, -h * .76], [r * .8, -h * .76]] : p.stem === 'bush' ? [[0, -h * .6], [-r, -h * .32], [r, -h * .32]] : [0, 1, 2].map(i => [Math.sin(i * 2.4) * r * .5, -h * (.3 + i * .32)]);
        if (p.stem === 'tree') line(3 + 7 * p.g, '#7a4a21', [[0, 0], [0, -h * .85]]); else if (p.stem === 'vine') line(3, '#4d7a32', [[0, 0]].concat(top)); else top.forEach(q => line(3, '#7a4a21', [[0, 0], q]));
        const k = p.stem === 'vine' ? .5 : 1;
        for (const [a, b] of top) for (let i = 0; i < 13; i++) { const d = i ? r * k * (i < 6 ? .45 : .85) : 0; this.shape(c, p.leafShape, p.leafPts, a + Math.cos(i * 1.05) * d, b + Math.sin(i * 1.05) * d, leaf * 1.5, i % 2 ? p.leaf : mix(p.leaf, '#000000', .18), i * 1.05); }
        spots = [0, 1, 2, 3, 4, 5].map(i => [top[i % 3][0] + Math.cos(i * 2.3) * r * .5 * k, top[i % 3][1] + Math.sin(i * 2.3) * r * .45 * k]);
      }
      if (p.g >= 1) spots.slice(0, p.n).forEach(([x, y]) => { const q = Math.max(5, h * .055);
        if (p.f >= .5) this.shape(c, p.fruitShape, p.fruitPts, x, y, q * (.4 + p.f * .8), p.fruit);
        else if (p.petals === 'drawn') this.shape(c, 'drawn', p.flowerPts, x, y, q * 1.5, p.flower);
        else { for (let i = 0; i < +p.petals; i++) { const a = i * 6.283 / p.petals; this.shape(c, 'oval', null, x + Math.cos(a) * q * .8, y + Math.sin(a) * q * .8, q * .8, p.flower, a); } dot(c, x, y, q * .5, '#f5b700'); } });
    },
    cloudShape(c, q, col) {
      if (q.shape === 'drawn' && q.pts) return this.shape(c, 'drawn', q.pts, 0, 0, 80, col);
      const sets = { puffy: [[-45, 5, 28], [-10, -12, 38], [30, -4, 32], [55, 10, 22], [5, 10, 30]], flat: [[-60, 0, 16], [-30, -3, 22], [5, 0, 20], [40, -2, 21], [68, 2, 13]], tower: [[-35, 15, 26], [0, 12, 32], [38, 15, 25], [0, -18, 30], [8, -45, 20]] };
      if (q.shape === 'wispy') return [[-30, -14, 50], [15, 0, 65], [-10, 15, 45]].forEach(([a, b, w]) => this.shape(c, 'pointed', null, a, b, w, col, -.08));
      (sets[q.shape] || sets.puffy).forEach(([a, b, r]) => dot(c, a, b, r, col));
    },
    tree(n) { const x = n.body.position.x; return this.plants.find(p => p.h * p.g >= 80 && Math.abs(p.x - x) < 45) || null; },
    climbing(dt) {
      for (const n of LS.npc.list) { const c = n.climb; if (!c) continue; if (!this.plants.includes(c.p) || !n.alive || n.ride) { n.climb = null; continue; }
        const d = n === LS.npc.selected ? LS.pad.u - LS.pad.d : 0, half = (n.body.bounds.max.y - n.body.bounds.min.y) / 2;
        c.up = Math.max(0, Math.min(c.p.h * c.p.g * .85, c.up + d * dt * .06)); n.phase += Math.abs(d) * dt * .008;
        Matter.Body.setPosition(n.body, { x: c.p.x, y: -half - c.up }); Matter.Body.setVelocity(n.body, { x: 0, y: 0 }); }
    },
    ripe(p) { return p.g >= 1 && p.f >= 1 && p.n > 0; },
    eat(n) {   // walk to the nearest ripe plant and eat once
      const x = n.body.position.x, p = this.plants.filter(q => this.ripe(q) && Math.abs(q.x - x) < 500).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      if (!p) return alert('No ripe fruit nearby. Plant something and wait for fruit.'); n.food = p;
    },
    step(dt) {
      if (!this.frozen) this.time = (this.time + dt / 1000 / this.day * 24) % 24;
      for (const c of this.clouds) c.x += dt * .006;
      for (const s of this.seeds.slice()) { s.vy += dt * .001; s.y += s.vy * dt * .5; if (s.y >= 0) { this.seeds.splice(this.seeds.indexOf(s), 1); this.plants.push(this.plant(Object.assign({}, s.d, { x: s.x, g: .05 }))); } }
      this.climbing(dt);
      const water = LS.particles.list;
      for (const p of this.plants) {
        if (this.clouds.some(c => c.type !== 'white' && Math.abs(c.x - p.x) < 80 * c.s) || water.some(w => w.k === 'water' && w.y > -20 && Math.abs(w.x - p.x) < 40)) p.wet = 3000;
        p.wet = Math.max(0, p.wet - dt);
        const k = dt * p.speed * (p.wet ? 3 : 1) * (this.light() > .2 ? 1 : .3);
        if (p.g < 1) p.g = Math.min(1, p.g + k / 40000); else if (p.n <= 0) { p.f = 0; p.n = 6; } else p.f = Math.min(1, p.f + k / 25000);
      }
      for (const n of LS.npc.list) {
        if (n.look.kind === 'creature' || n.ride || n.inside || !n.alive) continue;
        const x = n.body.position.x, busy = n === LS.npc.selected && (LS.pad.l || LS.pad.r || LS.pad.u || LS.pad.d);
        if (busy) n.food = null;
        
        const p = n.food; if (!p) continue;
        if (!this.plants.includes(p) || !this.ripe(p)) { n.food = null; continue; }
        const dx = p.x - x; n.facing = dx < 0 ? -1 : 1; n.pose = null;
        if (Math.abs(dx) > 26) Matter.Body.setVelocity(n.body, { x: n.facing * 2.2, y: n.body.velocity.y });
        else { p.n--; n.health = Math.min(100, n.health + 12); n.act = { k: 'eat', el: 0, ms: 1600 }; n.food = null; }
      }
    },
    sky(c) {
      const cam = LS.camera, W = cam.W, H = cam.H, l = this.light();
      c.fillStyle = mix('#3b4a73', '#ffffff', l); c.fillRect(0, 0, W, H);
      if (l < .4) for (let i = 0; i < 60; i++) dot(c, i * 137 % W, i * 89 % (H * .6), 1.2, '#fff');
      const day = this.time >= 6 && this.time < 18, u = ((this.time + (day ? 18 : 6)) % 24) / 12, x = W * (.08 + .84 * u), y = H * (.5 - .38 * Math.sin(u * Math.PI));
      dot(c, x, y, 20, day ? '#f5b700' : '#eef2f8'); if (!day) dot(c, x + 8, y - 5, 17, mix('#3b4a73', '#ffffff', l));
    },
    back(c) {
      const day = this.time >= 6 && this.time < 18, u = ((this.time + (day ? 18 : 6)) % 24) / 12, lean = (.5 - u) * 2.4;
      c.fillStyle = `rgba(10,27,61,${day ? .2 : .1})`;
      const T = LS.terrain, shade = (x, w, bot) => { const g = T.floor(x, bot - 6), gap = Math.max(0, g - bot), k = 1 / (1 + gap / 250), r = w * (.6 + .4 * k); c.save(); c.globalAlpha = k; c.translate(x + lean * Math.min(gap, 200) * .3, g); c.rotate(Math.atan((T.floor(x + 12, bot - 6) - T.floor(x - 12, bot - 6)) / 24)); c.beginPath(); c.ellipse(0, 0, r, 5, 0, 0, 7); c.fill(); c.restore(); };
      for (const n of LS.npc.list) if (!n.ride && !n.inside) shade(n.body.position.x, 14, n.body.bounds.max.y);
      for (const o of LS.objects) { const b = o.body.bounds; if (!o.hidden) shade(o.body.position.x, (b.max.x - b.min.x) / 2, b.max.y); }
      for (const p of this.plants) shade(p.x, 20 * p.g, T.y(p.x));
      for (const p of this.plants) { c.save(); c.translate(p.x, LS.terrain.y(p.x)); this.drawPlant(c, p); if (this.sel === p) { c.strokeStyle = '#f5b700'; c.lineWidth = 2; const h = p.h * p.g; c.strokeRect(-h * .5, -h * 1.3, h, h * 1.3); } c.restore(); }
    },
    front(c) {
      for (const s of this.seeds) dot(c, s.x, s.y, 3, '#7a4a21');
      const t = performance.now();
      for (const q of this.clouds) {
        const col = { white: this.light() > .6 ? '#c9d8f2' : '#dfe6f3', rain: '#93a3bf', storm: '#4d5873' }[q.type];
        c.save(); c.translate(q.x, q.y); c.scale(q.s, q.s); this.cloudShape(c, q, col); c.restore();
      }
      c.textAlign = 'center'; c.textBaseline = 'middle';
      for (const w of this.texts) { c.font = `bold ${28 * w.s}px sans-serif`; c.fillStyle = w.col; c.fillText(w.text, w.x, w.y); w.wide = c.measureText(w.text).width; }
    },
    hit(p) { return this.texts.find(w => Math.abs(p.x - w.x) < (w.wide || 40) / 2 && Math.abs(p.y - w.y) < 18 * w.s) || this.clouds.find(q => Math.hypot(p.x - q.x, p.y - q.y) < 60 * q.s) || this.plants.find(q => Math.abs(p.x - q.x) < 30 && p.y < LS.terrain.y(q.x) && p.y > LS.terrain.y(q.x) - q.h * q.g - 20); },
    remove(o) { for (const a of [this.plants, this.clouds, this.texts]) { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); } this.sel = null; },
    ui() {
      const cv = document.getElementById('world'); let drag = null;
      const at = e => { const r = cv.getBoundingClientRect(); return LS.camera.toWorld(e.clientX - r.left, e.clientY - r.top); };
      cv.addEventListener('pointerdown', e => { if (!this.placing) return; e.stopImmediatePropagation(); this.placing(at(e)); }, true);
      cv.addEventListener('pointerdown', e => { if (this.placing || LS.input.tool !== 'select') return; const p = at(e), o = Matter.Query.point(LS.npc.bodies().concat(LS.objects.map(o => o.body)), p).length ? null : this.hit(p); this.sel = o || null; if (!o) return; e.stopImmediatePropagation(); cv.setPointerCapture(e.pointerId); drag = { o, dx: o.x - p.x, dy: o.leaf ? 0 : o.y - p.y }; }, true);
      cv.addEventListener('pointermove', e => { if (!drag) return; e.stopImmediatePropagation(); const p = at(e); drag.o.x = p.x + drag.dx; if (!drag.o.leaf) drag.o.y = Math.min(-20, p.y + drag.dy); }, true);
      ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, e => { if (drag) { drag = null; e.stopImmediatePropagation(); } }, true));
    }
  };
  if (typeof document !== 'undefined') N.ui();
})();
