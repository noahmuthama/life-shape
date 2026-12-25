// Pick a name, preview it on the ground beside a person, adjust, then add.
LS.duplicate = () => {
  const n = LS.npc.selected, o = LS.selected;
  if (n) { const c = LS.npc.add(n.body.position.x + 50, n.body.position.y, JSON.parse(JSON.stringify(n.look))); if (c) LS.selectPerson(c); return; }
  if (!o) return alert('Select something first.');
  const b = o.body.bounds, s = JSON.parse(JSON.stringify({ kind: o.kind, r: o.r, verts: o.verts, color: o.color, veh: o.veh, state: o.state, hidden: o.hidden, ex: o.ex, props: o.props }));
  LS.select(LS.shapes.restore(Object.assign(s, { x: o.body.position.x + b.max.x - b.min.x + 20, y: o.body.position.y, a: o.body.angle })));
};
LS.design = (body, cab, load) => { const L = body === 'short' ? 60 : 85, H = body === 'tall' ? 34 : 22, x = L - 70;
  const back = { none: [[-L, 0]], tray: [[-L, -16], [-L + 8, -16], [-L + 8, 0]], box: [[-L, -42], [x, -42], [x, 0]] }[load];
  const head = { none: [], square: [[x + 20, 0], [x + 20, -36], [x + 62, -36], [x + 62, 0]], sloped: [[x + 15, 0], [x + 30, -34], [x + 55, -34], [x + 70, 0]], round: [[x + 18, 0], [x + 25, -28], [x + 42, -38], [x + 58, -28], [x + 65, 0]] }[cab];
  return [...back, ...head, [L, 0], [L, H], [-L, H]].map(p => p.join(',')).join(' '); };
