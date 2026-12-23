// State of matter -> default physical values (user can then type their own). Particle liquids/gas come in a later stage.
LS.states = {
  list: { solid: 'Solid', liquid: 'Liquid', gas: 'Gas', soft: 'Soft' },
  table: {
    solid:  { friction: .5,  restitution: .1,  frictionAir: .01, alpha: 1 },
    liquid: { friction: .01, restitution: 0,   frictionAir: .03, alpha: .6 },
    gas:    { friction: 0,   restitution: .3,  frictionAir: .06, alpha: .35 },
    soft:   { friction: .2,  restitution: .85, frictionAir: .01, alpha: 1 }
  },
  preset(o) { const t = this.table[o.state]; Object.assign(o.props, { friction: t.friction, restitution: t.restitution, frictionAir: t.frictionAir }); o.alpha = t.alpha; },
  force(o, engine) { if (o.state === 'gas') Matter.Body.applyForce(o.body, o.body.position, { x: 0, y: -o.body.mass * engine.gravity.y * engine.gravity.scale * 1.25 }); }
};
