// drawn trolley tracks with ports, and a surface train with stations
(() => {
  const T = LS.terrain, M = Matter, cv = document.getElementById('world'), K = ['iron', 'copper', 'crystal'], COL = ['#d9dbe4', '#e8863c', '#6ee7ff'];
  const W = () => { const w = LS.works(); for (const k of ['tracks', 'ports', 'trolleys', 'halts', 'trains']) w[k] = w[k] || []; upgrade(w); return w; };

  // A rail is snapped to a floor ONCE, when it is drawn, and then stays fixed.
  // The finger in a tunnel gives that tunnel's floor; in the air, the open ground; in solid earth, the closest floor.
  const snap = (p, prev) => {
    const s = T.y(p.x), runs = T.v[Math.round(p.x / 8)] || [];
    if (p.y <= s + 2) return s;
    const run = runs.find(q => p.y >= q[0] && p.y <= q[1]); if (run) return run[1];
    const floors = [s, ...runs.map(q => q[1])], near = y => floors.reduce((a, b) => Math.abs(b - y) < Math.abs(a - y) ? b : a);
    if (prev !== null && Math.abs(near(prev) - prev) <= 24) return near(prev);   // a wobbly finger stays on the same floor
    return near(p.y);
  };
  // split: a sheer step (surface to a deeper tunnel with earth between) ends one rail and starts another
  const bake = (stroke, split = true) => {
    const pieces = [[]]; let prev = null;
    const put = p => { const y = snap(p, prev); let cur = pieces[pieces.length - 1];
      if (split && prev !== null && Math.abs(y - prev) > 36) pieces.push(cur = []);
      const last = cur[cur.length - 1]; prev = y;
      if (!last || Math.abs(last.x - p.x) >= 2 || Math.abs(last.y - (y - 4)) >= 2) cur.push({ x: p.x, y: y - 4, f: 1 }); };
    stroke.forEach((b, i) => { const a = stroke[i - 1]; if (!a) return put(b); const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8) || 1;
      for (let j = 1; j <= n; j++) put({ x: a.x + (b.x - a.x) * j / n, y: a.y + (b.y - a.y) * j / n }); });
    return pieces.filter(t => t.length > 1);
  };
  // repair older saves: snap unfixed rails, and cut any rail that climbs straight up through the earth
  const sheer = (a, b) => Math.abs(b.y - a.y) > 36;
  const cut = t => t.reduce((all, p, i) => { if (i && sheer(t[i - 1], p)) all.push([]); all[all.length - 1].push(p); return all; }, [[]]).filter(q => q.length > 1);
  const upgrade = w => {
    for (const c of w.carts || []) { delete c.x0; delete c.y0; delete c.len; delete c.rd; }   // a trolley never brings its own rail
    if (w.tracks.every(t => t[0] && t[0].f && !t.some((p, i) => i && sheer(t[i - 1], p)))) return;
    const riders = [...w.ports, ...w.trolleys].filter(q => w.tracks[q.t]).map(q => ({ q, p: at(w.tracks[q.t], q.s) }));
    w.tracks = w.tracks.flatMap(t => t[0] && t[0].f ? cut(t) : bake(t));
    for (const { q, p } of riders) { const r = p && LS.rail.find({ x: p.x, y: p.y + 4 }, Infinity); q.t = r ? w.tracks.indexOf(r.t) : -1; if (r) q.s = r.s; }
    for (const k of ['ports', 'trolleys']) w[k] = w[k].filter(q => q.t >= 0);
  };

  const say = t => alert(t), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), move = (a, b) => K.forEach(k => { b[k] = (b[k] || 0) + (a[k] || 0); a[k] = 0; }), count = l => K.reduce((n, k) => n + (l[k] || 0), 0);
  let mode = null, line = null, follow = false;
  const set = (m, tip) => { mode = LS.railMode = m; hint.textContent = tip || ''; hint.hidden = !m; };
  const hint = document.createElement('button'); hint.className = 'btn'; hint.hidden = true; hint.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:190px;z-index:46'; hint.onclick = () => set(null); document.body.append(hint);

  const C = LS.toolbar.cats, { select, hand, works, ...others } = C;
  C.rail = { label: 'Rail', icon: '<path d="M7 3L4 21M17 3l3 18M6 7h12M5 13h14M4 18h16"/>', items: [['track', 'Draw rail'], ['start', 'Start port'], ['station', 'Station port'], ['turn', 'Turn-back port'], ['trolley', 'Add trolley'], ['halt', 'Train station'], ['train', 'Add train'], ['follow', 'Follow train'], ['erase', 'Erase rail']].map(([v, l]) => ['rail', v, l]) };
  new MutationObserver(() => {   // Vehicles opens a picker window: add the train to it
    const lib = document.getElementById('lib'); if (!lib || lib.dataset.train || lib.querySelector('h3').textContent !== 'Add vehicles') return; lib.dataset.train = 1;
    for (const [v, label] of [['halt', 'Train station'], ['train', '\ud83d\ude82 Train']]) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = label;
      b.onclick = () => { lib.remove(); set(v, 'Tap the ground to place ' + (v === 'train' ? 'the train' : 'stations') + ' \u00b7 press here when done'); }; lib.querySelector('.ph').nextElementSibling.prepend(b); }
  }).observe(document.body, { childList: true, subtree: true });
  LS.toolbar.cats = { select, hand, works, rail: C.rail, ...others };

  // position a distance s along a track
  const shaft = x => W().lifts.find(l => Math.abs(l.x - x) < 44 * (l.s || 1));
  const ground = x => { const l = shaft(x); return l ? l.top : T.y(x); };   // for the surface train only
  const len = t => t.reduce((n, p, i) => i ? n + dist(p, t[i - 1]) : 0, 0);
  const at = (t, s) => { for (let i = 1; i < t.length; i++) { const d = dist(t[i - 1], t[i]); if (s <= d || i === t.length - 1) { const f = d ? Math.min(1, Math.max(0, s / d)) : 0; return { x: t[i - 1].x + (t[i].x - t[i - 1].x) * f, y: t[i - 1].y + (t[i].y - t[i - 1].y) * f, a: Math.atan2(t[i].y - t[i - 1].y, t[i].x - t[i - 1].x) }; } s -= d; } };
  const nearest = p => { let best = null; W().tracks.forEach((t, i) => { for (let s = 0, L = len(t); s <= L; s += 8) { const d = dist(at(t, s), p); if (d < 50 && (!best || d < best.d)) best = { t: i, s, d }; } }); return best; };

  LS.rail = {
    at, len,
    find: (p, max = 60) => { let best = null; for (const t of W().tracks) { let s = 0;
      for (let i = 1; i < t.length; i++) { const a = t[i - 1], b = t[i], d = dist(a, b), f = d ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - 4 - a.y) * (b.y - a.y)) / (d * d))) : 0;
        const off = Math.hypot(a.x + (b.x - a.x) * f - p.x, a.y + (b.y - a.y) * f - p.y + 4);
        if (off < max && (!best || off < best.off)) best = { t, s: s + d * f, off };
        s += d; } } return best; }
  };

  const tap = p => {
    const w = W();
    if (mode === 'halt') w.halts.push({ x: p.x });
    else if (mode === 'train') w.trains.push({ x: p.x, dir: 1, wait: 0, load: {} });
    else if (mode === 'erase') {
      const h = w.halts.findIndex(q => Math.abs(q.x - p.x) < 60 && Math.abs(T.y(q.x) - 40 - p.y) < 70), r = w.trains.findIndex(q => Math.abs(q.x - p.x) < 80 && Math.abs(T.y(q.x) - 30 - p.y) < 60);
      const po = w.ports.findIndex(q => dist(at(w.tracks[q.t], q.s), p) < 40), n = nearest(p);
      if (r >= 0) w.trains.splice(r, 1); else if (h >= 0) w.halts.splice(h, 1); else if (po >= 0) w.ports.splice(po, 1);
      else if (n) { w.tracks.splice(n.t, 1); for (const k of ['ports', 'trolleys']) w[k] = w[k].filter(q => q.t !== n.t).map(q => (q.t > n.t && q.t--, q)); }
    } else {
      const n = nearest(p); if (!n) return say('Tap on a track.');
      if (mode === 'trolley') w.trolleys.push({ t: n.t, s: n.s, dir: 1, wait: 0, load: {} });
      else {
        w.ports.push({ t: n.t, s: n.s, type: mode }); const q = at(w.tracks[n.t], n.s);
        if (mode === 'station' && q.y - T.y(q.x) > 60 && !w.lifts.some(l => Math.abs(l.x - q.x) < 90)) { const top = T.y(q.x); w.lifts.push({ x: q.x, y: top, top, to: top, depth: Math.max(60, q.y - top), dir: 1, load: {} }); }
      }
    }
  };
  const world = e => { const r = cv.getBoundingClientRect(); return LS.camera.toWorld(e.clientX - r.left, e.clientY - r.top); };
  const eat = e => { e.stopImmediatePropagation(); e.preventDefault(); };
  cv.addEventListener('pointerdown', e => { if (!mode) return; eat(e); if (mode === 'track') line = [world(e)]; else tap(world(e)); }, true);
  cv.addEventListener('pointermove', e => { if (!line) return; eat(e); const p = world(e); if (dist(p, line[line.length - 1]) > 14) line.push({ x: p.x, y: p.y }); }, true);
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, e => { if (!line) return; eat(e);
    if (line.length > 2) W().tracks.push(...bake(line)); line = null; }, true));
  document.getElementById('fly').addEventListener('click', e => {
    const b = e.target.closest('[data-t=rail]'); if (!b) return; const v = b.dataset.v;
    if (v === 'follow') { follow = !follow && !!W().trains.length; if (!W().trains.length) say('Add a train first.'); }
    else set(v, (v === 'track' ? 'Drag along the ground or a tunnel to lay rail' : 'Tap to ' + (v === 'erase' ? 'erase' : 'place')) + ' · press here when done');
    LS.toolbar.toggle(LS.toolbar.open);
  });

  const trolleys = dt => { const w = W();
    for (const c of w.trolleys) {
      const t = w.tracks[c.t]; if (!t) continue; const here = at(t, c.s);
      if (c.wait > 0) { c.wait -= dt; continue; }
      if (c.port) { const l = w.lifts.find(q => Math.abs(q.x - here.x) < 90 && here.y > q.top + 60);
        if (!l) move(c.load, w.stock);   // surface station: collected straight into stock
        if (l && count(c.load)) { l.depth = Math.max(l.depth || 300, here.y - l.top); l.to = here.y; if (Math.abs(l.y - here.y) > 8) continue; move(c.load, l.load = l.load || {}); l.to = l.top; }
        c.port = null; }
      w.ore = w.ore.filter(o => { if (dist(o, { x: here.x, y: here.y - 10 }) > 50) return true; c.load[o.k] = (c.load[o.k] || 0) + 1; return false; });
      const L = len(t), from = c.s; c.s += c.dir * dt * .09;
      if (c.s >= L || c.s <= 0) { c.s = Math.max(0, Math.min(L, c.s)); c.dir *= -1; c.wait = 600; }
      const port = w.ports.find(p => p.t === c.t && (p.s - from) * c.dir > 0 && (p.s - c.s) * c.dir <= 0);
      if (port) { c.s = port.s; c.wait = 1200; if (port.type === 'turn') c.dir *= -1; if (port.type === 'station') c.port = true; }
    }
  };
  const car = (tr, i) => tr.x - tr.dir * i * 110;
  const free = (n, x) => { M.Body.setPosition(n.body, { x, y: ground(x) - 60 }); n.train = null; };
  const trains = dt => { const w = W();
    for (const n of LS.npc.list) if (n.train && !w.trains.includes(n.train)) n.train = null;
    for (const tr of w.trains) {
      if (tr.wait > 0) tr.wait -= dt; else {
        if (tr.home === undefined) tr.home = tr.x;
        if (w.halts.length < 2 && (tr.x - tr.home) * tr.dir > 1500) tr.dir *= -1;
        const from = tr.x; tr.x += tr.dir * dt * .15;
        const h = w.halts.find(q => (q.x - from) * tr.dir > 0 && (q.x - tr.x) * tr.dir <= 0);
        if (h) { tr.x = h.x; tr.wait = 4000;
          const off = LS.npc.list.filter(n => n.train === tr); off.forEach((n, i) => free(n, h.x + i * 30));
          LS.npc.list.filter(n => !off.includes(n) && !n.train && !n.ride && Math.abs(n.body.position.x - h.x) < 260).slice(0, 6).forEach(n => n.train = tr);
          const near = o => Math.abs(o.x - h.x) < 160 && Math.abs(o.y - ground(h.x)) < 90;
          if (w.factories.some(f => Math.abs(f.x - h.x) < 400)) move(tr.load, w.stock);
          else w.ore = w.ore.filter(o => { if (!near(o)) return true; tr.load[o.k] = (tr.load[o.k] || 0) + 1; return false; });
          if (w.halts.length > 1 && !w.halts.some(q => (q.x - h.x) * tr.dir > 1)) tr.dir *= -1;
        }
      }
      LS.npc.list.filter(n => n.train === tr).forEach((n, i) => { const x = car(tr, 1 + (i >> 1) % 2) + (i % 2 ? 22 : -22) + (i > 3 ? 8 : 0); M.Body.setPosition(n.body, { x, y: ground(x) - 48 }); M.Body.setVelocity(n.body, { x: 0, y: 0 }); });
    }
    if (follow && w.trains[0]) LS.camera.x = w.trains[0].x; else follow = false;
  };
  const step = LS.physics.step;
  LS.physics.step = function (dt) { step.call(this, dt); if (this.paused) return; trolleys(dt || 16); trains(dt || 16); };

  const draw = T.draw;
  T.draw = function (ctx) {
    draw.call(this, ctx); const w = W();
    const seg = (a, b, c, d, wd, col) => { ctx.lineWidth = wd; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
    const box = (x, y, wd, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, wd, h); ctx.lineWidth = 2; ctx.strokeStyle = '#000'; ctx.strokeRect(x, y, wd, h); };
    const dot = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#000'; ctx.stroke(); };
    const text = (s, x, y) => { ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.strokeText(s, x, y); ctx.fillStyle = '#000'; ctx.fillText(s, x, y); };
    const load = (l, x, y) => { let n = 0; K.forEach((k, j) => { for (let i = 0; i < (l[k] || 0) && n < 10; i++, n++) dot(x - 24 + n * 5, y - n % 2 * 4, 4, COL[j]); }); };
    ctx.save(); ctx.lineCap = 'round';
    const xs = w.halts.concat(w.trains).map(q => q.x), cam = LS.camera, view = cam.W / cam.zoom;
    if (xs.length) { const lo = Math.max(Math.min(...xs) - (w.halts.length > 1 ? 200 : 1600), cam.x - view), hi = Math.min(Math.max(...xs) + (w.halts.length > 1 ? 200 : 1600), cam.x + view);
      for (let x = Math.floor(lo / 16) * 16; x < hi; x += 16) { const a = ground(x), b = ground(x + 16); seg(x, a - 1, x, a + 6, 5, '#6b4423'); seg(x, a - 2, x + 16, b - 2, 3, '#222'); } }
    for (const t of w.tracks.concat(line ? bake(line) : [])) { for (let s = 0, L = len(t); s <= L; s += 18) { const p = at(t, s); if (p) seg(p.x + Math.sin(p.a) * 7, p.y - Math.cos(p.a) * 7, p.x - Math.sin(p.a) * 7, p.y + Math.cos(p.a) * 7, 4, '#6b4423'); }
      for (const o of [-4, 4]) { ctx.beginPath(); t.forEach((p, i) => i ? ctx.lineTo(p.x, p.y + o) : ctx.moveTo(p.x, p.y + o)); ctx.lineWidth = 2.5; ctx.strokeStyle = '#222'; ctx.stroke(); } }
    for (const q of w.ports) { if (!w.tracks[q.t]) continue; const p = at(w.tracks[q.t], q.s), [n, col] = { start: ['Start', '#1fa971'], station: ['Station', '#2f7bff'], turn: ['Turn', '#e8453c'] }[q.type]; seg(p.x, p.y, p.x, p.y - 48, 4, '#222'); box(p.x - 9, p.y - 60, 18, 14, col); text(n, p.x, p.y - 64); }
    for (const c of w.trolleys) { if (!w.tracks[c.t]) continue; const p = at(w.tracks[c.t], c.s); ctx.save(); ctx.translate(p.x, p.y - 4); ctx.rotate(Math.atan(Math.tan(p.a))); load(c.load, 0, -26); box(-26, -24, 52, 17, '#8b93a3'); dot(-15, -4, 6, '#333'); dot(15, -4, 6, '#333'); ctx.restore(); }
    for (const h of w.halts) { const y = ground(h.x); box(h.x - 70, y - 8, 140, 8, '#999'); seg(h.x - 55, y - 8, h.x - 55, y - 100, 5, '#222'); seg(h.x + 55, y - 8, h.x + 55, y - 100, 5, '#222'); box(h.x - 70, y - 112, 140, 14, '#e8453c'); text('Station', h.x, y - 117); }
    for (const tr of w.trains) for (let i = 3; i >= 0; i--) { const x = car(tr, i), y = ground(x) - 14; ctx.save(); ctx.translate(x, y + 14); ctx.rotate(Math.atan2(ground(x + 40) - ground(x - 40), 80)); ctx.translate(-x, -y - 14);
      if (!i) { box(x - 46, y - 36, 92, 32, '#1fa971'); box(x - 30 * tr.dir - 16, y - 62, 32, 26, '#1fa971'); box(x + 24 * tr.dir - 6, y - 56, 12, 20, '#333'); }
      else if (i < 3) { box(x - 48, y - 8, 96, 6, '#2f7bff'); box(x - 52, y - 76, 104, 8, '#2f7bff'); seg(x - 46, y - 68, x - 46, y - 8, 4, '#222'); seg(x + 46, y - 68, x + 46, y - 8, 4, '#222'); }
      else { load(tr.load, x, y - 30); box(x - 48, y - 28, 96, 24, '#b9824f'); }
      seg(x - 55, y - 8, x + 55, y - 8, 3, '#222'); dot(x - 28, y + 4, 10, '#333'); dot(x + 28, y + 4, 10, '#333'); ctx.restore(); }
    ctx.restore();
  };
})();
