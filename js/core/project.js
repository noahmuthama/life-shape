// Library: categories > animations (each its own autosaved world). Scene: saved start state, reset, speed.
LS.scene = {
  start: null, speed: 1,
  save() { const d = LS.project.serialize(); d.start = null; this.start = JSON.parse(JSON.stringify(d)); },
  reset() { if (!this.start) return alert('Save the start of the scene first.'); const s = this.start; LS.project.apply(JSON.parse(JSON.stringify(Object.assign({}, s, { camera: LS.camera })))); this.start = s; },
  cycle() { const a = [.25, .5, 1, 2]; this.speed = a[(a.indexOf(this.speed) + 1) % a.length]; }
};
LS.project = {
  key: null, last: '',
  serialize() {
    const c = LS.camera, g = LS.world.settings;
    return { t: Date.now(), camera: { x: c.x, y: c.y, zoom: c.zoom }, gravity: { x: g.x, y: g.y }, inspectorOpen: !!LS.inspectorOpen, start: LS.scene.start,
      objs: LS.objects.map(o => ({ kind: o.kind, x: o.body.position.x, y: o.body.position.y, a: o.body.angle, r: o.r, verts: o.verts, color: o.color, veh: o.veh, state: o.state, hidden: o.hidden, ex: o.ex, props: o.props })),
      npcs: LS.npc.list.filter(n => n.alive).map(n => ({ x: n.body.position.x, y: n.body.position.y, look: JSON.parse(JSON.stringify(n.look)), inside: !!n.inside, iy: n.iy, health: n.health, pose: n.pose, ride: n.ride ? LS.objects.indexOf(n.ride) : -1 })), matter: LS.particles.list.map(p => ({ k: p.k, x: Math.round(p.x), y: Math.round(p.y), vx: 0, vy: 0, T: Math.round(p.T), life: Math.round(p.life) })), buildings: LS.buildings.list.map(b => ({ x: b.x, open: b.open, cars: b.cars, parts: b.parts })), joints: LS.joints.data(), nature: LS.nature.data() };
  },
  clearWorld() { LS.objects.slice().forEach(o => LS.model.remove(o)); LS.npc.list.slice().forEach(n => LS.npc.remove(n)); LS.particles.clear(); LS.buildings.list = []; LS.select(null); },
  apply(d) {
    this.clearWorld(); LS.nature.load(d && d.nature); LS.scene.start = (d && d.start) || null; LS.buildings.list = ((d && d.buildings) || []).map(b => LS.buildings.clean(b));
    if (!d) { Object.assign(LS.world.settings, { x: 0, y: 1 }); LS.world.applySettings(); return LS.camera.home(); }
    Object.assign(LS.camera, d.camera); LS.world.settings.x = d.gravity.x; LS.world.settings.y = d.gravity.y; LS.world.applySettings();
    d.objs.forEach(s => LS.shapes.restore(s)); (d.npcs || []).forEach(s => { const n = LS.npc.add(s.x, s.y, s.look, s.color), v = LS.objects[s.ride]; if (n) { if (s.health > 0) n.health = Math.min(100, s.health); n.pose = ['crouch', 'bend', 'kneel', 'sit', 'lie'].includes(s.pose) ? s.pose : null; n.inside = !!s.inside; n.iy = Number.isFinite(s.iy) ? s.iy : undefined; } if (n && v && v.veh) LS.vehicles.enter(n, v); }); LS.joints.load(d.joints); LS.particles.list = (d.matter || []).filter(p => LS.elements[p.k]).map(p => Object.assign({}, p));
  },
  async init() {
    await LS.library.init(); const d = await LS.store.get(this.key);
    if (d) { LS.inspectorOpen = d.inspectorOpen; this.apply(d); }
    this.last = JSON.stringify(this.strip(this.serialize()));
    setInterval(() => this.save(), 2500);
    addEventListener('pagehide', () => this.save(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(true); });
  },
  strip(d) { const { t, ...r } = d; return r; },
  save(force) { if (this.busy) return; const d = this.serialize(), s = JSON.stringify(this.strip(d)); if (s === this.last && !force) return; this.last = s; LS.store.set(this.key, d); },
  exportFile() { const b = new Blob([JSON.stringify(this.serialize())], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-animation.lifeshape'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); },
  importFile(file) { file.text().then(t => { const d = JSON.parse(t); if (!d.camera || !d.gravity || !Array.isArray(d.objs)) throw 0; const old = JSON.parse(JSON.stringify(this.serialize())); try { this.apply(d); } catch (e) { this.apply(old); throw e; } }).catch(() => alert('That file could not be opened.')); }
};
LS.library = {
  data: null, email: '',
  pk(id) { return 'proj:' + this.email + ':' + id; },
  persist() { return LS.store.set('lib:' + this.email, Object.assign({ t: Date.now() }, this.data, { t: Date.now() })); },
  async init() {
    const u = LS.session.get(); this.email = u ? u.email : 'guest'; this.data = await LS.store.get('lib:' + this.email);
    if (!this.data) { const old = await LS.store.get('proj:' + this.email), id = LS.utils.uid(); this.data = { cats: [{ id: 'c1', name: 'General' }], projects: [{ id, name: 'My first animation', cat: 'c1' }], current: id }; if (old) await LS.store.set(this.pk(id), old); await this.persist(); }
    LS.project.key = this.pk(this.data.current);
  },
  async open(id) {
    LS.project.save(true); LS.project.busy = true; this.data.current = id; await this.persist(); LS.project.key = this.pk(id);
    LS.project.apply(await LS.store.get(LS.project.key)); LS.project.last = JSON.stringify(LS.project.strip(LS.project.serialize())); LS.project.busy = false; this.show();
  },
  addCat() { const n = (prompt('Category name (for example Fights, Experiments, Fluids):') || '').trim(); if (n) { this.data.cats.push({ id: LS.utils.uid(), name: n }); this.persist(); this.show(); } },
  addProject(cat) { const n = (prompt('Name of the new animation:') || '').trim(); if (!n) return; const id = LS.utils.uid(); this.data.projects.push({ id, name: n, cat }); this.open(id); },
  rename(id) { const p = this.data.projects.find(x => x.id === id), n = (prompt('New name:', p.name) || '').trim(); if (n) { p.name = n; this.persist(); this.show(); } },
  delProject(id) { if (this.data.projects.length < 2) return alert('Keep at least one animation.'); if (!confirm('Delete this animation?')) return; this.data.projects = this.data.projects.filter(p => p.id !== id); LS.store.set(this.pk(id), { t: Date.now(), camera: { x: 0, y: -160, zoom: 1 }, gravity: { x: 0, y: 1 }, objs: [], npcs: [] }); if (this.data.current === id) this.open(this.data.projects[0].id); else { this.persist(); this.show(); } },
  delCat(id) { const ps = this.data.projects.filter(p => p.cat === id); if (ps.length === this.data.projects.length) return alert('Keep at least one category with an animation.'); if (!confirm('Delete this category and its ' + ps.length + ' animation(s)?')) return; this.data.cats = this.data.cats.filter(c => c.id !== id); const cur = ps.some(p => p.id === this.data.current); this.data.projects = this.data.projects.filter(p => p.cat !== id); if (cur) this.open(this.data.projects[0].id); else { this.persist(); this.show(); } },
  close() { const m = document.getElementById('lib'); if (m) m.remove(); },
  show() {
    this.close(); const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), m = document.createElement('div'); m.id = 'lib';
    m.innerHTML = `<div class="libcard"><div class="ph"><h3>My animations</h3><button data-a="close" aria-label="Close">&times;</button></div>`
      + this.data.cats.map(c => `<section><div class="cathead"><strong>${esc(c.name)}</strong><span><button data-a="addp" data-id="${c.id}">+ New</button><button data-a="delc" data-id="${c.id}">Delete</button></span></div>`
        + (this.data.projects.filter(p => p.cat === c.id).map(p => `<div class="prow ${p.id === this.data.current ? 'cur' : ''}"><button data-a="open" data-id="${p.id}">${esc(p.name)}${p.id === this.data.current ? ' (open)' : ''}</button><button data-a="ren" data-id="${p.id}" aria-label="Rename">&#9998;</button><button data-a="delp" data-id="${p.id}" aria-label="Delete">&times;</button></div>`).join('') || '<p class="empty">Empty</p>') + '</section>').join('')
      + '<button class="btn" data-a="addc" style="margin-top:.8rem;width:100%">+ New category</button></div>';
    m.onclick = e => { if (e.target === m) return this.close(); const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, id = b.dataset.id;
      ({ close: () => this.close(), addc: () => this.addCat(), addp: () => this.addProject(id), delc: () => this.delCat(id), open: () => this.open(id), ren: () => this.rename(id), delp: () => this.delProject(id) })[a](); };
    document.body.appendChild(m);
  }
};
