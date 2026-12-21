// Every shape in the world is one of these objects.
LS.objects = [];
LS.model = {
  create(body, kind, color) {
    const o = { id: LS.utils.uid(), kind, body, color, state: 'solid', alpha: 1, weight: Math.round(body.mass * 10) / 10 };
    body.plugin = { obj: o };
    LS.states.apply(o); LS.objects.push(o); return o;
  },
  setWeight(o, w) { o.weight = w; Matter.Body.setMass(o.body, w); },
  setState(o, s) { o.state = s; LS.states.apply(o); },
  remove(o) { Matter.Composite.remove(LS.world.engine.world, o.body); LS.objects.splice(LS.objects.indexOf(o), 1); }
};
