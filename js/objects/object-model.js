LS.objects = [];
LS.model = {
  defaults: () => ({ mass: 5, gravityScale: 1, friction: .5, restitution: .1, frictionAir: .01, temperature: 20, viscosity: 0, isStatic: false, collides: true, hardness: 60 }),
  create(body, kind, color, extra) {
    const o = Object.assign({ id: LS.utils.uid(), kind, body, color, state: 'solid', alpha: 1, hidden: false, ex: {}, props: this.defaults() }, extra);
    body.plugin = { obj: o }; LS.objects.push(o); return o;
  },
  applyProps(o) {
    const b = o.body, p = o.props, M = Matter.Body;
    M.setStatic(b, false); M.setMass(b, Math.max(.01, +p.mass || 1));
    b.parts.forEach(q => { q.friction = +p.friction; q.restitution = +p.restitution; q.collisionFilter.mask = p.collides === false ? 0 : 0xFFFFFFFF; q.collisionFilter.group = o.group || 0; });
    b.frictionAir = +p.frictionAir; if (p.isStatic) M.setStatic(b, true);
  },
  setState(o, s) { o.state = s; LS.states.preset(o); this.applyProps(o); },
  remove(o) { LS.joints.drop(o); Matter.Composite.remove(LS.world.engine.world, o.body); LS.objects.splice(LS.objects.indexOf(o), 1); if (LS.selected === o) LS.select(null); }
};
