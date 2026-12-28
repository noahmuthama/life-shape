// Top toolbar, styled like the bottom one: time, plants, clouds, text, poses.
(function () {
  const N = LS.nature, mk = (t, cls, css, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (css) e.style.cssText = css; if (html) e.innerHTML = html; return e; };
  const top = 'calc(max(10px,env(safe-area-inset-top))';
  const bar = mk('nav', 'rail', `position:fixed;top:${top});bottom:auto;left:64px;right:auto;transform:none;max-width:calc(100vw - 72px);width:max-content;flex-direction:row;overflow-x:auto;touch-action:pan-x;justify-content:flex-start;z-index:42`);
  const sheet = mk('div', 'fly', `position:fixed;top:${top} + 72px);left:auto;right:8px;bottom:auto;transform:none;width:min(320px,calc(100vw - 16px));max-height:55vh;flex-direction:column;flex-wrap:nowrap;justify-content:flex-start;align-items:stretch;overflow:auto;z-index:45;display:none`);
  const note = mk('div', 'fly', 'position:fixed;left:50%;right:auto;top:auto;bottom:100px;transform:translateX(-50%);width:max-content;max-width:90vw;z-index:46;display:none;align-items:center');
  const climb = mk('button', 'btn', 'display:none;flex-shrink:0;min-width:110px;min-height:48px');
  document.body.append(bar, sheet, note);
  const dock = document.getElementById('dock'), dockBtn = document.getElementById('dockBtn');   // keep action buttons below the top toolbar
  dock.appendChild(climb); dockBtn.style.top = `${top} + 72px)`; dock.style.top = `${top} + 122px)`; dock.style.maxHeight = 'calc(100dvh - 350px)';
  const icon = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
  const tile = (to, label, pic, fn) => { const b = mk('button', 'cat', 'flex:0 0 auto', pic + label); if (!pic) b.style.cssText += ';width:auto;min-height:44px;padding:4px 12px;border-color:var(--line)'; b.onclick = () => fn(b); to.appendChild(b); return b; };
  const row = () => sheet.appendChild(mk('div', '', 'display:flex;flex-wrap:wrap;gap:6px;flex-shrink:0'));
  const art = draw => { const c = mk('canvas', '', 'display:block'); c.width = c.height = 64; draw(c.getContext('2d')); return c; };
  const pic = (to, label, draw, fn) => { const b = tile(to, label, '', fn); b.style.cssText += ';width:80px;border-color:var(--line)'; b.prepend(art(draw)); return b; };
  const input = (label, type, val, extra) => { const l = mk('label', '', 'display:block;flex-shrink:0', label + ' '), i = mk('input', '', type === 'number' ? 'width:80px' : ''); i.type = type; Object.assign(i, extra); i.value = val; l.appendChild(i); sheet.appendChild(l); return i; };
  const pick = (label, opts, val) => { const l = mk('label', '', 'display:block;flex-shrink:0', label + ' '), s = mk('select'); opts.forEach(o => s.add(new Option(o, o))); s.value = val; l.appendChild(s); sheet.appendChild(l); return s; };
  const store = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, JSON.stringify(v)); return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } };
  const close = () => sheet.style.display = 'none';
  function place(what, count, fn) {   // the user taps where each one goes
    close(); let left = Math.max(1, Math.min(50, Math.round(count) || 1));
    const stop = () => { N.placing = null; note.style.display = 'none'; };
    const tell = () => { note.innerHTML = `<span>Tap where to ${what} (${left} left)</span>`; tile(note, 'Stop', '', stop); note.style.display = 'flex'; };
    N.placing = p => { fn(p); if (--left) tell(); else stop(); }; tell();
  }
  function tabs(names, fns) { const r = row(), body = []; names.forEach((n, i) => tile(r, n, '', () => open_(i))); const start = sheet.children.length; function open_(i) { while (sheet.children.length > start) sheet.lastChild.remove(); [...r.children].forEach((b, j) => { b.setAttribute('aria-pressed', i === j); b.style.color = 'var(--text)'; }); fns[i](); } open_(0); }
  function pad(done) {
    const c = mk('canvas', '', 'width:160px;height:160px;flex-shrink:0;align-self:center;background:#fff;border:2px dashed #888;border-radius:8px;touch-action:none'); c.width = c.height = 160; sheet.appendChild(c);
    const x = c.getContext('2d'); let pts = [], on = false;
    const add = e => { const r = c.getBoundingClientRect(), a = e.clientX - r.left, b = e.clientY - r.top; if (pts.length < 80) pts.push([a / 80 - 1, b / 80 - 1]); x.lineTo(a, b); x.stroke(); };
    c.onpointerdown = e => { pts = []; on = true; c.setPointerCapture(e.pointerId); x.clearRect(0, 0, 160, 160); x.lineWidth = 3; x.beginPath(); add(e); };
    c.onpointermove = e => { if (on) add(e); }; c.onpointerup = () => { on = false; if (pts.length > 4) done(pts.slice()); };
  }
  const BASE = { stem: 'tree', leafShape: 'oval', fruitShape: 'round', petals: '5', leaf: '#1fa971', flower: '#ff7eb6', fruit: '#e8453c', h: 130 };
  const TEMPLATES = { Apple: {}, Maize: { stem: 'maize', leafShape: 'pointed', fruitShape: 'long', fruit: '#f5c518', flower: '#d9b44a', h: 110 }, Berry: { stem: 'bush', fruitShape: 'cluster', fruit: '#6b3fa0', h: 70 }, Grape: { stem: 'vine', leafShape: 'round', fruitShape: 'cluster', fruit: '#7b4bb3' }, Mango: { leafShape: 'pointed', fruitShape: 'heart', fruit: '#f59f00', h: 200 }, Cactus: { stem: 'cactus', h: 100 } };
  const mini = d => c => { c.translate(32, 62); const p = N.plant(Object.assign({}, BASE, d, { g: 1, f: 1, h: 100 })); c.scale(.42, .42); N.drawPlant(c, p); };
  function person(c, x, s) { c.strokeStyle = c.fillStyle = '#000'; c.lineWidth = 4 * s; c.lineCap = 'round'; const L = (a, b, d, e) => { c.beginPath(); c.moveTo(x + a * s, b * s); c.lineTo(x + d * s, e * s); c.stroke(); }; L(0, -26, 0, -50); L(0, -26, -8, 0); L(0, -26, 8, 0); L(0, -44, -10, -28); L(0, -44, 10, -28); c.beginPath(); c.arc(x, -57 * s, 7.5 * s, 0, 7); c.fill(); }
  function sowing(d) {   // preview beside a person, then pour seeds
    const view = mk('canvas', '', 'align-self:center;flex-shrink:0;background:#eef3ff;border-radius:8px'); view.width = 240; view.height = 200; sheet.appendChild(view);
    const tall = input('Grows to (× a person)', 'number', (d.h / 65).toFixed(1), { min: .2, step: .5 }), seeds = input('How many seeds', 'number', 3, { min: 1, max: 50 });
    const show = () => { d.h = Math.max(10, (+tall.value || 1) * 65); const c = view.getContext('2d'), k = Math.min(1.4, 150 / Math.max(65, d.h)); c.clearRect(0, 0, 240, 200); c.save(); c.translate(0, 192); person(c, 30, k); c.translate(145, 0); c.scale(k, k); N.drawPlant(c, N.plant(Object.assign({}, d, { g: 1, f: 1 }))); c.restore(); };
    tall.oninput = show; show();
    tile(row(), 'Pour seeds', icon('<path d="M12 3v6M8 12v3M16 12v3M12 17v4"/>'), () => { show(); const n = +seeds.value || 1, spread = Math.max(30, d.h * .5); place('pour the seeds', 1, p => { for (let i = 0; i < Math.min(50, Math.max(1, n)); i++) N.seeds.push({ x: p.x + (i - (n - 1) / 2) * spread, y: Math.min(-5, p.y) - Math.random() * 30, vy: 0, d: Object.assign({}, d) }); }); });
    return show;
  }
  const pages = {
    'Day/Night': ['<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>', () => {
      const r = row(); [['Sunrise', 6.3], ['Day', 11], ['Sunset', 17.7], ['Night', 22]].forEach(([l, t]) => tile(r, l, '', () => { N.time = t; N.frozen = f.checked = true; s.value = t; }));
      const s = input('Any time', 'range', N.time, { min: 0, max: 23.9, step: .1 }), f = input('Stay at this time', 'checkbox', ''); f.checked = N.frozen;
      s.oninput = () => { N.time = +s.value; N.frozen = f.checked = true; }; f.onchange = () => N.frozen = f.checked;
    }],
    Plants: ['<path d="M12 22V11M12 14c-5 0-7-3-7-7 5 0 7 3 7 7zM12 11c0-5 3-8 8-8 0 5-3 8-8 8z"/>', () => tabs(['Templates', 'Draw my own'], [
      () => { const r = row(), mine = store('ls-plants'); let show; const d = Object.assign({}, BASE); Object.entries(TEMPLATES).map(([n, t]) => [n, t]).concat(mine.map(m => [m.name, m.d])).forEach(([n, t]) => pic(r, n, mini(t), () => { sheet.querySelectorAll('.sow').forEach(e => e.remove()); const at = sheet.children.length; sowing(Object.assign({}, BASE, t)); [...sheet.children].slice(at).forEach(e => e.classList.add('sow')); })); },
      () => { const d = Object.assign({}, BASE, { leafShape: 'drawn', petals: 'drawn', fruitShape: 'drawn' }), part = pick('I am drawing the', ['leaf', 'flower', 'fruit'], 'leaf'), stem = pick('Stem', ['tree', 'bush', 'vine', 'maize', 'cactus'], 'tree'); let show;
        pad(p => { d[part.value + 'Pts'] = p; show(); }); stem.oninput = () => { d.stem = stem.value; show(); };
        ['leaf', 'flower', 'fruit'].forEach(k => { const i = input(k + ' colour', 'color', d[k]); i.oninput = () => { d[k] = i.value; show(); }; });
        show = sowing(d); const name = input('Design name', 'text', '', { maxLength: 24 });
        tile(row(), 'Save', '', b => { const n = name.value.trim() || 'My plant'; store('ls-plants', store('ls-plants').filter(s => s.name !== n).concat({ name: n, d }).slice(-12)); b.textContent = 'Saved'; }); }
    ])],
    Clouds: ['<path d="M7 18a5 5 0 0 1 0-10 6 6 0 0 1 11 2 4 4 0 0 1-1 8z"/>', () => {
      const kind = pick('Weather', ['white', 'rain', 'storm'], 'white'), many = input('How many', 'number', 1, { min: 1, max: 50 });
      const add = (shape, pts) => place('put the cloud', many.value, p => N.clouds.push(N.sel = { x: p.x, y: Math.min(-60, p.y), s: 1, type: kind.value, shape, pts }));
      tabs(['Templates', 'Draw my own'], [() => { const r = row(); ['puffy', 'flat', 'wispy', 'tower'].forEach(s => pic(r, s, c => { c.fillStyle = '#5b8cff'; c.translate(32, 36); c.scale(.36, .36); N.cloudShape(c, { shape: s }, '#5b8cff'); }, () => add(s, null))); }, () => pad(p => add('drawn', p))]);
    }],
    Text: ['<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', () => {
      const t = input('Words, numbers, ?!', 'text', '', { maxLength: 80 }), col = input('Colour', 'color', '#1f5bff'), many = input('How many', 'number', 1, { min: 1, max: 50 });
      tile(row(), 'Place it', '', () => { if (t.value.trim()) place('put the text', many.value, p => N.texts.push(N.sel = { x: p.x, y: Math.min(-20, p.y), s: 1, text: t.value, col: col.value })); });
    }],
    Poses: ['<circle cx="12" cy="5" r="3"/><path d="M12 8v7l-5 2M12 15l5 6M7 11h10"/>', () => {
      const n = LS.npc.selected; if (!n || n.look.kind === 'creature') return sheet.appendChild(mk('p', '', '', 'Tap a person first, then open Poses.'));
      const r = row(); ['stand', 'crouch', 'bend', 'kneel', 'sit', 'lie'].forEach(p => tile(r, p, '', () => { n.pose = p === 'stand' ? null : p; close(); }));
    }]
  };
  let open = null, hidden = false;
  const items = Object.entries(pages).map(([k, [d, fn]]) => tile(bar, k, icon(d), () => { const same = open === k && sheet.style.display !== 'none'; close(); if (same) return; open = k; sheet.innerHTML = ''; sheet.style.display = 'flex'; tile(row(), 'Close', '', close); fn(); }));
  const edit = [['Bigger', 1.25], ['Smaller', .8], ['Delete', 0]].map(([l, k]) => tile(bar, l, icon(k > 1 ? '<path d="M12 5v14M5 12h14"/>' : k ? '<path d="M5 12h14"/>' : '<path d="M6 6l12 12M18 6L6 18"/>'), () => { const o = N.sel; if (!o) return; if (!k) N.remove(o); else if (o.leaf) o.h = Math.max(10, o.h * k); else o.s = Math.max(.2, o.s * k); }));
  const toggle = tile(bar, 'Hide', icon('<path d="M15 5l-7 7 7 7"/>'), b => { hidden = !hidden; close(); items.forEach(i => i.style.display = hidden ? 'none' : ''); b.innerHTML = icon(hidden ? '<path d="M9 5l7 7-7 7"/>' : '<path d="M15 5l-7 7 7 7"/>') + (hidden ? 'Show' : 'Hide'); });
  bar.prepend(toggle);
  climb.onclick = () => { const n = LS.npc.selected; if (!n) return; if (n.climb) n.climb = null; else { const p = N.tree(n); if (p) { n.pose = null; n.climb = { p, up: 0 }; } } };
  setInterval(() => { edit.forEach(b => b.style.display = N.sel && !hidden ? '' : 'none'); const n = LS.npc.selected, ok = n && n.look.kind !== 'creature' && !n.ride && (n.climb || N.tree(n)); climb.style.display = ok ? '' : 'none'; if (ok) climb.textContent = n.climb ? 'Get down' : 'Climb'; }, 200);

  // Objects gallery: everything in the world, what is selected, and ways to change it.
  let onScreen = true;
  const kindName = o => o.veh ? LS.vehicles.types[o.veh][0] : 'Shape';
  function everything() {
    const list = [], add = (ref, type, name, x, y, draw, h, w) => list.push({ ref, type, name, x, y, draw, h, w });
    LS.objects.forEach(o => { const b = o.body.bounds; add(o, 'object', kindName(o), o.body.position.x, o.body.position.y, c => {
      c.translate(-o.body.position.x, -o.body.position.y);
      if (o.ex && o.ex.parts) { c.translate(o.body.position.x, o.body.position.y); o.ex.parts.forEach(q => LS.parts.draw(c, q)); return; }
      c.fillStyle = o.color || '#1f5bff'; c.beginPath(); (o.body.parts.length > 1 ? o.body.parts.slice(1) : [o.body]).forEach(q => { q.vertices.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](v.x, v.y)); c.closePath(); }); c.fill(); if (o.veh) { LS.vehicles.body(c, o); } }, b.max.y - b.min.y, b.max.x - b.min.x); });
    LS.npc.list.forEach(n => { const b = n.body.bounds, h = b.max.y - b.min.y; add(n, 'npc', n.look.kind === 'creature' ? 'Creature' : 'Person', n.body.position.x, n.body.position.y, c => { c.translate(-n.body.position.x, -n.body.position.y); LS.npc.figure(c, n, 0); }, h, Math.max(40, b.max.x - b.min.x)); });
    LS.buildings.list.forEach(b => { const w = b.width || 260, h = 90 * (b.floors || 1); add(b, 'building', LS.buildings.types[b.t] || 'Building', b.x, -h / 2, c => { c.fillStyle = b.color || '#5b8cff'; c.fillRect(-w / 2, -h / 2, w, h); c.beginPath(); c.moveTo(-w / 2, -h / 2); c.lineTo(0, -h / 2 - 50); c.lineTo(w / 2, -h / 2); c.fill(); }, h + 100, w); });
    N.plants.forEach(q => { const h = q.h * Math.max(.2, q.g); add(q, 'plant', 'Plant', q.x, -h / 2, c => { c.translate(0, h / 2); N.drawPlant(c, q); }, h * 1.4, h); });
    N.clouds.forEach(q => add(q, 'cloud', 'Cloud', q.x, q.y, c => { c.scale(q.s, q.s); N.cloudShape(c, q, '#5b8cff'); }, 100 * q.s, 170 * q.s));
    N.texts.forEach(q => add(q, 'text', q.text.slice(0, 10), q.x, q.y, c => { c.font = 'bold 28px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = q.col; c.scale(q.s, q.s); c.fillText(q.text, 0, 0); }, 36 * q.s, (q.wide || 80)));
    return list;
  }
  const isSel = it => it.type === 'object' ? LS.selected === it.ref : it.type === 'npc' ? LS.npc.selected === it.ref : it.type === 'building' ? LS.buildings.cur === it.ref : N.sel === it.ref;
  function choose(it) {
    N.sel = null; LS.buildings.cur = null;
    if (it.type === 'npc') LS.selectPerson(it.ref); else { LS.select(it.type === 'object' ? it.ref : null); if (it.type === 'building') LS.buildings.cur = it.ref; else if (it.type !== 'object') N.sel = it.ref; }
    LS.camera.x = it.x; LS.camera.y = it.y; gallery();
  }
  function details(it) {
    const q = it.ref; sheet.appendChild(mk('b', '', 'flex-shrink:0')).textContent = 'Selected: ' + it.name;
    const field = (label, type, key, obj = q, extra) => { const i = input(label, type, obj[key], extra); i.oninput = () => { if (type === 'number') { if (+i.value > 0) obj[key] = +i.value; } else obj[key] = i.value; }; };
    if (it.type === 'plant') { field('Full height', 'number', 'h'); field('Leaf colour', 'color', 'leaf'); field('Flower colour', 'color', 'flower'); field('Fruit colour', 'color', 'fruit'); }
    if (it.type === 'cloud') { const w = pick('Weather', ['white', 'rain', 'storm'], q.type); w.oninput = () => q.type = w.value; field('Size', 'number', 's', q, { step: .2 }); }
    if (it.type === 'text') { field('Words', 'text', 'text'); field('Colour', 'color', 'col'); field('Size', 'number', 's', q, { step: .2 }); }
    if (it.type === 'building') field('Colour', 'color', 'color');
    const r = row(), act = (label, fn) => tile(r, label, '', fn);
    if (it.type === 'object' || it.type === 'npc') act('Properties', () => { close(); LS.panel.toggle(true); });
    if (it.type === 'object' && q.ex && q.ex.parts) act('Edit design', () => { close(); LS.builder('vehicle', q); });
    else if (it.type === 'object') { act('Edit points', () => { close(); LS.editor.start(q); }); act('Duplicate', () => { LS.duplicate(); gallery(); }); }
    if (it.type === 'npc' && q.look.kind === 'creature') act('Edit creature', () => { close(); LS.maker.open('creature', q); });
    if (it.type === 'building' && q.parts && q.parts.length) act('Edit design', () => { close(); LS.builder('building', q); });
    act('Delete', () => { if (it.type === 'object') LS.model.remove(q); else if (it.type === 'npc') { LS.select(null); LS.npc.remove(q); } else if (it.type === 'building') LS.buildings.remove(q); else N.remove(q); gallery(); });
  }
  function gallery() {
    const keep = sheet.scrollTop; open = 'Objects'; sheet.innerHTML = ''; sheet.style.display = 'flex';
    const head = row(); tile(head, 'Close', '', close); [['On screen', true], ['All', false]].forEach(([l, v]) => { const t = tile(head, l, '', () => { onScreen = v; gallery(); }); t.setAttribute('aria-pressed', onScreen === v); t.style.color = 'var(--text)'; });
    const a = LS.camera.toWorld(0, 0), z = LS.camera.toWorld(LS.camera.W, LS.camera.H), all = everything();
    const list = all.filter(i => !onScreen || (i.x + i.w / 2 > a.x && i.x - i.w / 2 < z.x && i.y + i.h / 2 > a.y && i.y - i.h / 2 < z.y));
    const sel = all.find(isSel); if (sel) details(sel);
    const grid = row(); if (!list.length) grid.textContent = 'Nothing here yet.';
    list.forEach(it => { const b = pic(grid, '', c => { const k = Math.min(1.5, 56 / Math.max(it.w, it.h, 1)); c.translate(32, 32); c.scale(k, k); try { it.draw(c); } catch (e) { console.warn(e); } }, () => choose(it)); b.appendChild(document.createTextNode(it.name)); if (isSel(it)) { b.style.borderColor = '#f5b700'; b.style.borderWidth = '3px'; } });
    sheet.scrollTop = keep;
  }
  const menuBtn = mk('button'); menuBtn.id = 'mObjects'; menuBtn.textContent = 'Objects';
  document.getElementById('mHome').before(menuBtn);
  menuBtn.onclick = () => { document.getElementById('menu').classList.add('hidden'); gallery(); };
})();