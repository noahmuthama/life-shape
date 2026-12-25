// Stick people: one solid body each (stable), a drawn skeleton, joystick control, health, heat and impact injury.
LS.pad = { l: 0, r: 0, u: 0, d: 0 };
LS.npc = {
  list: [], max: 60, selected: null,
  bodies() { return this.list.filter(n => !n.ride).map(n => n.body); },
  parts: ['head', 'body', 'arms', 'legs'],
  box(k) { if (k.kind !== 'creature') return { w: 22 * k.size, h: LS.rig.dims(k).H * k.size };
    const x = k.joints.map(j => Math.abs(j.x) + j.r), y = k.joints.map(j => j.y - j.r); return { w: Math.max(12, 2 * Math.max(...x)) * k.size, h: Math.max(12, -Math.min(...y)) * k.size }; },
  clean(k, old) {   // fill in and limit the look, including people saved before looks existed
    k = k || {};
    if (k.kind === 'creature') { const f = (v, a, b) => LS.utils.clamp(+v || 0, a, b), col = /^#[0-9a-f]{6}$/i.test(k.col && k.col.body) ? k.col.body : '#000000';
      return { kind: 'creature', move: ['walk', 'swim', 'slither'].includes(k.move) ? k.move : 'walk', size: f(k.size || 1, .5, 2.5), col: { body: col },
        joints: (k.joints || []).slice(0, 60).map((j, i) => ({ x: f(j.x, -90, 90), y: f(j.y, -120, 0), r: f(j.r, 0, 20), p: i ? f(j.p | 0, 0, i - 1) : -1, t: ['body', 'neck', 'leg', 'foot', 'tail', 'head', 'ear', 'eye'].includes(j.t) ? j.t : j.r > 6 ? 'head' : 'body' })) }; } const col = v => /^#[0-9a-f]{6}$/i.test(v) ? v : '#000000', num = (v, hi) => LS.utils.clamp(+v || 1, .5, hi), c = k.col || {};
    const o = { sex: k.sex === 'female' ? 'female' : 'male', size: num(k.size, 2.5), head: num(k.head, 2), torso: num(k.torso, 2), arms: num(k.arms, 2), legs: num(k.legs, 2), col: {} };
    this.parts.forEach(p => o.col[p] = col(c[p] || old)); return o;
  },
  makeBody(x, y, k) {
    const { w, h } = this.box(k), b = Matter.Bodies.rectangle(x, y, w, h, { chamfer: { radius: Math.min(w, h) * .4 }, collisionFilter: { group: -7777 }, friction: .05, frictionAir: .01, restitution: 0 });
    Matter.Body.setMass(b, 2); Matter.Body.setInertia(b, Infinity); return b;
  },
  reshape(n) {   // new body after a size or length change, feet stay where they were
    const old = n.body, W = LS.world.engine.world, H = this.box(n.look).h, b = this.makeBody(old.position.x, old.bounds.max.y - H / 2, n.look);
    Matter.Body.setVelocity(b, old.velocity); b.plugin = { npc: n }; Matter.Composite.remove(W, old); n.body = b; if (!n.ride) Matter.Composite.add(W, b);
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
    const kept = this.list.map(p => [p, p.facing]); this.stepMove(dt);
    for (const [p, f] of kept) if (p.holding && p.facing !== f) { const q = p.holding.o.body; Matter.Body.setPosition(q, { x: 2 * p.body.position.x - q.position.x, y: q.position.y }); }
    this.carry();
  },
  stepMove(dt) {
    const M = Matter.Body, solids = LS.objects.flatMap(o => o.body.parts.length > 1 ? o.body.parts.slice(1) : [o.body]);
    for (const n of this.list.slice()) {
      if (n.ride) continue; const b = n.body; M.setAngle(b, 0); M.setAngularVelocity(b, 0);
      let heat = 0; for (const o of LS.objects) if (+o.props.temperature > 60 && Matter.Bounds.overlaps(b.bounds, o.body.bounds)) heat += .15;
      for (const p of LS.particles.list) if (p.T > 60 && Math.abs(p.x - b.position.x) < 24 * n.look.size && Math.abs(p.y - b.position.y) < (b.bounds.max.y - b.bounds.min.y) / 2 + 4) heat += .02;
      n.hot = heat > 0 ? 300 : Math.max(0, n.hot - dt);
      if (n.alive) { n.health -= Math.min(heat, 2) * dt / 16.7; if (n.health <= 0) { n.alive = false; if (this.selected === n) { this.selected = null; LS.panel.refresh(); } } }
      if (!n.alive) { n.dead += dt; n.alpha = Math.max(0, Math.min(1, 1 - (n.dead - 1500) / 1000)); if (n.dead > 2500) this.remove(n); continue; }
      const below = Matter.Query.region(solids, { min: { x: b.bounds.min.x + 2, y: b.bounds.max.y - 1 }, max: { x: b.bounds.max.x - 2, y: b.bounds.max.y + 4 } });
      n.ground = b.bounds.max.y >= -2 || below.length > 0;
      const ctl = n === this.selected ? LS.pad : { l: 0, r: 0, u: 0, d: 0 }, dir = ctl.r - ctl.l; n.crouch = !!ctl.d && n.ground;
      if (n.act && n.act.k === 'fight') { M.setVelocity(b, { x: 0, y: b.velocity.y }); continue; }
      const sp = n.crouch ? 1.2 : 2.8, vx = b.velocity.x;
      if (dir) { n.facing = dir; M.setVelocity(b, { x: vx + (dir * sp - vx) * .3, y: b.velocity.y }); } else if (n.ground) M.setVelocity(b, { x: vx * .8, y: b.velocity.y });
      if (ctl.u && n.ground) M.setVelocity(b, { x: b.velocity.x, y: -11 });
      this.water(n, ctl);
      n.phase += (n.ground ? Math.abs(b.velocity.x) : 1.2) * .09 * dt / 16.7;
    }
  },
  water(n, ctl) {   // wade when shallow; swim automatically before going under
    const b = n.body, h = b.bounds.max.y - b.bounds.min.y, half = (b.bounds.max.x - b.bounds.min.x) / 2 + 24;
    let c = 0, top = Infinity;
    for (const p of LS.particles.list) if (LS.elements[p.k].kind === 'liquid' && Math.abs(p.x - b.position.x) < half && p.y > b.bounds.min.y - h) { c++; top = Math.min(top, p.y); if (p.y < b.bounds.max.y) p.vx += b.velocity.x * .03; }
    const depth = c > 8 ? (b.bounds.max.y - top) / h : 0; n.swim = depth > .55;
    if (depth <= 0) return;
    let { x, y } = b.velocity; x *= .93;
    if (n.swim) { const goal = ctl.u ? -3 : ctl.d ? 2.5 : LS.utils.clamp((top + h * .65 - b.position.y - h / 2) * .05, -2, 2); y += (goal - y) * .25 - LS.world.engine.gravity.y * .28; }
    Matter.Body.setVelocity(b, { x, y });
  },
  figure(ctx, n, t) {
    const b = n.body, k = n.look, half = (b.bounds.max.y - b.bounds.min.y) / 2, sel = this.selected === n;
    ctx.save(); ctx.globalAlpha = n.alpha; ctx.translate(b.position.x, b.position.y + half);
    if (!n.alive) ctx.rotate(n.facing * Math.min(1, n.dead / 500) * 1.5);
    ctx.lineCap = ctx.lineJoin = 'round';
    const paint = (pass, part) => ctx.strokeStyle = ctx.fillStyle = pass ? 'rgba(31,91,255,.35)' : n.hot ? '#c0392b' : n.health < 30 ? '#4a3a3a' : k.col[part];
    const path = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); };
    const dot = (p, r) => { ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); };
    if (k.kind === 'creature') {
      ctx.scale(n.facing * k.size, k.size); const P = this.animate(n, t);
      const J = k.joints, ink = () => n.hot ? '#c0392b' : k.col.body;
      for (const pass of sel ? [1, 0] : [0]) for (const layer of [0, 1, 2]) P.forEach((p, i) => {
        const j = J[i], a = P[j.p], r = j.r || 3.5, g = pass * 2;
        if ((j.t === 'eye' ? 2 : j.t === 'head' || j.t === 'ear' ? 1 : 0) !== layer) return;
        ctx.strokeStyle = ctx.fillStyle = pass ? 'rgba(31,91,255,.35)' : ink();
        if (j.t === 'eye') { if (pass) return; ctx.fillStyle = '#fff'; dot(p, r); ctx.fillStyle = '#000'; dot({ x: p.x + r * .3, y: p.y }, r * .5); return; }
        if (j.t === 'ear') { const b = a || p, mx = (b.x + p.x) / 2, my = (b.y + p.y) / 2; ctx.lineWidth = 2 + g; ctx.beginPath(); ctx.moveTo(mx - r * .6, my); ctx.lineTo(p.x, p.y); ctx.lineTo(mx + r * .6, my); ctx.closePath(); ctx.fill(); ctx.stroke(); return; }
        if (a) { ctx.lineWidth = g * 2 + (j.t === 'head' ? 10 : j.t === 'foot' ? 2 * (J[j.p].r || 4) - 1 : 2 * r); path([a, p]); }
        if (j.t === 'foot') { ctx.beginPath(); ctx.ellipse(p.x + r * .4, p.y, r * 1.35 + g, r + g, 0, 0, 7); ctx.fill(); }
        else dot(p, r + g);
        if (j.t === 'head' && !pass) { dot({ x: p.x + r * .95, y: p.y + r * .25 }, r * .42); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(p.x + r * .65, p.y + r * .2, r * .4, .7, 2.2); ctx.stroke(); }
      });
      this.joints = P;
    } else {
      ctx.translate(0, -half); ctx.scale(k.size, k.size);
      const P = LS.rig.pose(n, b, t), { head: h, neck, hip, R, limbs } = P;
      if (n.holding) { const s = { x: neck.x, y: neck.y + 3 }, hand = { x: n.facing * 20, y: n.holding.high ? h.y - 14 : neck.y + 8 };
        for (const i of [0, 3]) limbs[i] = [s, { x: (s.x + hand.x) / 2, y: (s.y + hand.y) / 2 + 3 }, hand]; }
      if (n.act) { const a = n.act, f = n.facing, el = t - a.t0, s = { x: neck.x, y: neck.y + 3 };
        if (el > a.ms) n.act = null;
        else if (a.k === 'greet') limbs[3] = [s, { x: s.x + f * 10, y: s.y - 2 }, { x: s.x + f * (14 + Math.sin(el / 130) * 4), y: s.y - 15 }];
        else {   // guard up, take turns to jab, the one being hit leans back; feet stay planted
          const u = ((el + a.lag) % 600) / 600, jab = a.lag === 0 === (Math.floor(el / 600) % 2 === 0), k = Math.sin(Math.PI * Math.min(1, (el % 600) / 420)), lean = f * (jab ? 6 * k : -5 * k), hip0 = { x: hip.x, y: hip.y + 3 }, low = neck.y - hip.y;
          Object.assign(neck, { x: lean, y: neck.y + 3 }); Object.assign(h, { x: lean * 1.4 + f * 2, y: neck.y - R }); Object.assign(hip, hip0);
          const sh = { x: neck.x, y: neck.y + 3 }, foot = limbs[1][2].y, guard = dx => [sh, { x: sh.x + f * 3, y: sh.y + 10 }, { x: sh.x + f * dx, y: sh.y - 3 }];
          limbs[0] = guard(9); limbs[3] = jab ? [sh, { x: sh.x + f * (7 + 8 * k), y: sh.y + 6 * (1 - k) }, { x: sh.x + f * (11 + 17 * k), y: sh.y - 2 }] : guard(13);
          limbs[1] = [hip, { x: f * 8, y: (hip.y + foot) / 2 }, { x: f * 9, y: foot }]; limbs[2] = [hip, { x: -f * 6, y: (hip.y + foot) / 2 }, { x: -f * 11, y: foot }]; } }
      for (const pass of sel ? [1, 0] : [0]) {
        const line = (pts, part) => { paint(pass, part); ctx.lineWidth = 4.5 + pass * 5; path(pts); };
        limbs.forEach((l, i) => { const leg = i === 1 || i === 2; line(leg ? l.concat({ x: l[2].x + n.facing * 3.5, y: l[2].y }) : l, leg ? 'legs' : 'arms'); });
        line([neck, hip], 'body');
        if (k.sex === 'female') { line([{ x: hip.x, y: hip.y - 7 }, { x: hip.x - 7, y: hip.y + 4 }, { x: hip.x + 7, y: hip.y + 4 }, { x: hip.x, y: hip.y - 7 }], 'body');
          const x = d => h.x - n.facing * d; paint(pass, 'head'); ctx.lineWidth = 3.5 + pass * 4; ctx.beginPath(); ctx.moveTo(x(R * .6), h.y - R * .6); ctx.quadraticCurveTo(x(R + 8), h.y - R, x(R + 4), h.y + R); ctx.stroke(); }
        paint(pass, 'head'); dot(h, R + pass * 2);
      }
      this.joints = [h, neck, hip].concat(...limbs.map(l => l.slice(1)));
    }
    ctx.restore();
  },
  animate(n, t) {   // movement templates, applied on top of whatever body the user built
    const J = n.look.joints, m = n.look.move, sp = Math.min(1, Math.abs(n.body.velocity.x) / 2), legs = [], limb = j => j && (j.t === 'leg' || j.t === 'foot');
    return J.map((j, i) => { let { x, y } = j;
      if (m === 'walk' && limb(j)) { let top = i, d = 1; while (limb(J[J[top].p])) { top = J[top].p; d++; } if (!legs.includes(top)) legs.push(top);
        const a = n.phase * 1.6 + legs.indexOf(top) * Math.PI; x += Math.sin(a) * 4 * d * sp; y -= Math.max(0, Math.cos(a)) * 2.5 * d * sp; }
      if (m === 'swim') y += Math.sin(t * .006 + x * .09) * 3;
      if (m === 'slither') y -= Math.abs(Math.sin(n.phase + x * .09)) * 6 * Math.max(sp, .3);
      return { x, y }; });
  },
  near(n) {   // closest shape this person can reach, if any
    const b = n.body, reach = 30 * n.look.size, gap = o => Math.hypot(Math.max(o.body.bounds.min.x - b.bounds.max.x, b.bounds.min.x - o.body.bounds.max.x, 0), Math.max(o.body.bounds.min.y - b.bounds.max.y, b.bounds.min.y - o.body.bounds.max.y, 0));
    return LS.objects.filter(o => !o.body.isStatic && !o.hidden && gap(o) < reach).sort((p, q) => gap(p) - gap(q))[0];
  },
  hold(n) {   // grab the nearest free shape within reach, or let go
    if (n.holding) { n.holding = null; return; }
    const b = n.body, o = this.near(n);
    if (!o) return alert('Walk closer to a shape that is not fixed.');
    n.facing = o.body.position.x < b.position.x ? -1 : 1; n.holding = { o, high: false };
  },
  carry() {
    for (const n of this.list) { const h = n.holding; if (!h) continue;
      if (!n.alive || !LS.objects.includes(h.o)) { n.holding = null; continue; }
      const b = n.body, q = h.o.body, B = q.bounds, w = (B.max.x - B.min.x) / 2, ht = (B.max.y - B.min.y) / 2, max = 9 / Math.max(1, q.mass / 8), c = v => LS.utils.clamp(v * .25, -max, max);
      const x = b.position.x + n.facing * (w + (b.bounds.max.x - b.bounds.min.x) / 2 + 4), y = h.high ? b.bounds.min.y - ht : b.bounds.max.y - ht - 14;
      Matter.Body.setVelocity(q, { x: c(x - q.position.x) + b.velocity.x, y: c(y - q.position.y) }); Matter.Body.setAngularVelocity(q, q.angularVelocity * .8);
    }
  },
  draw(ctx, inside) {
    const t = performance.now();
    for (const n of this.list) {
      if (n.ride || !!n.inside !== !!inside) continue;
      this.figure(ctx, n, t);
      const b = n.body;
      if (n.alive && n.health < 100) { ctx.fillStyle = '#ddd'; ctx.fillRect(b.position.x - 15, b.bounds.min.y - 18, 30, 4); ctx.fillStyle = n.health > 30 ? '#1fa971' : '#e8453c'; ctx.fillRect(b.position.x - 15, b.bounds.min.y - 18, 30 * Math.max(0, n.health) / 100, 4); }
    }
  }
};
