LS.shapes = {
  palette: ['#1f5bff', '#5b8cff', '#0a1b3d', '#e8453c', '#f5b700', '#1fa971', '#9b5de5', '#ff7eb6'],
  regular: (n, r) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return { x: r * Math.cos(a), y: r * Math.sin(a) }; }),
  base() { return { rect: [{ x: -45, y: -30 }, { x: 45, y: -30 }, { x: 45, y: 30 }, { x: -45, y: 30 }], triangle: this.regular(3, 48), pentagon: this.regular(5, 44) }; },
  triangles(v) {   // ear clipping; null when the outline is convex or crosses itself
    const cr = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x), n = v.length;
    const s = Math.sign(v.reduce((t, p, i) => t + p.x * v[(i + 1) % n].y - v[(i + 1) % n].x * p.y, 0));
    if (v.every((p, i) => cr(p, v[(i + 1) % n], v[(i + 2) % n]) * s >= 0)) return null;
    const q = v.slice(), out = [];
    while (q.length > 3) {
      const i = q.findIndex((b, i) => { const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length];
        return cr(a, b, c) * s > 0 && !q.some(p => p !== a && p !== b && p !== c && cr(a, b, p) * s >= 0 && cr(b, c, p) * s >= 0 && cr(c, a, p) * s >= 0); });
      if (i < 0) return null;
      out.push([q[(i + q.length - 1) % q.length], q[i], q[(i + 1) % q.length]]); q.splice(i, 1);
    }
    out.push(q); return out;
  },
  make(o, x, y, angle) {
    const B = Matter.Bodies; let body;
    if (o.kind === 'circle') body = B.circle(x, y, o.r);
    else { const c = Matter.Vertices.centre(o.verts); o.verts = o.verts.map(v => ({ x: v.x - c.x, y: v.y - c.y })); const tri = this.triangles(o.verts);
      if (tri) { body = Matter.Body.create({ parts: tri.map(t => { const w = t.map(v => ({ x: v.x + x, y: v.y + y })); return Matter.Body.create({ position: Matter.Vertices.centre(w), vertices: w }); }) }); Matter.Body.setPosition(body, { x, y }); }
      else body = B.fromVertices(x, y, [o.verts.map(v => ({ x: v.x + x, y: v.y + y }))], {}, true); }
    Matter.Body.setAngle(body, angle || 0); return body;
  },
  add(kind, x, y) {
    const o = { kind, r: 36, verts: kind === 'circle' ? null : this.base()[kind] };
    o.body = this.make(o, x, y); o.color = this.palette[LS.objects.length % this.palette.length];
    Matter.Composite.add(LS.world.engine.world, o.body);
    const m = LS.model.create(o.body, kind, o.color, { r: o.r, verts: o.verts }); LS.model.applyProps(m); return m;
  },
  restore(s) {
    const o = { kind: s.kind, r: s.r, verts: s.verts }; o.body = this.make(o, s.x, s.y, s.a);
    Matter.Composite.add(LS.world.engine.world, o.body);
    const m = LS.model.create(o.body, s.kind, s.color, { r: s.r, verts: o.verts, veh: s.veh, state: s.state, hidden: s.hidden, props: Object.assign(LS.model.defaults(), s.props) });
    m.alpha = LS.states.table[m.state].alpha; LS.model.applyProps(m); return m;
  },
  rebuild(o, keepStatic) {   // new body from edited points, same place, same properties
    const old = o.body, W = LS.world.engine.world, v = old.velocity, av = old.angularVelocity; Matter.Composite.remove(W, old);
    const shift = o.kind === 'circle' ? { x: 0, y: 0 } : Matter.Vertices.centre(o.verts); o.body = this.make(o, old.position.x, old.position.y, old.angle); o.body.plugin = { obj: o };
    Matter.Composite.add(W, o.body); LS.model.applyProps(o); Matter.Body.setVelocity(o.body, v); Matter.Body.setAngularVelocity(o.body, av); if (keepStatic) Matter.Body.setStatic(o.body, true); LS.joints.refit(o, shift);
  }
};
