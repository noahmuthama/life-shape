LS.shapes = {
  palette: ['#1f5bff', '#5b8cff', '#0a1b3d', '#e8453c', '#f5b700', '#1fa971', '#9b5de5', '#ff7eb6'],
  add(kind, x, y) {
    const B = Matter.Bodies, o = { restitution: .1 };
    const body = kind === 'circle' ? B.circle(x, y, 36, o) : kind === 'rect' ? B.rectangle(x, y, 90, 60, o)
      : kind === 'triangle' ? B.polygon(x, y, 3, 48, o) : B.polygon(x, y, 5, 44, o);
    Matter.Composite.add(LS.world.engine.world, body);
    return LS.model.create(body, kind, this.palette[LS.objects.length % this.palette.length]);
  }
};
