// An open drawing space: add shapes, give each a role, drag to move, drag the yellow corner to resize, or type exact values.
LS.parts = {
  roles: ['wall', 'window', 'door', 'roof', 'floor', 'stairs', 'furniture', 'feature', 'body', 'wheel', 'seat', 'light', 'thruster', 'arm', 'leg', 'drill'],
  clean(a) { const n = (v, lo, hi) => LS.utils.clamp(+v || 0, lo, hi); return (Array.isArray(a) ? a : []).slice(0, 400).map(p => { const role = this.roles.includes(p.role) ? p.role : p.k === 'wheel' || p.k === 'seat' ? p.k : p.in ? 'furniture' : 'feature';
    return { role, k: ['rect', 'circle', 'tri'].includes(p.k) ? p.k : role === 'wheel' ? 'circle' : 'rect', x: n(p.x, -2000, 2000), y: n(p.y, -2000, 200), w: n(p.w, 4, 2000), h: n(p.h, 4, 2000), r: n(p.r, -180, 180), c: /^#[0-9a-f]{6}$/i.test(p.c) ? p.c : '#1f5bff', in: !!p.in, flip: !!p.flip }; }); },
  points(p) { const w = p.w / 2, h = p.h / 2, a = p.r * Math.PI / 180, q = p.k === 'tri' ? [[0, -h], [w, h], [-w, h]] : [[-w, -h], [w, -h], [w, h], [-w, h]]; return q.map(([x, y]) => ({ x: p.x + x * Math.cos(a) - y * Math.sin(a), y: p.y + x * Math.sin(a) + y * Math.cos(a) })); },
  path(ctx, p) { if (p.k === 'circle') { ctx.moveTo(p.x + p.w / 2, p.y); ctx.ellipse(p.x, p.y, p.w / 2, p.h / 2, p.r * Math.PI / 180, 0, 7); } else { this.points(p).forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); } },
  extra(ctx, p, spin) {
    const w = p.w / 2, h = p.h / 2; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r * Math.PI / 180); ctx.fillStyle = p.c; ctx.strokeStyle = '#0a1b3d'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    const poly = a => { ctx.beginPath(); a.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke(); };
    if (p.role === 'thruster') { poly([[-w * .6, -h], [w * .6, -h], [w * .6, h * .2], [w, h], [-w, h], [-w * .6, h * .2]]); }
    else if (p.role === 'drill') { poly([[-w, -h], [w, -h], [0, h]]); for (let i = 0; i < 3; i++) { const y = -h + p.h * (i + .5) / 3.5, x = w * (1 - (y + h) / p.h); ctx.beginPath(); ctx.moveTo(-x, y); ctx.lineTo(x, y + 4); ctx.stroke(); } }
    else if (p.role === 'arm') { poly([[-w, h], [-w * .6, -h * .2], [w * .6, -h * .2], [w, h]]); ctx.beginPath(); ctx.arc(0, -h * .3, w * .5, 0, 7); ctx.fill(); ctx.stroke(); }
    else { const s = Math.sin(spin || 0) * p.w * .6, kx = w + s * .5, path = () => { ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(kx, 0); ctx.lineTo(s, h); ctx.stroke(); };
      ctx.lineWidth = 9; path(); ctx.strokeStyle = p.c; ctx.lineWidth = 5; path(); ctx.strokeStyle = '#0a1b3d'; ctx.lineWidth = 2; poly([[s - w, h], [s + w, h], [s + w * .5, h - 5], [s - w * .5, h - 5]]); }
    ctx.restore();
  },
  draw(ctx, p, spin) {
    if (['thruster', 'arm', 'leg', 'drill'].includes(p.role)) return this.extra(ctx, p, spin);
    const wheel = p.role === 'wheel'; ctx.fillStyle = wheel ? '#c9d1e0' : p.c; ctx.strokeStyle = '#0a1b3d'; ctx.lineWidth = wheel ? 4 : 1.5; ctx.beginPath(); this.path(ctx, p); ctx.fill(); ctx.stroke();
    if (wheel) { const a = spin || 0; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a) * p.w / 2, p.y + Math.sin(a) * p.h / 2); ctx.stroke(); }
  }
};
LS.builder = function (kind, edit) {
  const car = kind === 'vehicle', looks = { wall: '#5b8cff', window: '#bfe0ff', door: '#7a4a21', roof: '#e8453c', floor: '#8b93a3', stairs: '#8b93a3', furniture: '#f5b700', feature: '#9b5de5', body: '#1f5bff', wheel: '#c9d1e0', seat: '#d6ecff', light: '#ffe27a', thruster: '#8b93a3', arm: '#f5b700', leg: '#c9d1e0', drill: '#8b93a3' };
  const size = { wall: [260, 180], window: [44, 44], door: [40, 72], roof: [290, 60], floor: [180, 10], stairs: [130, 100], furniture: [50, 30], feature: [40, 40], body: [140, 30], wheel: [32, 32], seat: [30, 24], light: [8, 10], thruster: [24, 34], arm: [26, 24], leg: [16, 54], drill: [28, 46] };
  // a new design starts from a ready-made car or house, so the drawing space is never blank
  const P = (role, x, y, w, h, k) => ({ role, k: k || 'rect', x, y, w, h, c: looks[role] });
  const starter = () => car ? [P('body', 0, -31, 140, 30), P('body', -5, -61, 70, 30), P('window', 10, -61, 30, 20), P('seat', -20, -58, 30, 24), P('wheel', -45, -16, 32, 32, 'circle'), P('wheel', 45, -16, 32, 32, 'circle')] : LS.buildings.preset('house');
  const parts = LS.parts.clean(edit ? (car ? edit.ex.parts : edit.parts) : starter());
  let inside = false, sel = -1, zoom = car ? 2 : 1, panX = 0, panY = 0, drag = null;
  const el = document.createElement('div'); el.id = 'builder';
  el.innerHTML = `<div class="bbar">${car ? '<strong>Your vehicle</strong>' : '<select data-tab><option value="0">Exterior</option><option value="1">Interior</option></select><select data-cars aria-label="Cars"><option value="pass">Cars drive past</option><option value="over">Cars drive over</option><option value="solid">Cars stop at wall</option></select>'}<select data-role></select><select data-shape><option value="rect">Box</option><option value="circle">Round</option><option value="tri">Triangle</option></select><button class="btn" data-add>Add</button><input data-zoom type="range" min="0.3" max="4" step="0.1" value="${zoom}" aria-label="Zoom"><button class="btn ghost" data-back>Undo</button><button class="btn ghost" data-clear>Start empty</button><button class="btn" data-ok>${edit ? 'Save' : 'Add to world'}</button><button class="btn ghost" data-x>Close</button></div><canvas></canvas>
  <div class="bbar bsel"><label>Length <input data-k="w" type="number"></label><label>Height <input data-k="h" type="number"></label><label>Turn <input data-k="r" type="number" step="5"></label><label>Colour <input data-k="c" type="color"></label><label class="bflip">Flip <input data-k="flip" type="checkbox"></label><button class="btn ghost" data-dup>Copy</button><button class="btn ghost" data-del>Delete</button></div><p class="bhint"></p>`;
  document.body.appendChild(el);
  const past = [], keep = () => { const s = JSON.stringify(parts); if (s !== past[past.length - 1]) past.push(s); if (past.length > 60) past.shift(); };
  el.addEventListener('pointerdown', e => { if (e.target.dataset.back === undefined) keep(); }, true);
  const q = s => el.querySelector(s), cv = q('canvas'), ctx = cv.getContext('2d');
  const panel = () => { const p = parts[sel]; q('.bsel').style.visibility = p ? 'visible' : 'hidden'; if (!p) return; el.querySelectorAll('[data-k]').forEach(i => i[i.type === 'checkbox' ? 'checked' : 'value'] = typeof p[i.dataset.k] === 'number' ? Math.round(p[i.dataset.k]) : p[i.dataset.k]); q('.bflip').style.display = p.role === 'stairs' ? '' : 'none'; };
  const tab = () => { const roles = car ? ['body', 'window', 'seat', 'wheel', 'light', 'thruster', 'arm', 'leg', 'drill', 'feature'] : inside ? ['floor', 'wall', 'stairs', 'furniture', 'feature'] : ['wall', 'window', 'door', 'roof', 'feature']; q('[data-role]').innerHTML = roles.map(r => `<option>${r}</option>`).join(''); q('.bhint').textContent = car ? 'Drag a shape to move it, or drag its yellow dot to resize. Press Add for more. Driving: ▲ fires thrusters, ▼ runs drills. Legs replace wheels.' : inside ? 'Floors hold people, walls block them, stairs can be climbed, furniture can be moved.' : 'Walls set the size of the building. Add a door so people can get in.'; sel = -1; panel(); };
  const view = () => ({ x: cv.width / 2 + panX, y: cv.height * .85 + panY });
  const loop = () => { if (!el.isConnected) return; if (cv.width !== cv.clientWidth || cv.height !== cv.clientHeight) { cv.width = cv.clientWidth; cv.height = cv.clientHeight; }
    const v = view(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.setTransform(zoom, 0, 0, zoom, v.x, v.y); ctx.fillStyle = '#000'; ctx.fillRect(-5000, 0, 10000, 3);
    ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.beginPath(); const px = car ? -130 : -230; ctx.moveTo(px - 7, 0); ctx.lineTo(px, -22); ctx.lineTo(px + 7, 0); ctx.moveTo(px, -22); ctx.lineTo(px, -52); ctx.stroke(); ctx.beginPath(); ctx.arc(px, -59, 7, 0, 7); ctx.stroke();   // a person, for size
    parts.forEach(p => { ctx.globalAlpha = car || p.in === inside ? 1 : .2; LS.parts.draw(ctx, p); }); ctx.globalAlpha = 1;
    const p = parts[sel]; if (p) { ctx.strokeStyle = '#f5b700'; ctx.lineWidth = 2 / zoom; ctx.strokeRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h); ctx.fillStyle = '#f5b700'; ctx.beginPath(); ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 8 / zoom, 0, 7); ctx.fill(); }
    requestAnimationFrame(loop); };
  const at = e => { const r = cv.getBoundingClientRect(), v = view(); return { x: (e.clientX - r.left - v.x) / zoom, y: (e.clientY - r.top - v.y) / zoom, sx: e.clientX, sy: e.clientY }; };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); const m = at(e), p = parts[sel];
    if (p && Math.hypot(m.x - p.x - p.w / 2, m.y - p.y - p.h / 2) < 14 / zoom) return drag = { size: true, l: p.x - p.w / 2, t: p.y - p.h / 2 };
    sel = -1; for (let i = parts.length - 1; i >= 0; i--) { const s = parts[i]; if ((car || s.in === inside) && Math.abs(m.x - s.x) < s.w / 2 + 3 && Math.abs(m.y - s.y) < s.h / 2 + 3) { sel = i; drag = { dx: s.x - m.x, dy: s.y - m.y }; break; } }
    if (sel < 0) drag = { pan: true, sx: m.sx - panX, sy: m.sy - panY }; panel(); };
  cv.onpointermove = e => { if (!drag) return; const m = at(e), p = parts[sel];
    if (drag.pan) { panX = m.sx - drag.sx; panY = m.sy - drag.sy; return; }
    if (drag.size) { p.w = Math.max(6, m.x - drag.l); p.h = Math.max(6, m.y - drag.t); p.x = drag.l + p.w / 2; p.y = drag.t + p.h / 2; } else { p.x = Math.round((m.x + drag.dx) / 5) * 5; p.y = Math.round((m.y + drag.dy) / 5) * 5; }
    panel(); };
  cv.onpointerup = cv.onpointercancel = () => drag = null;
  cv.onwheel = e => { e.preventDefault(); zoom = LS.utils.clamp(zoom * Math.exp(-e.deltaY * .001), .3, 4); q('[data-zoom]').value = zoom; };
  el.oninput = e => { const t = e.target, k = t.dataset.k; if (t.dataset.zoom !== undefined) zoom = +t.value; if (t.dataset.tab !== undefined) { inside = t.value === '1'; tab(); } const p = parts[sel]; if (!k || !p) return;
    if (t.type === 'number') { if (t.value !== '') p[k] = k === 'r' ? +t.value : Math.max(4, +t.value); } else p[k] = t.type === 'checkbox' ? t.checked : t.value; };
  el.onclick = e => { const d = e.target.dataset;
    if (d.x !== undefined) return el.remove();
    if (d.back !== undefined) { const now = JSON.stringify(parts); let s; while ((s = past.pop()) === now); if (s) parts.splice(0, parts.length, ...JSON.parse(s)); sel = -1; return panel(); }
    if (d.add !== undefined) { const role = q('[data-role]').value, [w, h] = size[role]; parts.push({ role, k: role === 'wheel' ? 'circle' : role === 'stairs' ? 'rect' : q('[data-shape]').value, x: -panX / zoom, y: -h / 2 - (role === 'roof' ? 180 : 0), w, h, r: 0, c: looks[role], in: inside, flip: false }); sel = parts.length - 1; panel(); }
    if (d.dup !== undefined && parts[sel]) { parts.push(Object.assign({}, parts[sel], { x: parts[sel].x + 20, y: parts[sel].y - 20 })); sel = parts.length - 1; panel(); }
    if (d.del !== undefined) { parts.splice(sel, 1); sel = -1; panel(); }
    if (d.clear !== undefined && confirm('Remove all shapes?')) { parts.length = 0; sel = -1; panel(); }
    if (d.ok === undefined) return;
    const list = LS.parts.clean(parts), c = LS.camera.toWorld(LS.camera.W / 2, 0);
    if (car) {
      const body = list.filter(p => p.role === 'body'); if (!body.length) return alert('Add at least one body shape.');
      const hull = Matter.Vertices.hull(body.flatMap(p => LS.parts.points(p))), m = Matter.Vertices.centre(hull); list.forEach(p => { p.x -= m.x; p.y -= m.y; });
      if (edit && LS.objects.includes(edit)) { (edit.riders || []).slice().forEach(n => LS.vehicles.exit(n)); LS.model.remove(edit); }
      const touch = edit && edit.ex.contact;
      LS.vehicles.add('custom', { d: hull.map(v => `${Math.round(v.x - m.x)},${Math.round(v.y - m.y)}`).join(' '), parts: list, cap: list.filter(p => p.role === 'seat').length });
      if (touch) LS.selected.ex.contact = true;
    } else if (edit) { const made = LS.buildings.add('custom', { parts: list }, edit.x); made.open = edit.open; made.cars = q('[data-cars]').value; LS.buildings.remove(edit); LS.buildings.cur = made; }
    else LS.buildings.add('custom', { parts: list.length ? list : undefined }, c.x).cars = q('[data-cars]').value;
    el.remove();
  };
  if (!car && edit) q('[data-cars]').value = edit.cars;
  tab(); requestAnimationFrame(loop);
};
