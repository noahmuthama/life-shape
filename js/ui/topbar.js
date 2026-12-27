// Top toolbar: time of day, plant studio, cloud studio, text and poses.
(function () {
  const N = LS.nature, mk = (t, css, html) => { const e = document.createElement(t); e.style.cssText = css || ''; if (html) e.innerHTML = html; return e; };
  const bar = mk('div', 'position:fixed;top:max(10px,env(safe-area-inset-top));left:64px;right:8px;display:flex;flex-wrap:wrap;gap:4px;z-index:42');
  const sheet = mk('div', 'position:fixed;top:calc(max(10px,env(safe-area-inset-top)) + 102px);right:8px;width:min(300px,calc(100vw - 16px));max-height:56vh;overflow:auto;z-index:45;display:none;padding:10px');
  sheet.className = 'libcard'; document.body.append(bar, sheet);
  const btn = (to, label, fn) => { const b = mk('button', 'flex:none;min-height:40px;padding:6px 8px;font-size:.8rem'); b.className = 'btn'; b.textContent = label; b.onclick = () => fn(b); to.appendChild(b); return b; };
  const row = (to = sheet) => to.appendChild(mk('div', 'display:flex;flex-wrap:wrap;gap:6px;margin:6px 0'));
  const pick = (label, opts, val) => { const l = mk('label', 'display:block', label + ' '), s = mk('select'); opts.forEach(o => s.add(new Option(o, o))); s.value = val; l.appendChild(s); sheet.appendChild(l); return s; };
  const input = (label, type, val, extra) => { const l = mk('label', 'display:block', label + ' '), i = mk('input'); i.type = type; Object.assign(i, extra); i.value = val; l.appendChild(i); sheet.appendChild(l); return i; };
  const store = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, JSON.stringify(v)); return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } };
  const spot = up => ({ x: LS.camera.x, y: Math.min(-up, LS.camera.y - LS.camera.H / 5 / LS.camera.zoom) });
  function pad(uses) {   // draw your own outline; points are stored from -1 to 1
    sheet.appendChild(mk('div', '', '<b>Draw your own shape</b> (one line, it closes itself)'));
    const c = mk('canvas', 'width:160px;height:160px;background:#fff;border:2px dashed #888;border-radius:8px;touch-action:none;display:block'); c.width = c.height = 160; sheet.appendChild(c);
    const x = c.getContext('2d'); let pts = [], on = false;
    const add = e => { const r = c.getBoundingClientRect(), a = e.clientX - r.left, b = e.clientY - r.top; if (pts.length < 80) pts.push([a / 80 - 1, b / 80 - 1]); x.lineTo(a, b); x.stroke(); };
    c.onpointerdown = e => { pts = []; on = true; c.setPointerCapture(e.pointerId); x.clearRect(0, 0, 160, 160); x.lineWidth = 3; x.beginPath(); add(e); };
    c.onpointermove = e => { if (on) add(e); }; c.onpointerup = () => on = false;
    const r = row(); uses.forEach(([label, fn]) => btn(r, label, b => { if (pts.length > 4) { fn(pts.slice()); b.textContent = label + ' ✓'; } }));
  }
  const pages = {
    'Day / Night'() {
      const r = row(); [['Sunrise', 6.3], ['Day', 11], ['Sunset', 17.7], ['Night', 22]].forEach(([l, t]) => btn(r, l, () => { N.time = t; N.frozen = true; s.value = t; f.checked = true; }));
      const s = input('Choose any time', 'range', N.time, { min: 0, max: 23.9, step: .1 }), f = input('Stay at this time', 'checkbox', ''); f.checked = N.frozen;
      s.oninput = () => { N.time = +s.value; N.frozen = f.checked = true; }; f.onchange = () => N.frozen = f.checked;
    },
    Plants() {
      const d = { stem: 'tree', leafShape: 'oval', fruitShape: 'round', petals: '5', leaf: '#1fa971', flower: '#ff7eb6', fruit: '#e8453c', h: 110 };
      const view = mk('canvas', 'display:block;margin:auto;background:#eef3ff;border-radius:8px'); view.width = 180; view.height = 190; sheet.appendChild(view);
      const show = () => { const c = view.getContext('2d'); c.clearRect(0, 0, 180, 190); c.save(); c.translate(90, 185); const p = N.plant(Object.assign({}, d, { g: 1, f: 1 })), k = Math.min(1, 120 / p.h); c.scale(k, k); N.drawPlant(c, p); c.restore(); };
      const bind = (el, k) => el.oninput = () => { d[k] = el.value; show(); };
      const els = { stem: pick('Stem', ['tree', 'bush', 'vine', 'cactus'], d.stem), leafShape: pick('Leaf', ['oval', 'pointed', 'round', 'needle', 'drawn'], d.leafShape), fruitShape: pick('Fruit', ['round', 'long', 'heart', 'cluster', 'drawn'], d.fruitShape), petals: pick('Petals', ['3', '4', '5', '6', '8', 'drawn'], d.petals),
        leaf: input('Leaf colour', 'color', d.leaf), flower: input('Flower colour', 'color', d.flower), fruit: input('Fruit colour', 'color', d.fruit), h: input('Height', 'range', d.h, { min: 40, max: 260 }) };
      for (const k in els) bind(els[k], k);
      const use = (k, sel, key) => pts => { d[key] = pts; d[sel] = els[sel].value = 'drawn'; show(); };
      pad([['Use as leaf', use(0, 'leafShape', 'leafPts')], ['Use as flower', use(0, 'petals', 'flowerPts')], ['Use as fruit', use(0, 'fruitShape', 'fruitPts')]]);
      const r = row(); btn(r, 'Plant it', () => { N.plants.push(N.plant(Object.assign({}, d, { x: LS.camera.x + Math.random() * 160 - 80 }))); sheet.style.display = 'none'; });
      const name = input('Design name', 'text', '', { maxLength: 24 }), saved = row();
      const list = () => { saved.innerHTML = ''; store('ls-plants').forEach(s => btn(saved, s.name, () => { Object.assign(d, s.d); for (const k in els) els[k].value = d[k]; show(); })); };
      btn(r, 'Save design', () => { const n = name.value.trim() || 'My plant'; store('ls-plants', store('ls-plants').filter(s => s.name !== n).concat({ name: n, d }).slice(-12)); list(); });
      list(); show();
    },
    Clouds() {
      let pts = null; const kind = pick('Weather', ['white', 'rain', 'storm'], 'white'), r = row();
      const add = shape => { N.clouds.push(N.sel = Object.assign(spot(230), { s: 1, type: kind.value, shape, pts })); };
      ['puffy', 'flat', 'wispy', 'tower'].forEach(shape => { const b = btn(r, '', () => add(shape)), c = mk('canvas', 'display:block'); c.width = 100; c.height = 60; const x = c.getContext('2d'); x.translate(50, 32); x.scale(.55, .55); N.cloudShape(x, { shape }, '#fff'); b.append(c, shape); });
      pad([['Make cloud from drawing', p => { pts = p; add('drawn'); }]]);
    },
    Text() {
      const t = input('Words, numbers, ?!', 'text', '', { maxLength: 80 }), c = input('Colour', 'color', '#1f5bff');
      btn(row(), 'Add text', () => { if (t.value.trim()) N.texts.push(N.sel = Object.assign(spot(90), { s: 1, text: t.value, col: c.value })); });
      sheet.appendChild(mk('small', '', 'Drag text or clouds to move them.'));
    },
    Poses() {
      const n = LS.npc.selected; if (!n || n.look.kind === 'creature') return sheet.appendChild(mk('p', '', 'Tap a person first, then open Poses.'));
      const r = row(); ['stand', 'crouch', 'bend', 'kneel', 'sit', 'lie'].forEach(p => btn(r, p, () => { n.pose = p === 'stand' ? null : p; sheet.style.display = 'none'; }));
    }
  };
  let open = null;
  Object.keys(pages).forEach(k => btn(bar, k, () => { if (open === k && sheet.style.display === 'block') { sheet.style.display = 'none'; return; } open = k; sheet.innerHTML = ''; sheet.style.display = 'block'; btn(row(), 'Close', () => sheet.style.display = 'none'); pages[k](); }));
  const edit = [['Bigger', 1.2], ['Smaller', 1 / 1.2], ['Delete', 0]].map(([l, k]) => btn(bar, l, () => { const o = N.sel; if (!o) return; if (!k) N.remove(o); else if (o.leaf) o.h = Math.max(40, Math.min(260, o.h * k)); else o.s = Math.max(.4, Math.min(4, o.s * k)); }));
  setInterval(() => edit.forEach(b => b.style.display = N.sel ? '' : 'none'), 200);
})();
