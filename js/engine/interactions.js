// Pointer: select/drag, pan, pinch zoom, double-tap to edit points.
LS.input = {
  tool: 'select', mode: null, last: null, grab: null, lt: 0, lp: { x: 0, y: 0 },
  init(canvas) {
    const pos = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const pointers = new Map(); let pinch = 0;
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, pos(e));
      if (pointers.size === 2) { this.stopGrab(); LS.editor.up(); this.mode = 'pan'; const [a, b] = [...pointers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); return; }
      const p = pos(e), w = LS.camera.toWorld(p.x, p.y), now = performance.now(), dbl = now - this.lt < 320 && Math.hypot(p.x - this.lp.x, p.y - this.lp.y) < 24;
      this.lt = now; this.lp = p; this.last = p;
      if (this.tool === 'erase') { this.mode = 'erase'; this.erase(w); return; }
      if (this.tool === 'attach') { LS.editor.stop(); this.mode = 'tap'; return; }
      if (LS.editor.obj) { if (LS.editor.down(w, dbl)) { this.mode = 'edit'; return; } LS.editor.stop(); }
      const hit = this.tool === 'select' ? Matter.Query.point(LS.npc.bodies().reverse().concat(LS.objects.filter(o => !o.hidden).map(o => o.body).reverse()), w)[0] : null;
      if (hit && hit.plugin.npc) { LS.selectPerson(hit.plugin.npc); this.startGrab(hit, w); this.mode = 'grab'; }
      else if (hit) { const o = hit.plugin.obj; LS.select(o); if (dbl) { LS.editor.start(o); this.mode = 'edit'; return; } this.startGrab(hit, w); this.mode = 'grab'; }
      else { this.tap = this.tool === 'select' ? p : null;
        if (this.tool === 'select') { const b = LS.buildings.cur = LS.buildings.at(w) || null; if (b) { LS.select(null); this.mode = 'bld'; this.bx = w.x; this.items = LS.buildings.contents(b); return; } } this.mode = 'pan'; canvas.classList.add('dragging'); }
    });
    canvas.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return; const p = pos(e); pointers.set(e.pointerId, p);
      if (pointers.size === 2) { const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); LS.camera.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch); pinch = d; return; }
      const w = LS.camera.toWorld(p.x, p.y);
      if (this.mode === 'tap') { if (Math.hypot(p.x - this.last.x, p.y - this.last.y) < 8) return; this.mode = 'pan'; }
      if (this.mode === 'bld') { LS.buildings.move(LS.buildings.cur, w.x - this.bx, this.items); this.bx = w.x; }
      else if (this.mode === 'erase') this.erase(w); else if (this.mode === 'edit') LS.editor.move(w);
      else if (this.mode === 'grab' && this.grab) this.grab.pointA = { x: w.x, y: w.y };
      else if (this.mode === 'pan') { LS.camera.panBy(p.x - this.last.x, p.y - this.last.y); this.last = p; }
    });
    const end = e => { if (this.mode === 'pan' && this.tap && e.type === 'pointerup' && pointers.size === 1) { const q = pos(e); if (Math.hypot(q.x - this.tap.x, q.y - this.tap.y) < 8) LS.select(null); } this.tap = null; if (this.mode === 'tap' && e.type === 'pointerup') { LS.joints.tap(LS.camera.toWorld(this.last.x, this.last.y)); this.mode = null; } pointers.delete(e.pointerId); if (!pointers.size) { this.stopGrab(); LS.editor.up(); this.mode = null; canvas.classList.remove('dragging'); } };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); LS.camera.zoomAt(p.x, p.y, Math.exp(-e.deltaY * .0015)); }, { passive: false });
  },
  erase(w) { const b = LS.buildings.at(w); if (b && !Matter.Query.point(LS.npc.bodies().concat(LS.objects.map(o => o.body)), w).length && confirm('Erase this building?')) LS.buildings.remove(b); LS.particles.erase(w.x, w.y, 34 / LS.camera.zoom); const h = Matter.Query.point(LS.npc.bodies().reverse().concat(LS.objects.map(o => o.body).reverse()), w)[0]; if (h) h.plugin.npc ? LS.npc.remove(h.plugin.npc) : LS.model.remove(h.plugin.obj); },
  startGrab(body, w) {
    this.grab = Matter.Constraint.create({ pointA: { x: w.x, y: w.y }, bodyB: body, pointB: { x: w.x - body.position.x, y: w.y - body.position.y }, stiffness: .15, damping: .1, length: 0 });
    Matter.Composite.add(LS.world.engine.world, this.grab);
  },
  stopGrab() { if (this.grab) { Matter.Composite.remove(LS.world.engine.world, this.grab); this.grab = null; } }
};
LS.select = o => { LS.camera.free = false; LS.npc.selected = null; if (LS.editor.obj && LS.editor.obj !== o) LS.editor.stop(); LS.selected = o; LS.panel.refresh(); };
LS.selectPerson = n => { LS.select(null); LS.npc.selected = n; LS.panel.refresh(); };
