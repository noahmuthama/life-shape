// Heavy impacts dent shapes (and hurt NPCs). Hardness = how big an impact a shape survives; Soft state dents at 40% of that.
LS.deform = {
  q: new Map(),
  onCollide(e) {
    for (const pair of e.pairs) {
      const A = pair.bodyA.parent, B = pair.bodyB.parent, speed = Math.hypot(A.velocity.x - B.velocity.x, A.velocity.y - B.velocity.y);
      const rm = A.isStatic ? B.mass : B.isStatic ? A.mass : A.mass * B.mass / (A.mass + B.mass), pt = (pair.collision.supports && pair.collision.supports[0]) || A.position;
      for (const [b, other] of [[A, B], [B, A]]) {
        const pl = b.plugin; if (!pl) continue;
        if (pl.obj && !b.isStatic) { const q = this.q.get(pl.obj); if (!q || q.impact < speed * rm) this.q.set(pl.obj, { pt: { x: pt.x, y: pt.y }, impact: speed * rm }); }
        if (pl.obj && pl.obj.veh && speed > 11) { pl.obj.ex.broken = true; pl.obj.ex.dmg = (pl.obj.ex.dmg || 0) + (speed - 11) * 8; }
        const onCar = other.plugin && (other.plugin.wheel || (other.plugin.obj && other.plugin.obj.veh)) && b.position.y < other.position.y;   // landing on a vehicle is safe
        if (pl.npc && !onCar) LS.npc.hit(pl.npc, speed * (other.isStatic ? b.mass : Math.min(other.mass, 30)));
      }
    }
  },
  process() {
    for (const [o, { pt, impact }] of this.q) {
      if (!LS.objects.includes(o) || LS.editor.obj === o) continue;
      const thr = (+o.props.hardness || 60) * (o.state === 'soft' ? .4 : 1); if (impact < thr) continue;
      if (o.kind === 'circle') { o.kind = 'poly'; o.verts = LS.shapes.regular(24, o.r); }
      const b = o.body, c = Math.cos(b.angle), s = Math.sin(b.angle), dx = pt.x - b.position.x, dy = pt.y - b.position.y, L = { x: dx * c + dy * s, y: -dx * s + dy * c };
      const R = .6 * Math.max(...o.verts.map(v => Math.hypot(v.x, v.y))), k = Math.min(.35, (impact - thr) / (thr * 4) + .05);
      o.verts = o.verts.map(v => { const d = Math.hypot(v.x - L.x, v.y - L.y); if (d >= R) return v; const f = 1 - k * (1 - d / R); return { x: v.x * f, y: v.y * f }; });   // dent toward the centre
      LS.shapes.rebuild(o, false);
    }
    this.q.clear();
  }
};
