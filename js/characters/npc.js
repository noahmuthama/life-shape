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
    Matter.Body.setVelocity(b, old.velocity); b.plugin = { npc: n }; Matter.Composite.remove(W, old); n.body = b; n.stance = 'stand'; if (!n.ride) Matter.Composite.add(W, b);
  },
  add(x, y, look, oldColor) {
    if (this.list.length >= this.max) { alert('Maximum of ' + this.max + ' people reached.'); return null; }
    const k = this.clean(look, oldColor), b = this.makeBody(x, y, k);
    const n = { id: LS.utils.uid(), body: b, look: k, health: 100, alive: true, dead: 0, alpha: 1, phase: 0, facing: 1, ground: false, stance: 'stand', pose: null, hot: 0 };
    b.plugin = { npc: n }; Matter.Composite.add(LS.world.engine.world, b); this.list.push(n); return n;
  },
  remove(n) { Matter.Composite.remove(LS.world.engine.world, n.body); this.list.splice(this.list.indexOf(n), 1); if (this.selected === n) { this.selected = null; LS.panel.refresh(); } },
  stance(n, s) {   // resize the body to match the pose, feet stay put; refuse if something is in the way
    if (n.look.kind === 'creature') return false;
    const k = n.look, old = n.body, full = this.box(k); let { w, h } = full;
    if (s !== 'stand') { const d = LS.rig.dims(k), p = LS.rig.still({ look: k, facing: 1, stance: s }); h = Math.max(2 * d.R, d.H / 2 - p.head.y + d.R) * k.size; if (s === 'lie') w = d.H * k.size; }
    const x = old.position.x, y = old.bounds.max.y, grows = h > old.bounds.max.y - old.bounds.min.y + 1 || w > old.bounds.max.x - old.bounds.min.x + 1;
    if (grows && Matter.Query.region(LS.objects.filter(o => !o.hidden && o.props.collides !== false && !(n.holding && n.holding.o === o)).map(o => o.body), { min: { x: x - w / 2 + 3, y: y - h + 2 }, max: { x: x + w / 2 - 3, y: y - 4 } }).length) return false;
    const b = Matter.Bodies.rectangle(x, y - h / 2, w, h, { chamfer: { radius: Math.min(w, h) * .4 }, collisionFilter: { group: -7777 }, friction: .05, frictionAir: .01, restitution: 0 });
    Matter.Body.setMass(b, 2); Matter.Body.setInertia(b, Infinity); Matter.Body.setVelocity(b, old.velocity); b.plugin = { npc: n };
    const W = LS.world.engine.world; Matter.Composite.remove(W, old); Matter.Composite.add(W, b); n.body = b; n.stance = s; return true;
  },
  fight(n, dt) {   // timed by the simulation, so pause, speed and reset all apply
    const a = n.act, was = a.el; a.el += dt;
    if (a.k === 'fight' && a.lag === 0) for (const d of [600, 1500, 2400]) if (was < d && a.el >= d) { a.other.health -= 7; n.health -= 3; }
    if (a.el > a.ms) n.act = null;
  },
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
      n.ground = b.bounds.max.y >= -2 || below.length > 0 || [b.bounds.min.x + 2, b.position.x, b.bounds.max.x - 2].some(x => LS.terrain.solid(x, b.bounds.max.y + 4));
      if (n.act) this.fight(n, dt);
      const ctl = n === this.selected ? LS.pad : { l: 0, r: 0, u: 0, d: 0 }, push = ctl.r - ctl.l, dir = Math.sign(push);
      if (ctl.u || (dir && n.pose !== 'crouch')) n.pose = null;
      const want = n.swim || !n.ground ? 'stand' : ctl.d ? 'crouch' : n.pose || 'stand';
      if (want !== n.stance) this.stance(n, want);
      const still = n.stance !== 'stand' && n.stance !== 'crouch';
      if (n.act && n.act.k === 'fight') { M.setVelocity(b, { x: 0, y: b.velocity.y }); continue; }
      const sp = still ? 0 : n.stance === 'crouch' ? 1.2 : Math.min(ctl.cap || 4.2, Math.abs(push) * 4.2), body = n.body, vx = body.velocity.x;
      if (dir) { n.facing = dir; M.setVelocity(body, { x: vx + (dir * sp - vx) * .3, y: body.velocity.y }); } else if (n.ground) M.setVelocity(body, { x: vx * .8, y: body.velocity.y });
      if (ctl.u && n.ground && n.stance === 'stand') M.setVelocity(n.body, { x: n.body.velocity.x, y: -11 });
      if (dir && !still) { const T = LS.terrain, q = n.body, x = (dir > 0 ? q.bounds.max.x : q.bounds.min.x) + dir * 4, f = q.bounds.max.y;   // climb land in the way
        if (T.solid(x, f - 2) && (!T.v[Math.round(x / 8)] || !T.solid(x, f - 24))) { M.translate(q, { x: 0, y: -4 }); M.setVelocity(q, { x: dir * sp, y: 0 }); } }
      this.water(n, ctl);
      n.phase += (n.ground ? Math.abs(n.body.velocity.x) : 1.2) * .09 * dt / 16.7;
    }
  },
  water(n, ctl) {   // wade when shallow; swim automatically before going under
    const b = n.body, h = b.bounds.max.y - b.bounds.min.y, half = (b.bounds.max.x - b.bounds.min.x) / 2 + 24;
    let c = 0, top = Infinity;
    for (const p of LS.particles.list) if (LS.elements[p.k].kind === 'liquid' && Math.abs(p.x - b.position.x) < half && p.y > b.bounds.min.y - h) { c++; top = Math.min(top, p.y); if (p.y < b.bounds.max.y) p.vx += b.velocity.x * .03; }
    if (c <= 8) top = Infinity;
    const wt = LS.terrain.waterTop(b.position.x, b.bounds.min.y, b.bounds.max.y - 1); if (wt !== null) top = Math.min(top, wt);
    const depth = top < Infinity ? (b.bounds.max.y - top) / h : 0; n.swim = depth > .55;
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
      for (const pass of sel ? [1, 0] : [0]) for (const layer of [-1, 0, 1, 2]) P.forEach((p, i) => {
        const j = J[i], a = P[j.p], r = j.r || 3.5, g = pass * 2;
        if ((p.far ? -1 : j.t === 'eye' ? 2 : j.t === 'head' || j.t === 'ear' ? 1 : 0) !== layer) return;
        ctx.strokeStyle = ctx.fillStyle = pass ? 'rgba(31,91,255,.35)' : p.far ? '#' + ink().slice(1).replace(/../g, v => Math.round(parseInt(v, 16) * .6 + 102).toString(16).padStart(2, '0')) : ink();
        if (j.t === 'eye') { if (pass) return; ctx.fillStyle = '#fff'; dot(p, r); ctx.fillStyle = '#000'; dot({ x: p.x + r * .3, y: p.y }, r * .5); return; }
        if (j.t === 'ear') { const b = a || p, mx = (b.x + p.x) / 2, my = (b.y + p.y) / 2; ctx.lineWidth = 2 + g; ctx.beginPath(); ctx.moveTo(mx - r * .6, my); ctx.lineTo(p.x, p.y); ctx.lineTo(mx + r * .6, my); ctx.closePath(); ctx.fill(); ctx.stroke(); return; }
        if (a) { ctx.lineWidth = g * 2 + (j.t === 'head' ? 10 : j.t === 'foot' ? 2 * (J[j.p].r || 4) - 1 : 2 * r); path([a, p]); }
        if (j.t === 'foot') { ctx.beginPath(); ctx.ellipse(p.x + r * .4, p.y, r * 1.35 + g, r + g, 0, 0, 7); ctx.fill(); }
        else dot(p, r + g);
        if (j.t === 'head' && !pass) { dot({ x: p.x + r * .95, y: p.y + r * .25 }, r * .42); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(p.x + r * .65, p.y + r * .2, r * .4, .7, 2.2); ctx.stroke(); }
      });
      this.joints = P;
    } else {
      ctx.translate(0, -LS.rig.dims(k).H * k.size / 2); ctx.scale(k.size, k.size);
      const P = LS.rig.pose(n, b, t), { head: h, neck, hip, R, limbs } = P;
      if (n.holding) { const s = { x: neck.x, y: neck.y + 3 }, hand = { x: n.facing * 20, y: n.holding.high ? h.y - 14 : neck.y + 8 };
        for (const i of [0, 3]) limbs[i] = [s, { x: (s.x + hand.x) / 2, y: (s.y + hand.y) / 2 + 3 }, hand]; }
      if (n.act) { const a = n.act, f = n.facing, el = a.el, s = { x: neck.x, y: neck.y + 3 };
        if (a.k === 'eat') limbs[3] = [s, { x: s.x + f * 9, y: s.y + 7 }, { x: h.x + f * (6 + Math.sin(el / 110) * 2), y: h.y + 5 }];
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
        const ch = P.chest, mid = ch ? { x: 2 * ch.x - (neck.x + hip.x) / 2, y: 2 * ch.y - (neck.y + hip.y) / 2 } : null;
        paint(pass, 'body'); ctx.lineWidth = 5 + pass * 5; ctx.beginPath(); ctx.moveTo(hip.x, hip.y); mid ? ctx.quadraticCurveTo(mid.x, mid.y, neck.x, neck.y) : ctx.lineTo(neck.x, neck.y); ctx.stroke(); line([neck, h], 'body');
        if (k.sex === 'female') { const to = ch || neck, d = Math.hypot(to.x - hip.x, to.y - hip.y) || 1, ux = (to.x - hip.x) / d, uy = (to.y - hip.y) / d, at = (a, s) => ({ x: hip.x + ux * a - uy * s, y: hip.y + uy * a + ux * s });
          line([at(7, 0), at(-4, -7), at(-4, 7), at(7, 0)], 'body');
          const x = d => h.x - n.facing * d; paint(pass, 'head'); ctx.lineWidth = 3.5 + pass * 4; ctx.beginPath(); ctx.moveTo(x(R * .6), h.y - R * .6); ctx.quadraticCurveTo(x(R + 8), h.y - R, x(R + 4), h.y + R); ctx.stroke(); }
        paint(pass, 'head'); dot(h, R + pass * 2);
      }
      this.joints = [h, neck, hip].concat(...limbs.map(l => l.slice(1)));
    }
    ctx.restore();
  },
  animate(n, t) {   // planted feet and bending knees on top of whatever body the user built
    const J = n.look.joints, m = n.look.move, sp = Math.min(1, Math.abs(n.body.velocity.x) / 1.5), limb = j => j && (j.t === 'leg' || j.t === 'foot');
    const P = J.map(j => { let { x, y } = j;
      if (m === 'swim') y += Math.sin(t * .006 + x * .09) * 3;
      if (m === 'slither') y -= Math.abs(Math.sin(n.phase + x * .09)) * 6 * Math.max(sp, .3);
      if (m === 'walk' && !limb(j) && t) y += j.t === 'tail' ? Math.sin(t * .004 + x * .05) * 2.5 : Math.sin(t * .003) * .6 * (1 - sp);
      return { x, y }; });
    if (m !== 'walk') return P;
    const legs = []; J.forEach((j, i) => { const k = J[j.p]; if (limb(j) && limb(k) && J[k.p] && !limb(J[k.p])) legs.push([k.p, j.p, i]); });
    const gait = legs.length === 4 ? [0, .5, .5, 0] : null;
    legs.forEach(([a, b, c], n0) => {
      const h = J[a], k = J[b], o = J[c], l1 = Math.hypot(k.x - h.x, k.y - h.y) || 1, l2 = Math.hypot(o.x - k.x, o.y - k.y) || 1, stride = Math.min(18, (l1 + l2) * .6);
      const u = ((n.phase / .09) / (stride * n.look.size / .6) + (gait ? gait[n0] : n0 / legs.length)) % 1, sw = u < .6 ? 0 : (u - .6) / .4;
      const foot = { x: o.x + stride * (sw ? sw - .5 : .5 - u / .6) * sp, y: o.y - Math.sin(Math.PI * sw) * 6 * sp - (n.ground ? 0 : 6) };
      const hip = P[a]; let dx = foot.x - hip.x, dy = foot.y - hip.y, d = Math.hypot(dx, dy) || 1; const max = (l1 + l2) * .999;
      if (d > max) { dx *= max / d; dy *= max / d; d = max; foot.x = hip.x + dx; foot.y = hip.y + dy; }
      const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * (((o.x - h.x) * (k.y - h.y) - (o.y - h.y) * (k.x - h.x)) < 0 ? -1 : 1);
      P[b] = { x: hip.x + dx / d * along - dy / d * out, y: hip.y + dy / d * along + dx / d * out }; P[c] = foot;
      if (n0 % 2) P[b].far = P[c].far = true;
    });
    return P;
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
