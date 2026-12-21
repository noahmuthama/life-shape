LS.renderer = {
  canvas: null, ctx: null, last: 0,
  init(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    const fit = () => { const d = devicePixelRatio || 1, r = canvas.getBoundingClientRect(); canvas.width = r.width * d; canvas.height = r.height * d; this.dpr = d; LS.camera.resize(r.width, r.height); };
    fit(); addEventListener('resize', fit); new ResizeObserver(fit).observe(canvas);
    requestAnimationFrame(t => this.loop(t));
  },
  loop(t) {
    LS.physics.step(t - this.last || 16); this.last = t; this.draw(); requestAnimationFrame(t2 => this.loop(t2));
  },
  draw() {
    const { ctx, dpr } = this, cam = LS.camera;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cam.W, cam.H);
    ctx.setTransform(dpr * cam.zoom, 0, 0, dpr * cam.zoom, dpr * (cam.W / 2 - cam.x * cam.zoom), dpr * (cam.H / 2 - cam.y * cam.zoom));
    ctx.fillStyle = '#000'; const left = cam.x - cam.W / cam.zoom, w = cam.W * 2 / cam.zoom;
    ctx.fillRect(left, 0, w, Math.max(3, 3 / cam.zoom)); // the land: one black line, always filling the view
    for (const o of LS.objects) this.drawObject(o);
  },
  drawObject(o) {
    const { ctx } = this, b = o.body, sel = LS.selected === o;
    ctx.globalAlpha = o.alpha; ctx.fillStyle = o.color; ctx.beginPath();
    if (o.kind === 'circle') ctx.arc(b.position.x, b.position.y, b.circleRadius, 0, 7);
    else { const v = b.vertices; ctx.moveTo(v[0].x, v[0].y); for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y); ctx.closePath(); }
    ctx.fill(); ctx.globalAlpha = 1;
    ctx.lineWidth = (sel ? 3 : 1.5) / LS.camera.zoom; ctx.strokeStyle = sel ? '#1f5bff' : 'rgba(0,0,0,.55)'; ctx.stroke();
    if (o.kind === 'circle') { ctx.beginPath(); ctx.moveTo(b.position.x, b.position.y); ctx.lineTo(b.position.x + Math.cos(b.angle) * b.circleRadius, b.position.y + Math.sin(b.angle) * b.circleRadius); ctx.stroke(); }
  }
};
