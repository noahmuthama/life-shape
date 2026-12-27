LS.physics = {
  paused: false,
  step(dt) {
    if (this.paused) return; dt *= LS.scene.speed;
    const e = LS.world.engine, g = e.gravity; LS.world.followCamera();
    for (const o of LS.objects) {
      LS.states.force(o, e); const k = (+o.props.gravityScale - 1) * g.scale;   // per-object gravity
      if (k && !o.body.isStatic) Matter.Body.applyForce(o.body, o.body.position, { x: o.body.mass * g.x * k, y: o.body.mass * g.y * k });
    }
    LS.vehicles.step(); Matter.Engine.update(e, Math.min(dt, 33)); LS.particles.step(dt); LS.deform.process(); LS.npc.step(dt); LS.buildings.step(); LS.nature.step(dt);
  }
};
