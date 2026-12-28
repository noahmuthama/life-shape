// Liquid (viscous), gas (smoke-like), heat, phase change and reactions, all as particles.
LS.particles = {
  list: [], max: 1600, cell: 14,
  burst(k, x, y) { const e = LS.elements[k], n = e.kind === 'gas' ? 25 : 60; for (let i = 0; i < n && this.list.length < this.max; i++) this.list.push({ x: x + (Math.random() - .5) * 60, y: y + (Math.random() - .5) * 30, vx: 0, vy: 0, k, T: e.T0, life: e.life || 0 }); },
  step(dt) {
    const L = this.list; if (!L.length) return;
    const g = LS.world.settings, amb = LS.world.ambient || 20, s = Math.min(dt, 33) / 16.7, grid = new Map(), bodies = LS.objects.filter(o => !o.hidden).map(o => o.body);
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i], e = LS.elements[p.k];
      if (e.kind === 'gas') { p.vy -= e.rise * s; p.vx += (Math.random() - .5) * .3 * s; p.vx *= .985; p.vy *= .985; }
      else { p.vx += g.x * .22 * s; p.vy += g.y * .22 * s; p.vx *= .997; p.vy *= .997; }
      p.x += p.vx * s; p.y += p.vy * s; p.T += (amb - p.T) * .003 * s;
      const floor = (LS.terrain ? LS.terrain.floor(p.x, p.y - 8) : 0) - 3;
      if (p.y > floor) { if (p.y - floor > 14) { p.x -= p.vx * s; p.vx *= -.3; } else { p.y = floor; p.vy *= -.15; p.vx *= .85; } }
      for (const b of Matter.Query.point(bodies, p)) {          // push out of solid shapes, trade heat with them
        const o = b.plugin.obj, c = Math.cos(b.angle), s = Math.sin(b.angle);
        const P = o.kind === 'circle' ? LS.shapes.regular(24, o.r).map(v => ({ x: v.x + b.position.x, y: v.y + b.position.y })) : o.verts.map(v => ({ x: b.position.x + v.x * c - v.y * s, y: b.position.y + v.x * s + v.y * c }));
        let best = null, bd = Infinity;   // leave through the nearest real edge
        P.forEach((a, i) => { const e = P[(i + 1) % P.length], dx = e.x - a.x, dy = e.y - a.y, t = LS.utils.clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), q = { x: a.x + dx * t, y: a.y + dy * t }, d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = q; } });
        if (best) { p.x = best.x + (best.x - p.x) / (bd || 1); p.y = best.y + (best.y - p.y) / (bd || 1); }
        if (o.props.collides === false) continue;
        if (!b.isStatic) Matter.Body.applyForce(b, p, { x: p.vx * 1e-5, y: p.vy * 1e-5 + .00002 * g.y });   // fluid pushes, lifts and weighs on shapes
        p.vx *= .6; p.vy *= .6; p.T += (+o.props.temperature - p.T) * .08;
      }
      if (e.above && p.T >= e.above[0]) { p.k = e.above[1]; p.life = LS.elements[p.k].life || 0; }   // boil / burn
      else if (e.below && p.T <= e.below[0]) p.k = e.below[1];                                          // condense
      if (e.life && (p.life -= dt) <= 0) { L.splice(i, 1); continue; }
      const key = Math.floor(p.x / this.cell) * 20011 + Math.floor(p.y / this.cell); (grid.get(key) || grid.set(key, []).get(key)).push(p);
    }
    for (const p of L) {   // neighbours: spacing, viscosity, reactions
      const ex = LS.elements[p.k], cx = Math.floor(p.x / this.cell), cy = Math.floor(p.y / this.cell);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of grid.get((cx + a) * 20011 + cy + b) || []) {
        if (q === p || q.k < p.k && false) continue; const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
        if (d > this.cell || !d) continue; if (q.k !== p.k && p.k < q.k) LS.reactions.try(p, q);
        if (ex.kind === 'liquid' && LS.elements[q.k].kind === 'liquid') {
          const push = (this.cell - d) * .08; p.x -= dx / d * push; p.y -= dy / d * push;
          const v = ex.visc * .5; p.vx += (q.vx - p.vx) * v * .2; p.vy += (q.vy - p.vy) * v * .2;   // viscosity: honey-like when high
          p.T += (q.T - p.T) * .01;
        }
      }
    }
  },
  erase(x, y, r) { this.list = this.list.filter(p => Math.hypot(p.x - x, p.y - y) > r); },
  clear() { this.list = []; },
  mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
  drawFluid(ctx) {   // blobs merge into one smooth surface (metaball threshold), drawn at low resolution then scaled up
    const cam = LS.camera, k = .3, w = Math.ceil(cam.W * k), h = Math.ceil(cam.H * k), groups = {};
    for (const p of this.list) if (LS.elements[p.k].kind === 'liquid') (groups[p.k] = groups[p.k] || []).push(p);
    if (!Object.keys(groups).length) return;
    if (!this.fc || this.fc.width !== w || this.fc.height !== h) { this.fc = this.mk(w, h); this.fx = this.fc.getContext('2d', { willReadFrequently: true }); }
    if (!this.sp) { this.sp = this.mk(32, 32); const g = this.sp.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }
    const fx = this.fx, r = 15 * cam.zoom * k; ctx.setTransform(LS.renderer.dpr, 0, 0, LS.renderer.dpr, 0, 0);
    for (const [key, ps] of Object.entries(groups)) {
      fx.clearRect(0, 0, w, h);
      for (const p of ps) fx.drawImage(this.sp, ((p.x - cam.x) * cam.zoom + cam.W / 2) * k - r, ((p.y - cam.y) * cam.zoom + cam.H / 2) * k - r, r * 2, r * 2);
      const img = fx.getImageData(0, 0, w, h), a = img.data, hx = LS.elements[key].color, R = parseInt(hx.slice(1, 3), 16), G = parseInt(hx.slice(3, 5), 16), B = parseInt(hx.slice(5, 7), 16);
      for (let i = 0; i < a.length; i += 4) { const v = Math.max(0, Math.min(1, (a[i + 3] / 255 - .4) * 8)); a[i] = R; a[i + 1] = G; a[i + 2] = B; a[i + 3] = v * 235; }
      fx.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(this.fc, 0, 0, cam.W, cam.H);
    }
  },
  draw(ctx) {   // gas in the world, then the smooth liquid surface on top
    for (const p of this.list) { const e = LS.elements[p.k]; if (e.kind === 'liquid') continue; ctx.fillStyle = e.color; ctx.globalAlpha = e.kind === 'gas' ? .13 : .9; ctx.beginPath(); ctx.arc(p.x, p.y, e.kind === 'gas' ? 16 : 6, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; this.drawFluid(ctx);
  }
};
