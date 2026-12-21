// Pointer handling: select/drag bodies, pan empty space, wheel zoom.
LS.input = {
  tool: 'select', mode: null, last: null, grab: null,
  init(canvas) {
    const pos = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const pointers = new Map(); let pinch = 0;
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, pos(e));
      if (pointers.size === 2) { this.stopGrab(); this.mode = 'pan'; const [a, b] = [...pointers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); return; }
      const p = pos(e), w = LS.camera.toWorld(p.x, p.y); this.last = p;
      const hit = this.tool === 'select' ? Matter.Query.point(LS.objects.map(o => o.body), w)[0] : null;
      if (hit) { LS.select(hit.plugin.obj); this.startGrab(hit, w); this.mode = 'grab'; }
      else { if (this.tool === 'select') LS.select(null); this.mode = 'pan'; canvas.classList.add('dragging'); }
    });
    canvas.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return; const p = pos(e); pointers.set(e.pointerId, p);
      if (pointers.size === 2) { const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); LS.camera.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch); pinch = d; LS.ui.updateZoom(); return; }
      if (this.mode === 'grab' && this.grab) { const w = LS.camera.toWorld(p.x, p.y); this.grab.pointA = { x: w.x, y: w.y }; }
      else if (this.mode === 'pan') { LS.camera.panBy(p.x - this.last.x, p.y - this.last.y); this.last = p; }
    });
    const end = e => { pointers.delete(e.pointerId); if (!pointers.size) { this.stopGrab(); this.mode = null; canvas.classList.remove('dragging'); } };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); LS.camera.zoomAt(p.x, p.y, Math.exp(-e.deltaY * .0015)); LS.ui.updateZoom(); }, { passive: false });
  },
  startGrab(body, w) {
    this.grab = Matter.Constraint.create({ pointA: { x: w.x, y: w.y }, bodyB: body, pointB: { x: w.x - body.position.x, y: w.y - body.position.y }, stiffness: .15, damping: .1, length: 0 });
    Matter.Composite.add(LS.world.engine.world, this.grab);
  },
  stopGrab() { if (this.grab) { Matter.Composite.remove(LS.world.engine.world, this.grab); this.grab = null; } }
};
LS.select = o => { LS.selected = o; LS.panel.show(o); };
