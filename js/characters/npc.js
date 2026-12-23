// Stick people: one solid body each (stable), a drawn skeleton, joystick control, health, heat and impact injury.
LS.pad = { l: 0, r: 0, u: 0, d: 0 };
LS.npc = {
  list: [], max: 60, selected: null,
  bodies() { return this.list.map(n => n.body); },
  add(x, y) {
    if (this.list.length >= this.max) { alert('Maximum of ' + this.max + ' people reached.'); return null; }
    const M = Matter.Body, b = Matter.Bodies.rectangle(x, y, 22, 64, { chamfer: { radius: 10 }, friction: .05, frictionAir: .01, restitution: 0 });
    M.setMass(b, 2); M.setInertia(b, Infinity);
    const n = { id: LS.utils.uid(), body: b, health: 100, alive: true, dead: 0, alpha: 1, phase: 0, facing: 1, ground: false, crouch: false, hot: 0, color: '#111' };
    b.plugin = { npc: n }; Matter.Composite.add(LS.world.engine.world, b); this.list.push(n); return n;
  },
  remove(n) { Matter.Composite.remove(LS.world.engine.world, n.body); this.list.splice(this.list.indexOf(n), 1); if (this.selected === n) this.selected = null; },
  hit(n, impact) { if (n.alive) n.health -= Math.max(0, impact - 25) * .4; },
  step(dt) {
    const M = Matter.Body, solids = LS.objects.map(o => o.body);
    for (const n of this.list.slice()) {
      const b = n.body; M.setAngle(b, 0); M.setAngularVelocity(b, 0);
      let heat = 0; for (const o of LS.objects) if (+o.props.temperature > 60 && Matter.Bounds.overlaps(b.bounds, o.body.bounds)) heat += .15;
      for (const p of LS.particles.list) if (p.T > 60 && Math.abs(p.x - b.position.x) < 24 && Math.abs(p.y - b.position.y) < 36) heat += .02;
      n.hot = heat > 0 ? 300 : Math.max(0, n.hot - dt);
      if (n.alive) { n.health -= Math.min(heat, 2) * dt / 16.7; if (n.health <= 0) { n.alive = false; if (this.selected === n) this.selected = null; } }
      if (!n.alive) { n.dead += dt; n.alpha = Math.max(0, Math.min(1, 1 - (n.dead - 1500) / 1000)); if (n.dead > 2500) this.remove(n); continue; }
      const below = Matter.Query.region(solids, { min: { x: b.bounds.min.x + 2, y: b.bounds.max.y - 1 }, max: { x: b.bounds.max.x - 2, y: b.bounds.max.y + 4 } });
      n.ground = b.bounds.max.y >= -2 || below.length > 0;
      const ctl = n === this.selected ? LS.pad : { l: 0, r: 0, u: 0, d: 0 }, dir = ctl.r - ctl.l; n.crouch = !!ctl.d && n.ground;
      const sp = n.crouch ? 1.2 : 2.8, vx = b.velocity.x;
      if (dir) { n.facing = dir; M.setVelocity(b, { x: vx + (dir * sp - vx) * .3, y: b.velocity.y }); } else if (n.ground) M.setVelocity(b, { x: vx * .8, y: b.velocity.y });
      if (ctl.u && n.ground) M.setVelocity(b, { x: b.velocity.x, y: -11 });
      n.phase += (n.ground ? Math.abs(b.velocity.x) : 1.2) * .09 * dt / 16.7;
    }
  },
  draw(ctx) {
    const t = performance.now();
    for (const n of this.list) {
      const b = n.body, P = LS.rig.pose(n, b, t), sel = this.selected === n;
      ctx.save(); ctx.globalAlpha = n.alpha; ctx.translate(b.position.x, b.position.y + 32);
      if (!n.alive) ctx.rotate(n.facing * Math.min(1, n.dead / 500) * 1.5); ctx.translate(0, -32);
      ctx.lineCap = ctx.lineJoin = 'round';
      for (const pass of sel ? [1, 0] : [0]) {
        const col = pass ? 'rgba(31,91,255,.4)' : n.hot ? '#c0392b' : n.health < 30 ? '#4a3a3a' : n.color, w = pass ? 13 : 7;
        ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = w;
        const line = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); };
        P.limbs.slice(0, 1).forEach(line); line(P.torso); P.limbs.slice(1).forEach(line);
        ctx.beginPath(); ctx.arc(P.head.x, P.head.y, 12.5 + (pass ? 3 : 0), 0, 7); ctx.fill();
      }
      ctx.restore();
      if (n.alive && n.health < 100) { ctx.fillStyle = '#ddd'; ctx.fillRect(b.position.x - 15, b.position.y - 50, 30, 4); ctx.fillStyle = n.health > 30 ? '#1fa971' : '#e8453c'; ctx.fillRect(b.position.x - 15, b.position.y - 50, 30 * Math.max(0, n.health) / 100, 4); }
    }
  }
};
