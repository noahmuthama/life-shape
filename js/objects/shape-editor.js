// Edit points: drag a point, click an edge to add one, double-click a point to remove it.
LS.editor = {
  obj: null, drag: -1,
  start(o) {
    if (!o) return;
    if (o.kind === 'circle') { o.kind = 'poly'; o.verts = LS.shapes.regular(24, o.r); }
    this.obj = o; o.wasStatic = o.props.isStatic; LS.shapes.rebuild(o, true); this.drag = -1;
  },
  stop() { const o = this.obj; if (!o) return; this.obj = null; LS.model.applyProps(o); },
  pts() { const o = this.obj, b = o.body, c = Math.cos(b.angle), s = Math.sin(b.angle); return o.verts.map(v => ({ x: b.position.x + v.x * c - v.y * s, y: b.position.y + v.x * s + v.y * c })); },
  local(w) { const b = this.obj.body, c = Math.cos(b.angle), s = Math.sin(b.angle), dx = w.x - b.position.x, dy = w.y - b.position.y; return { x: dx * c + dy * s, y: -dx * s + dy * c }; },
  down(w, dbl) {
    const o = this.obj, P = this.pts(), tol = 14 / LS.camera.zoom;
    const i = P.findIndex(p => Math.hypot(p.x - w.x, p.y - w.y) < tol);
    if (i >= 0) { if (dbl && o.verts.length > 3) { o.verts.splice(i, 1); LS.shapes.rebuild(o, true); } else this.drag = i; return true; }
    for (let k = 0; k < P.length; k++) {
      const a = P[k], b = P[(k + 1) % P.length], dx = b.x - a.x, dy = b.y - a.y, t = LS.utils.clamp(((w.x - a.x) * dx + (w.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
      if (Math.hypot(a.x + t * dx - w.x, a.y + t * dy - w.y) < tol * .8) { o.verts.splice(k + 1, 0, this.local(w)); this.drag = k + 1; LS.shapes.rebuild(o, true); return true; }
    }
    return Matter.Query.point([o.body], w).length > 0;
  },
  move(w) { if (this.drag < 0) return; this.obj.verts[this.drag] = this.local(w); LS.shapes.rebuild(this.obj, true); },
  up() { this.drag = -1; }
};
