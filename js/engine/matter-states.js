// State of matter -> physical behaviour. Liquid/gas are single-body approximations for now (particles come later).
LS.states = {
  list: { solid: 'Solid', liquid: 'Liquid', gas: 'Gas', soft: 'Soft' },
  apply(o) {
    const b = o.body, P = {
      solid:  { friction: .5,  restitution: .1,  frictionAir: .01, alpha: 1 },
      liquid: { friction: .01, restitution: 0,   frictionAir: .03, alpha: .6 },
      gas:    { friction: 0,   restitution: .3,  frictionAir: .06, alpha: .35 },
      soft:   { friction: .2,  restitution: .85, frictionAir: .01, alpha: 1 }
    }[o.state];
    b.friction = P.friction; b.restitution = P.restitution; b.frictionAir = P.frictionAir; o.alpha = P.alpha;
  },
  // Called every physics step.
  force(o, engine) {
    if (o.state === 'gas') Matter.Body.applyForce(o.body, o.body.position, { x: 0, y: -o.body.mass * engine.gravity.y * engine.gravity.scale * 1.25 });
  }
};
