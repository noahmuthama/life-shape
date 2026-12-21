LS.physics = {
  paused: false,
  step(dt) {
    if (this.paused) return;
    LS.world.followCamera();
    for (const o of LS.objects) LS.states.force(o, LS.world.engine);
    Matter.Engine.update(LS.world.engine, Math.min(dt, 33));
  }
};
