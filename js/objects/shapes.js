LS.shapes = {
  palette: ['#1f5bff', '#5b8cff', '#0a1b3d', '#e8453c', '#f5b700', '#1fa971', '#9b5de5', '#ff7eb6'],
  regular: (n, r) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return { x: r * Math.cos(a), y: r * Math.sin(a) }; }),
  base() { return { rect: [{ x: -45, y: -30 }, { x: 45, y: -30 }, { x: 45, y: 30 }, { x: -45, y: 30 }], triangle: this.regular(3, 48), pentagon: this.regular(5, 44) }; },
  make(o, x, y, angle) {
    const B = Matter.Bodies; let body;
    if (o.kind === 'circle') body = B.circle(x, y, o.r);
    else { const c = Matter.Vertices.centre(o.verts); o.verts = o.verts.map(v => ({ x: v.x - c.x, y: v.y - c.y })); body = B.fromVertices(x, y, [o.verts.map(v => ({ x: v.x + x, y: v.y + y }))], {}, true); }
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