LS.catalog = {
  open(cat) {
    const V = LS.vehicles, M = 38;   // 38 px = 1 m, so a default person is 1.7 m
    const names = cat === 'vehicles' ? Object.entries(V.types).map(([k, t]) => [k, t[0]]) : cat === 'matter' ? Object.entries(LS.elements).map(([k, e]) => [k, e.label]) : cat === 'buildings' ? Object.entries(LS.buildings.types) : [['circle', 'Circle'], ['rect', 'Rectangle'], ['triangle', 'Triangle'], ['pentagon', 'Polygon']];
    const el = document.createElement('div'); el.id = 'lib';
    el.innerHTML = `<div class="libcard"><div class="ph"><h3>Add ${cat}</h3><button data-x aria-label="Close">&times;</button></div><div style="display:flex;flex-wrap:wrap;gap:6px">${names.map(([k, l]) => `<button class="btn ghost" data-k="${k}">${l}</button>`).join('')}</div><canvas width="360" height="220" style="width:100%;background:#fff;border-radius:8px;margin:8px 0"></canvas><div id="cf"></div><button class="btn" id="cAdd" style="width:100%">Add to world</button></div>`;
    document.body.appendChild(el);
    let pts2 = null, grab = -1, T0 = 0; const q = s => el.querySelector(s), ctx = q('canvas').getContext('2d'), pts = s => s.split(' ').map(p => { const [x, y] = p.split(',').map(Number); return { x, y }; });
    let key, o = {};
    const design = () => key === 'custom' ? LS.design(o.body, o.cab, o.load) : undefined;
    const verts = () => cat === 'vehicles' ? pts(design() || V.types[key][1]) : key === 'circle' ? LS.shapes.regular(32, 36) : LS.shapes.base()[key];
    const size = () => { const v = verts(), x = v.map(p => p.x); return (Math.max(...x) - Math.min(...x)) / M; };
    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 360, 220);
      if (cat === 'buildings') return LS.buildings.preview(ctx, key, o);
      ctx.translate(0, 0); const v = cat === 'matter' ? [] : (pts2 || verts()).map(p => ({ x: p.x * o.s, y: p.y * o.s * o.h })), xs = v.map(p => p.x), w = v.length ? Math.max(...xs) - Math.min(...xs) : 160, h = v.length ? Math.max(...v.map(p => p.y)) - Math.min(...v.map(p => p.y)) : 60;
      const S = Math.min(1.6, 260 / (w + 40), 170 / Math.max(h + 30, 75));
      ctx.setTransform(S, 0, 0, S, 40, 195); ctx.fillStyle = '#000'; ctx.fillRect(-60 / S, 0, 420 / S, 3 / S);
      ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(0, -22); ctx.lineTo(8, 0); ctx.moveTo(0, -22); ctx.lineTo(0, -48); ctx.moveTo(-10, -30); ctx.lineTo(0, -44); ctx.lineTo(10, -30 + Math.sin(T0 / 900)); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -57, 8, 0, 7); ctx.fill();
      ctx.translate(30, 0);
      if (cat === 'matter') {
        const e = LS.elements[key]; ctx.fillStyle = e.color;
        for (let i = 0; i < 70; i++) { const u = (i * 37 % 70) / 70, t = (i * 53 % 70) / 70 + Math.sin(T0 / 900 + i) * .02; ctx.globalAlpha = e.kind === 'gas' ? .12 : 1; ctx.beginPath();
          if (e.kind === 'gas') ctx.arc(20 + u * 130, -20 - t * 75, 15, 0, 7); else ctx.arc(10 + u * 150, -6 - t * 22 * Math.sin(Math.PI * u) * (.4 + e.visc), 8, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1; return;
      }
      const x0 = -Math.min(...xs), low = Math.max(...v.map(p => p.y)), rad = cat === 'vehicles' ? V.types[key][3] * o.s * o.w : 0, y0 = -low - rad;
      const path = () => { ctx.beginPath(); v.forEach((p, i) => i ? ctx.lineTo(x0 + p.x, y0 + p.y) : ctx.moveTo(x0 + p.x, y0 + p.y)); ctx.closePath(); };
      path(); ctx.fillStyle = o.color; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#000'; ctx.stroke();
      if (cat === 'shapes' && key !== 'circle') { q('canvas').map = { S, x0, y0 }; v.forEach(p => { ctx.beginPath(); ctx.arc(x0 + p.x, y0 + p.y, 6 / S, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#f5b700'; ctx.stroke(); }); }
      if (cat !== 'vehicles') return;
      V.body(ctx, { veh: key, verts: v, color: o.color, ex: { dir: 1, d: design(), cap: o.cap }, riders: [], body: { position: { x: x0, y: y0 }, angle: 0 } }, null);
      const n = o.n, fr = key === 'custom' && n ? Array.from({ length: n }, (_, i) => .12 + .76 * i / (n - 1)) : V.types[key][2];
      for (const f of fr) { ctx.beginPath(); ctx.arc(f * w, -rad, Math.max(2, rad - 2), 0, 7); ctx.fillStyle = '#c9d1e0'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.beginPath(); ctx.moveTo(f * w, -rad); ctx.lineTo(f * w + Math.cos(T0 / 700) * rad, -rad + Math.sin(T0 / 700) * rad); ctx.stroke(); }
      if (key === 'picker') { ctx.strokeStyle = '#f5b700'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x0, y0 - 10); ctx.lineTo(x0 + 60 * o.s, y0 - 90 * o.s); ctx.lineTo(x0 + 125 * o.s, y0 - 45 * o.s); ctx.stroke(); }
    };
    const cv = q('canvas'); cv.style.touchAction = 'none';
    const at = e => { const r = cv.getBoundingClientRect(), m = cv.map; return { x: (((e.clientX - r.left) * 360 / r.width - 40) / m.S - 30 - m.x0) / o.s, y: (((e.clientY - r.top) * 220 / r.height - 195) / m.S - m.y0) / (o.s * o.h) }; };
    cv.onpointerdown = e => { if (cat !== 'shapes' || key === 'circle') return; pts2 = pts2 || verts().map(p => ({ x: p.x, y: p.y })); const p = at(e), d = pts2.map(v => Math.hypot(v.x - p.x, v.y - p.y)); grab = d.indexOf(Math.min(...d)); if (d[grab] > 18) { pts2.splice(grab + 1, 0, p); grab++; } cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (grab >= 0) pts2[grab] = at(e); };
    cv.onpointerup = cv.onpointercancel = () => grab = -1;
    const pick = k => {
      if (k === 'custom') { el.remove(); return LS.builder(cat === 'vehicles' ? 'vehicle' : 'building'); }
      pts2 = null;
      key = k; o = { s: 1, h: 1, w: 1, n: 2, floors: 2, width: 260, body: 'long', cab: 'sloped', load: 'none', color: o.color || '#1f5bff' };
      el.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('ghost', b.dataset.k !== k));
      const f = (l, h) => `<div class="field"><label>${l}</label>${h}</div>`;
      const rng = (id, l, a, b, st) => f(l, `<input data-o="${id}" type="range" min="${a}" max="${b}" step="${st}" value="${o[id]}">`), sel = (id, l, list) => f(l, `<select data-o="${id}">${list.map(x => `<option ${x === o[id] ? 'selected' : ''}>${x}</option>`).join('')}</select>`);
      o.cap = cat === 'vehicles' ? V.types[k][4] : undefined; o.fuel = 'petrol';
      q('#cf').innerHTML = cat === 'matter' ? '' : (cat === 'buildings' ? rng('width', 'Width', 160, 600, 20) + rng('floors', 'Floors', 1, 6, 1) : rng('s', 'Size', .4, 3, .1) + rng('h', 'Height', .5, 2, .1)) + f('Colour', `<input data-o="color" type="color" value="${o.color}">`)
        + (cat === 'vehicles' ? rng('w', 'Wheel size', .5, 2, .1) + rng('cap', 'Seats', 0, 6, 1) + sel('fuel', 'Power', ['petrol', 'electric']) : '')
        + (k === 'custom' ? sel('body', 'Body', ['short', 'long', 'tall']) + sel('cab', 'Head / cab', ['none', 'square', 'sloped', 'round']) + sel('load', 'Carrier', ['none', 'tray', 'box']) + rng('n', 'Wheels', 2, 6, 1) : '');
      q('#cf').querySelectorAll('[data-o]').forEach(i => i.oninput = () => { o[i.dataset.o] = i.type === 'range' ? +i.value : i.value; draw(); });
      draw();
    };
    el.onclick = e => { if (e.target === el || e.target.closest('[data-x]')) return el.remove(); const b = e.target.closest('[data-k]'); if (b) pick(b.dataset.k); };
    q('#cAdd').onclick = () => {
      el.remove(); const c = LS.camera.toWorld(LS.camera.W / 2, LS.camera.H * .3), y = Math.min(c.y, -150);
      if (cat === 'matter') return LS.particles.burst(key, c.x, y);
      if (cat === 'vehicles') return V.add(key, Object.assign({}, o, { d: design(), n: key === 'custom' ? o.n : undefined }));
      if (cat === 'buildings') return LS.buildings.add(key, o, c.x);
      const m = LS.shapes.add(key, c.x, y); m.color = o.color; if (m.kind === 'circle') m.r *= o.s; else m.verts = (pts2 || m.verts).map(p => ({ x: p.x * o.s, y: p.y * o.s * o.h })); LS.shapes.rebuild(m); LS.select(m);
    };
    pick(names[0][0]);
    const loop = t => { if (!el.isConnected) return; T0 = t; if (grab < 0) draw(); else draw(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
};
