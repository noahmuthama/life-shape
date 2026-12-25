// Infinite world: the camera is just a centre point + zoom. Nothing is bounded.
LS.camera = {
  x: 0, y: -160, zoom: 1, W: 0, H: 0,
  resize(W, H) { this.W = W; this.H = H; },
  toWorld(sx, sy) { return { x: (sx - this.W / 2) / this.zoom + this.x, y: (sy - this.H / 2) / this.zoom + this.y }; },
  zoomAt(sx, sy, f) {
    const before = this.toWorld(sx, sy);
    this.zoom = LS.utils.clamp(this.zoom * f, 0.05, 8);
    const after = this.toWorld(sx, sy);
    this.x += before.x - after.x; this.y += before.y - after.y;
  },
  panBy(dx, dy) { this.free = true; this.x -= dx / this.zoom; this.y -= dy / this.zoom; },
  home() { this.free = true; this.x = 0; this.y = -160; this.zoom = 1; }
};
