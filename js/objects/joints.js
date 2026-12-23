// Attach shapes at chosen points. Each joint is two stiff pins, so the pair moves as one. Joined shapes don't collide with each other.
LS.joints = {
  list: [], first: null, front: true,
  rot: (p, a) => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) }),
  world(o, l) { const r = this.rot(l, o.body.angle); return { x: o.body.position.x + r.x, y: o.body.position.y + r.y }; },
  local(o, w) { return this.rot({ x: w.x - o.body.position.x, y: w.y - o.body.position.y }, -o.body.angle); },
  group(o) { const g = [o]; for (let i = 0; i < g.length; i++) for (const j of this.list) { const other = j.a === g[i] ? j.b : j.b === g[i] ? j.a : null; if (other && !g.includes(other)) g.push(other); } return g; },
  regroup() {   // one collision group per joined set
    let id = 0; const done = new Set();
    for (const o of LS.objects) { if (done.has(o)) continue; const g = this.group(o), v = g.length > 1 ? --id : 0; g.forEach(m => { done.add(m); m.group = v; m.body.parts.forEach(p => p.collisionFilter.group = v); }); }
  },
  pin(j) {
    const second = [{ x: 24, y: 0 }, this.rot({ x: 24, y: 0 }, -j.rel)];
    j.pins = [0, 1].map(i => Matter.Constraint.create({ bodyA: j.a.body, bodyB: j.b.body, length: 0, stiffness: .9, damping: .1,
      pointA: this.rot({ x: j.pa.x + i * second[0].x, y: j.pa.y + i * second[0].y }, j.a.body.angle), pointB: this.rot({ x: j.pb.x + i * second[1].x, y: j.pb.y + i * second[1].y }, j.b.body.angle) }));
    Matter.Composite.add(LS.world.engine.world, j.pins);
  },
  unpin(j) { j.pins.forEach(p => Matter.Composite.remove(LS.world.engine.world, p)); },
  attach(src, srcLocal, dst, at, front) {   // move src (and anything on it) so its point lands on dst's point
    const moving = this.group(src); if (moving.includes(dst)) return false;
    const from = this.world(src, srcLocal), d = { x: at.x - from.x, y: at.y - from.y };
    moving.forEach(o => Matter.Body.setPosition(o.body, { x: o.body.position.x + d.x, y: o.body.position.y + d.y }));
    moving.concat(this.group(dst)).forEach(o => { Matter.Body.setVelocity(o.body, { x: 0, y: 0 }); Matter.Body.setAngularVelocity(o.body, 0); });
    const j = { a: dst, b: src, pa: this.local(dst, at), pb: srcLocal, rel: src.body.angle - dst.body.angle }; this.list.push(j); this.pin(j);
    const layer = LS.objects.filter(o => moving.includes(o)), rest = LS.objects.filter(o => !moving.includes(o));   // draw order = front / behind
    rest.splice(rest.indexOf(dst) + (front ? 1 : 0), 0, ...layer); LS.objects.splice(0, LS.objects.length, ...rest); this.regroup(); return true;
  },
  pick(w, skip) {   // front-most shape at w, snapping to its corners and centre
    const tol = 14 / LS.camera.zoom;
    for (const o of LS.objects.slice().reverse()) {
      if (o.hidden || skip.includes(o)) continue;
      const pts = [{ x: 0, y: 0 }].concat(o.kind === 'circle' ? [{ x: o.r, y: 0 }, { x: -o.r, y: 0 }, { x: 0, y: o.r }, { x: 0, y: -o.r }] : o.verts).map(v => this.world(o, v));
      const near = pts.map(p => ({ p, d: Math.hypot(p.x - w.x, p.y - w.y) })).sort((a, b) => a.d - b.d)[0];
      if (near.d < tol) return { o, p: near.p };
      if (Matter.Query.point([o.body], w).length) return { o, p: w };
    }
    return null;
  },
  start(front) { this.front = front; this.first = null; LS.editor.stop(); LS.input.tool = 'attach'; this.sync(); },
  tap(w) {
    if (!this.first) { const h = this.pick(w, []); if (h) { this.first = { o: h.o, l: this.local(h.o, h.p) }; LS.select(h.o); this.sync(); } return; }
    if (!LS.objects.includes(this.first.o)) { this.first = null; return this.sync(); }
    const h = this.pick(w, this.group(this.first.o)); if (!h) return;
    this.attach(this.first.o, this.first.l, h.o, h.p, this.front); LS.input.tool = 'select'; this.sync();
  },
  sync() {   // on-screen instruction while attaching
    const on = LS.input.tool === 'attach', el = document.getElementById('hint'); if (!on) this.first = null;
    el.classList.toggle('hidden', !on);
    el.textContent = !this.first ? '1. Tap the point on the shape you want to attach' : '2. Tap where it goes on the other shape (' + (this.front ? 'in front' : 'behind') + ')';
  },
  drawMark(ctx) { const f = this.first; if (!f || !LS.objects.includes(f.o)) return; const p = this.world(f.o, f.l), z = LS.camera.zoom; ctx.beginPath(); ctx.arc(p.x, p.y, 7 / z, 0, 7); ctx.fillStyle = '#f5b700'; ctx.fill(); ctx.lineWidth = 2 / z; ctx.strokeStyle = '#000'; ctx.stroke(); },
  detach(o) { this.list.filter(j => j.a === o || j.b === o).forEach(j => { this.unpin(j); this.list.splice(this.list.indexOf(j), 1); }); this.regroup(); },
  drop(o) { this.detach(o); },
  refit(o, shift) {   // the shape was edited or dented: keep the joint on the same spot
    for (const j of this.list) { if (j.a !== o && j.b !== o) continue; const k = j.a === o ? 'pa' : 'pb'; j[k] = { x: j[k].x - shift.x, y: j[k].y - shift.y }; this.unpin(j); this.pin(j); }
    this.regroup();
  },
  data() { return this.list.map(j => ({ a: LS.objects.indexOf(j.a), b: LS.objects.indexOf(j.b), pa: { x: j.pa.x, y: j.pa.y }, pb: { x: j.pb.x, y: j.pb.y }, rel: j.rel })); },
  load(d) { (d || []).forEach(s => { const a = LS.objects[s.a], b = LS.objects[s.b]; if (!a || !b) return; const j = { a, b, pa: s.pa, pb: s.pb, rel: s.rel }; this.list.push(j); this.pin(j); }); this.regroup(); }
};
