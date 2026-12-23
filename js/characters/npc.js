// Stick people: one solid body each (stable), a drawn skeleton, joystick control, health, heat and impact injury.
LS.pad = { l: 0, r: 0, u: 0, d: 0 };
LS.npc = {
  list: [], max: 60, selected: null,
  bodies() { return this.list.map(n => n.body); },
  parts: ['head', 'body', 'arms', 'legs'],
  clean(k, old) {   // fill in and limit the look, including people saved before looks existed
    k = k || {}; const col = v => /^#[0-9a-f]{6}$/i.test(v) ? v : '#000000', num = (v, hi) => LS.utils.clamp(+v || 1, .5, hi), c = k.col || {};
    const o = { sex: k.sex === 'female' ? 'female' : 'male', size: num(k.size, 2.5), head: num(k.head, 2), torso: num(k.torso, 2), arms: num(k.arms, 2), legs: num(k.legs, 2), col: {} };
    this.parts.forEach(p => o.col[p] = col(c[p] || old)); return o;
  },
  makeBody(x, y, k) {
    const s = k.size, b = Matter.Bodies.rectangle(x, y, 22 * s, LS.rig.dims(k).H * s, { chamfer: { radius: 10 * s }, friction: .05, frictionAir: .01, restitution: 0 });
    Matter.Body.setMass(b, 2); Matter.Body.setInertia(b, Infinity); return b;
  },
  reshape(n) {   // new body after a size or length change, feet stay where they were
    const old = n.body, W = LS.world.engine.world, H = LS.rig.dims(n.look).H * n.look.size, b = this.makeBody(old.position.x, old.bounds.max.y - H / 2, n.look);
    Matter.Body.setVelocity(b, old.velocity); b.plugin = { npc: n }; Matter.Composite.remove(W, old); n.body = b; Matter.Composite.add(W, b);
  },
  add(x, y, look, oldColor) {
    if (this.list.length >= this.max) { alert('Maximum of ' + this.max + ' people reached.'); return null; }
    const k = this.clean(look, oldColor), b = this.makeBody(x, y, k);
    const n = { id: LS.utils.uid(), body: b, look: k, health: 100, alive: true, dead: 0, alpha: 1, phase: 0, facing: 1, ground: false, crouch: false, hot: 0 };
    b.plugin = { npc: n }; Matter.Composite.add(LS.world.engine.world, b); this.list.push(n); return n;
  },
  remove(n) { Matter.Composite.remove(LS.world.engine.world, n.body); this.list.splice(this.list.indexOf(n), 1); if (this.selected === n) { this.selected = null; LS.panel.refresh(); } },
  hit(n, impact) { if (n.alive) n.health -= Math.max(0, impact - 25) * .4; },
  step(dt) {
    const M = Matter.Body, solids = LS.objects.map(o => o.body);
    for (const n of this.list.slice()) {
      const b = n.body; M.setAngle(b, 0); M.setAngularVelocity(b, 0);
      let heat = 0; for (const o of LS.objects) if (+o.props.temperature > 60 && Matter.Bounds.overlaps(b.bounds, o.body.bounds)) heat += .15;
      for (const p of LS.particles.list) if (p.T > 60 && Math.abs(p.x - b.position.x) < 24 * n.look.size && Math.abs(p.y - b.position.y) < (b.bounds.max.y - b.bounds.min.y) / 2 + 4) heat += .02;
      n.hot = heat > 0 ? 300 : Math.max(0, n.hot - dt);
      if (n.alive) { n.health -= Math.min(heat, 2) * dt / 16.7; if (n.health <= 0) { n.alive = false; if (this.selected === n) { this.selected = null; LS.panel.refresh(); } } }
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
      const b = n.body, P = LS.rig.pose(n, b, t), sel = this.selected === n, k = n.look, half = (b.bounds.max.y - b.bounds.min.y) / 2, female = k.sex === 'female';
      ctx.save(); ctx.globalAlpha = n.alpha; ctx.translate(b.position.x, b.position.y + half);
      if (!n.alive) ctx.rotate(n.facing * Math.min(1, n.dead / 500) * 1.5); ctx.translate(0, -half); ctx.scale(k.size, k.size);
      ctx.lineCap = ctx.lineJoin = 'round';
      for (const pass of sel ? [1, 0] : [0]) {
        const extra = pass ? 6 : 0, paint = part => ctx.strokeStyle = ctx.fillStyle = pass ? 'rgba(31,91,255,.4)' : n.hot ? '#c0392b' : n.health < 30 ? '#4a3a3a' : k.col[part];
        const path = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); };
        const line = (pts, part) => { paint(part); ctx.lineWidth = 7 + extra; path(pts); ctx.stroke(); };
        line(P.limbs[0], 'arms'); line(P.limbs[1], 'legs'); line(P.limbs[2], 'legs');
        const { head: h, neck, hip, R } = P;
        if (female) {   // ponytail on the side away from where she faces
          const x = d => h.x - n.facing * d; paint('head'); ctx.lineWidth = 6 + extra; ctx.beginPath(); ctx.moveTo(x(R * .6), h.y - R * .6); ctx.quadraticCurveTo(x(R + 11), h.y - R * .7, x(R + 7), h.y + R * .9); ctx.stroke();
        }
        const top = female ? 3 : 8, low = female ? 11 : 3, end = hip.y + (female ? P.L * .5 : 0);
        paint('body'); ctx.lineWidth = 5 + extra; path([{ x: neck.x - top, y: neck.y + 2 }, { x: neck.x + top, y: neck.y + 2 }, { x: hip.x + low, y: end }, { x: hip.x - low, y: end }]); ctx.closePath(); ctx.fill(); ctx.stroke();
        line(P.limbs[3], 'arms');
        paint('head'); ctx.beginPath(); ctx.arc(h.x, h.y, R + (pass ? 3 : 0), 0, 7); ctx.fill();
      }
      ctx.restore();
      if (n.alive && n.health < 100) { ctx.fillStyle = '#ddd'; ctx.fillRect(b.position.x - 15, b.bounds.min.y - 18, 30, 4); ctx.fillStyle = n.health > 30 ? '#1fa971' : '#e8453c'; ctx.fillRect(b.position.x - 15, b.bounds.min.y - 18, 30 * Math.max(0, n.health) / 100, 4); }
    }
  }
};
