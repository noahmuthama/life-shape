LS.renderer = {
  canvas: null, ctx: null, last: 0,
  init(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    const fit = () => { const d = devicePixelRatio || 1, r = canvas.getBoundingClientRect(); canvas.width = r.width * d; canvas.height = r.height * d; this.dpr = d; LS.camera.resize(r.width, r.height); };
    fit(); addEventListener('resize', fit); new ResizeObserver(fit).observe(canvas);
    requestAnimationFrame(t => this.loop(t));
  },
  loop(t) {
    this.acc = Math.min(100, (this.acc || 0) + (t - this.last || 16)); this.last = t; while (this.acc >= 16) { LS.physics.step(16.67); this.acc -= 16.67; } this.draw(); requestAnimationFrame(t2 => this.loop(t2));
  },
  draw() {
    const { ctx, dpr } = this, cam = LS.camera;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); LS.nature.sky(ctx);
    ctx.setTransform(dpr * cam.zoom, 0, 0, dpr * cam.zoom, dpr * (cam.W / 2 - cam.x * cam.zoom), dpr * (cam.H / 2 - cam.y * cam.zoom));
    LS.terrain.draw(ctx); // the land
    const inside = LS.objects.filter(o => LS.buildings.holds(o));
    for (const b of LS.buildings.list) LS.buildings.back(ctx, b);
    LS.nature.back(ctx); inside.forEach(o => this.drawObject(o)); LS.vehicles.draw(ctx, inside, true); LS.npc.draw(ctx, true);
    for (const b of LS.buildings.list) LS.buildings.front(ctx, b);
    for (const o of LS.objects) if (!inside.includes(o)) this.drawObject(o);
    LS.vehicles.draw(ctx, inside, false); LS.joints.drawMark(ctx);
    LS.npc.draw(ctx); LS.particles.draw(ctx); LS.nature.front(ctx); LS.recorder.grab(); LS.recorder.overlay(ctx, dpr);
  },
  drawObject(o) {
    if (o.hidden || (o.ex.parts && LS.editor.obj !== o)) return;
    const { ctx } = this, b = o.body, sel = LS.selected === o, z = LS.camera.zoom;
    ctx.globalAlpha = o.alpha; ctx.fillStyle = o.color; ctx.beginPath();
    if (o.ex.text && LS.editor.obj !== o) {
      const xs = o.verts.map(v => v.x), ys = o.verts.map(v => v.y), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
      ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle); ctx.font = `bold ${h}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.ex.text, 0, h * .05, w);
      if (sel) { ctx.strokeStyle = '#1f5bff'; ctx.lineWidth = 2 / z; ctx.strokeRect(-w / 2, -h / 2, w, h); }
      ctx.restore(); ctx.globalAlpha = 1; return;
    }
    if (o.kind === 'circle') ctx.arc(b.position.x, b.position.y, o.r, 0, 7);
    else { const c = Math.cos(b.angle), s = Math.sin(b.angle); o.verts.forEach((v, i) => { const x = b.position.x + v.x * c - v.y * s, y = b.position.y + v.x * s + v.y * c; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); }
    ctx.fill(); ctx.globalAlpha = 1;
    ctx.lineWidth = (sel ? 3 : 1.5) / z; ctx.strokeStyle = sel ? '#1f5bff' : 'rgba(0,0,0,.55)'; ctx.stroke();
    if (o.kind === 'circle') { ctx.beginPath(); ctx.moveTo(b.position.x, b.position.y); ctx.lineTo(b.position.x + Math.cos(b.angle) * o.r, b.position.y + Math.sin(b.angle) * o.r); ctx.stroke(); }
    if (LS.editor.obj === o) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1f5bff'; ctx.lineWidth = 2 / z; for (const p of LS.editor.pts()) { ctx.beginPath(); ctx.arc(p.x, p.y, 7 / z, 0, 7); ctx.fill(); ctx.stroke(); } }
  }
};
