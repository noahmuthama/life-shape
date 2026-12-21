LS.world = {
  engine: null, ground: null,
  init() {
    this.engine = Matter.Engine.create();
    this.ground = Matter.Bodies.rectangle(0, 500, 2e6, 1000, { isStatic: true, friction: .8 });
    Matter.Composite.add(this.engine.world, this.ground); // top surface sits at y = 0
  },
  followCamera() { Matter.Body.setPosition(this.ground, { x: LS.camera.x, y: 500 }); } // ground is "infinite" under the view
};
