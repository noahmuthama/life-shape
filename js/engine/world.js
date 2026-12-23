LS.world = {
  engine: null, ground: null, settings: { x: 0, y: 1 },
  init() {
    this.engine = Matter.Engine.create({ positionIterations: 10, velocityIterations: 8, constraintIterations: 4 });
    this.ground = Matter.Bodies.rectangle(0, 500, 2e6, 1000, { isStatic: true, friction: .8 });
    Matter.Composite.add(this.engine.world, this.ground);
    Matter.Events.on(this.engine, 'collisionStart', e => LS.deform.onCollide(e));
  },
  applySettings() { this.engine.gravity.x = +this.settings.x; this.engine.gravity.y = +this.settings.y; },
  followCamera() { Matter.Body.setPosition(this.ground, { x: LS.camera.x, y: 500 }); }
};
