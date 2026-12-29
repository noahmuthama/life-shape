// Vehicles are ordinary shapes (editable, dentable) with pinned wheels, seats and drive controls.
(function () {
  const M = Matter, P = s => s.split(' ').map(p => { const [x, y] = p.split(',').map(Number); return { x, y }; });
  const T = {
    bicycle: ['Bicycle', '-40,-6 40,-6 40,4 -40,4', [0, 1], 18, 1, 4],
    car: ['Car (2 seats)', '-70,0 -40,0 -22,-32 28,-32 44,0 72,4 72,22 -70,22', [.18, .82], 16, 2, 9],
    pickup: ['Pickup', '-95,-24 -79,-24 -79,2 5,2 5,-40 45,-40 60,-8 90,-4 90,22 -95,22', [.18, .82], 18, 2, 14],
    lorry: ['Lorry', '-150,-48 -134,-48 -134,0 45,0 45,-60 95,-60 105,22 -150,22', [.1, .3, .85], 20, 2, 30],
    picker: ['Picker', '-80,0 30,0 30,-35 65,-35 80,0 80,20 -80,20', [.18, .82], 18, 1, 25],
    plane: ['Aeroplane', '-90,-48 -72,-48 -48,-15 36,-15 70,-9 94,3 72,14 -66,13 -88,0', [.35, .78], 9, 2, 8],
    custom: ['Build your own', '-80,0 10,0 28,-34 55,-34 75,0 80,0 80,22 -80,22', [.18, .82], 16, 2, 10],
    boat: ['Boat', '-100,-6 100,-6 68,30 -72,30', [], 0, 2, 12],
    drill: ['Drill rig', '-70,-12 -20,-12 -20,-38 25,-38 40,-6 60,-6 60,18 -70,18', [.18, .82], 18, 1, 18],
    collector: ['Soil collector', '-80,-34 -66,-34 -66,-4 6,-4 6,-36 38,-36 54,-6 70,-6 70,16 -80,16', [.18, .82], 17, 1, 14],
    press: ['Shape press', '-75,-50 -15,-50 -15,-6 25,-6 25,-38 55,-38 72,-6 72,18 -75,18', [.18, .82], 18, 1, 24],
    bulldozer: ['Bulldozer', '-70,-10 -15,-10 -15,-40 30,-40 45,-6 65,-6 65,18 -70,18', [.18, .82], 18, 1, 28],
    crane: ['Crane', '-70,-10 -15,-10 -15,-40 30,-40 45,-6 65,-6 65,18 -70,18', [.18, .82], 18, 1, 26],
    harvester: ['Harvester', '-70,-10 -15,-10 -15,-40 30,-40 45,-6 65,-6 65,18 -70,18', [.18, .82], 18, 1, 20],
    dumper: ['Dump truck', '-100,-30 -88,-30 -88,-4 15,-4 15,-44 55,-44 70,-6 82,-6 82,18 -100,18', [.14, .34, .84], 18, 1, 28],
      rocket: ['Rocket', '0,-80 20,-45 20,30 36,55 -36,55 -20,30 -20,-45', [], 0, 1, 8]
  };
  const win = { car: [[-18,-27,18,22],[4,-27,18,22]], pickup: [[29,-35,14,25],[13,-35,14,25]], lorry: [[72,-53,17,28],[53,-53,17,28]], picker: [[35,-31,28,27]], plane: [[18,-11,17,15],[-6,-11,17,15]], rocket: [[-13,-42,26,28]], drill: [[-14,-33,30,24]], collector: [[10,-31,24,23]], press: [[29,-33,24,23]], bulldozer: [[-10,-35,30,24]], crane: [[-10,-35,30,24]], harvester: [[-10,-35,30,24]], dumper: [[24,-39,24,24]], boat: [[-32,-36,26,24], [6,-36,26,24]] };
  let fx = [];
  const rot = (x, y, a) => ({ x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) });
  const at = (o, x, y) => { const r = rot(x, y, o.body.angle); return { x: o.body.position.x + r.x, y: o.body.position.y + r.y }; };
  const rigs = new Map(); let gid = 1000;
  // Vehicles pass each other. A pair collides if either one has contact switched on, at any speed.
  const met = new Map(), canCollide = M.Detector.canCollide;
  M.Detector.canCollide = (a, b) => a.veh && b.veh && a.veh !== b.veh ? !!(met.get(a.veh) && met.get(a.veh).get(b.veh)) && a.mask !== 0 && b.mask !== 0 : canCollide(a, b);
  const meet = () => {   // decide once, as two vehicles reach each other; remember until they part
    const list = [...rigs.keys()], span = o => [o.body].concat(rigs.get(o).w).reduce((s, p) => ({ l: Math.min(s.l, p.bounds.min.x), r: Math.max(s.r, p.bounds.max.x), t: Math.min(s.t, p.bounds.min.y), b: Math.max(s.b, p.bounds.max.y) }), { l: 1e9, r: -1e9, t: 1e9, b: -1e9 });
    const set = (a, b, v) => { if (!met.has(a)) met.set(a, new Map()); met.get(a).set(b, v); };
    for (const o of met.keys()) if (!rigs.has(o)) met.delete(o);
    list.forEach((a, i) => list.slice(i + 1).forEach(b => {
      const p = span(a), q = span(b), u = a.body.velocity, v = b.body.velocity, speed = Math.hypot(u.x - v.x, u.y - v.y), m = speed + 2;
      if (p.r + m < q.l || q.r + m < p.l || p.b + m < q.t || q.b + m < p.t) { if (met.has(a)) met.get(a).delete(b); if (met.has(b)) met.get(b).delete(a); return; }
      if (met.has(a) && met.get(a).has(b)) {   // touching solid vehicles must not climb over each other (planes and rockets may still lift off)
        if (met.get(a).get(b)) [a, b].forEach(o => { if (o.ex.type !== 'plane' && o.ex.type !== 'rocket') [o.body].concat(rigs.get(o).w).forEach(w => { if (w.velocity.y < 0) M.Body.setVelocity(w, { x: w.velocity.x, y: 0 }); }); });
        return;
      }
      const hit = !!(a.ex.contact || b.ex.contact); set(a, b, hit); set(b, a, hit);
    }));
  };
  const V = LS.vehicles = {
    types: T, claw: {},
    add(type, opt) {
      opt = opt || {}; const k = opt.s || 1;
      const c = LS.camera.toWorld(LS.camera.W / 2, LS.camera.H * .3), o = { kind: 'poly', verts: P(opt.d || T[type][1]).map(v => ({ x: v.x * k, y: v.y * k * (opt.h || 1) })) };
      o.body = LS.shapes.make(o, c.x, Math.min(c.y, LS.terrain.y(c.x) - 150));
      // never appear inside a building: start to the right of any building in the way
      const b = o.body.bounds, half = (b.max.x - b.min.x) / 2 + 20; let x = c.x;
      for (const e of LS.buildings.list.filter(q => q.cars !== 'pass').map(q => LS.buildings.bounds(q)).sort((p, q) => p.l - q.l)) if (x + half > e.l && x - half < e.r) x = e.r + half;
      if (x !== c.x) { M.Body.setPosition(o.body, { x, y: o.body.position.y }); if (!LS.recorder.active) LS.camera.x += x - c.x; }
      M.Composite.add(LS.world.engine.world, o.body);
      const m = LS.model.create(o.body, 'poly', opt.color || LS.shapes.palette[LS.objects.length % 8], { ex: { parts: opt.parts, dmg: 0, s: k, h: opt.h || 1, w: opt.w || 1, n: opt.n, d: opt.d, cap: opt.cap, fuel: opt.fuel || 'petrol', dir: 1, reach: 110 }, verts: o.verts, veh: type });
      Object.assign(m.props, { mass: T[type][5], hardness: 14 * T[type][5] }); LS.model.applyProps(m); LS.select(m);
    },
    has(o, role) { return !!(o.ex.parts && o.ex.parts.some(p => p.role === role)); },
    armed(o) { return o.veh === 'picker' || this.has(o, 'arm'); },
    off(o) { const p = o.ex.parts && o.ex.parts.find(q => q.role === 'arm'); return p ? { x: p.x * (o.ex.dir || 1), y: p.y + 10 } : { x: 0, y: 0 }; },
    cap(o) { return o.veh === 'custom' ? Math.max(1, this.seats(o)) : this.seats(o); },
    seats(o) { return o.ex.cap === undefined ? T[o.veh][4] : o.ex.cap; },
    flip(o) {
      o.verts = o.verts.map(v => ({ x: -v.x, y: v.y })).reverse(); o.ex.dir = -(o.ex.dir || 1); if (o.arm) o.arm.x *= -1;
      LS.shapes.rebuild(o, false);
    },
    block(o, r, dir) {   // each building says: cars pass by, drive over, or stop
      if (o.body.isStatic) return;
      const all = [o.body].concat(r.w), edge = (k, a, f) => f(...all.map(p => p.bounds[k][a]));
      const l = edge('min', 'x', Math.min), rt = edge('max', 'x', Math.max), top = edge('min', 'y', Math.min), bot = edge('max', 'y', Math.max);
      const shift = (dx, dy) => all.forEach(p => M.Body.setPosition(p, { x: p.position.x + dx, y: p.position.y + dy }));
      const cx = (l + rt) / 2, half = (rt - l) / 2;
      for (const q of LS.buildings.list) {   // drive over: a ramp up to the roof on both sides
        if (q.cars !== 'over') continue;
        const e = LS.buildings.bounds(q), H = -Math.min(e.t, ...q.parts.filter(p => !p.in).map(p => p.y - p.h / 2));
        const out = Math.max(0, e.l - cx - half, cx - half - e.r), surface = -H * Math.max(0, 1 - out / H);
        if (out >= H || bot <= surface) continue;
        shift(0, surface - bot);
        all.forEach(p => M.Body.setVelocity(p, { x: dir ? dir * 6 : p.velocity.x * .97, y: Math.min(0, p.velocity.y) }));
        M.Body.setAngularVelocity(o.body, o.body.angularVelocity * .5);
        return;
      }
      const walls = [];   // buildings closer together than the vehicle count as one
      for (const e of LS.buildings.list.filter(q => q.cars === 'solid').map(q => LS.buildings.bounds(q)).sort((p, q) => p.l - q.l)) { const last = walls[walls.length - 1]; if (last && e.l - last.r < rt - l) { last.r = Math.max(last.r, e.r); last.t = Math.min(last.t, e.t); } else walls.push(e); }
      for (const e of walls) {
        if (rt <= e.l || l >= e.r || bot <= e.t || top >= 0) continue;
        const vy = o.body.velocity.y;
        if (vy > 0 && bot - vy <= e.t + 4) { shift(0, e.t - bot); all.forEach(p => M.Body.setVelocity(p, { x: p.velocity.x, y: 0 })); }   // coming down from above: land on it
        else { const left = l + rt < e.l + e.r; shift(left ? e.l - rt : e.r - l, 0); all.forEach(p => M.Body.setVelocity(p, { x: left ? Math.min(0, p.velocity.x) : Math.max(0, p.velocity.x), y: p.velocity.y })); }
        break;
      }
    },
    drop(o, r) { if (!r) return; r.w.forEach((w, i) => { M.Composite.remove(LS.world.engine.world, [w, r.c[i]]); }); rigs.delete(o); },
    sync(o) {
      let r = rigs.get(o);
      if (LS.editor.obj === o) return this.drop(o, r);
      if (!r || r.body !== o.body) {
        this.drop(o, r); let [, , fr, rad] = T[o.veh]; if (o.ex.n) fr = Array.from({ length: o.ex.n }, (_, i) => .12 + .76 * i / (o.ex.n - 1)); const xs = o.verts.map(v => v.x), lo = Math.min(...xs), hi = Math.max(...xs), y = Math.max(...o.verts.map(v => v.y));
        r = { body: o.body, w: [], c: [], g: -(gid++) };
        const spots = o.ex.parts && o.ex.parts.some(q => q.role === 'wheel') ? o.ex.parts.filter(q => q.role === 'wheel').map(q => [q.x * (o.ex.dir || 1), q.y, q.w / 2]) : this.has(o, 'leg') ? o.ex.parts.filter(q => q.role === 'leg').map(q => [q.x * (o.ex.dir || 1), q.y + q.h / 2 - 8, 8]) : fr.map(f => [lo + (o.ex.dir === -1 ? 1 - f : f) * (hi - lo), y, rad * (o.ex.s || 1) * (o.ex.w || 1)]);
        for (const [x, wy, wr] of spots) { const p = at(o, x, wy), w = M.Bodies.circle(p.x, p.y, wr, { plugin: { wheel: true }, friction: 1, frictionStatic: 5 }); M.Body.setMass(w, 1.5); M.Body.setVelocity(w, o.body.velocity);
          const c = M.Constraint.create({ bodyA: o.body, pointA: rot(x, wy, o.body.angle), bodyB: w, length: 0, stiffness: 1 }); r.w.push(w); r.c.push(c); M.Composite.add(LS.world.engine.world, [w, c]); }
        rigs.set(o, r);
      }
      const g = o.group || r.g; o.body.parts.concat(r.w).forEach(p => { p.collisionFilter.group = g; p.collisionFilter.veh = o; });
      return r;
    },
    active() { const n = LS.npc.selected; if (n) return n.ride || null; const o = LS.selected; return o && o.veh && o.riders && o.riders.length ? o : null; },
    near(n) { const b = n.body.position; return LS.objects.find(o => o.veh && (o.riders || []).length < this.cap(o) && b.x > o.body.bounds.min.x - 40 && b.x < o.body.bounds.max.x + 40 && b.y > o.body.bounds.min.y - 60 && b.y < o.body.bounds.max.y + 60); },
    enter(n, o) { n.ride = o; n.holding = null; (o.riders = o.riders || []).push(n); M.Composite.remove(LS.world.engine.world, n.body); },
    exit(n) {
      const o = n.ride; if (!o) return; n.ride = null; o.riders = o.riders.filter(x => x !== n);
      const half = (n.body.bounds.max.y - n.body.bounds.min.y) / 2;
      M.Body.setPosition(n.body, { x: o.body.bounds.min.x - 20, y: Math.min(o.body.position.y, LS.terrain.y(o.body.bounds.min.x - 20) - half - 2) }); M.Body.setVelocity(n.body, { x: 0, y: 0 }); M.Composite.add(LS.world.engine.world, n.body);
    },
    step() {
      for (const [o, r] of rigs) if (!LS.objects.includes(o)) { (o.riders || []).slice().forEach(n => this.exit(n)); this.drop(o, r); }
      const act = this.active(), pad = LS.pad, B = M.Body;
      for (const o of LS.objects) {
        if (!o.veh) continue;
        o.riders = (o.riders || []).filter(n => LS.npc.list.includes(n));
        const on = o === act && !o.body.isStatic, dir = on ? pad.r - pad.l : 0, face = o.ex.dir || 1;
        
        const r = this.sync(o), b = o.body, fwd = o.ex.dir || 1;
        const sp2 = b.speed; o.jolt = (o.jolt || 0) * .9 + Math.abs(sp2 - (o.last || 0)) * 2 + sp2 * .02; o.last = sp2;
        if (o.ex.fuel !== 'electric' && o.riders.length && o.veh !== 'bicycle' && o.veh !== 'rocket' && o.veh !== 'plane' && o.veh !== 'boat' && !(o.ex.parts && o.ex.parts.some(q => q.role === 'leg')) && Math.random() < (dir ? .4 : .08)) {
          const xs = o.verts.map(v => v.x); fx.push({ x: at(o, fwd > 0 ? Math.min(...xs) : Math.max(...xs), 14).x, y: at(o, fwd > 0 ? Math.min(...xs) : Math.max(...xs), 14).y, vx: -fwd * 1.5, vy: -.3, a: .8 }); }
        o.riders.forEach(n => B.setPosition(n.body, b.position));
        if (!r) continue;
        this.block(o, r, dir);
        const m = b.mass + r.w.length * 1.5, push = (x, y) => B.applyForce(b, b.position, { x, y });
        o.fire = false; if (o.veh === 'rocket') o.power = LS.utils.clamp((o.power || 0) + (on && pad.u ? .016 : -.06), 0, 1);
        if (o.veh === 'rocket') {
          if (on) B.setAngularVelocity(b, dir ? dir * .02 : b.angularVelocity * .9);
          if (o.power > 0) { const k = m * .0017 * o.power, f = rot(0, -k, b.angle); push(f.x, f.y); o.fire = true; this.exhaust(at(o, 0, (Math.max(...o.verts.map(v => v.y)))), rot(0, 1, b.angle), o.power, 4); }
        } else if (o.veh === 'plane') {
          if (on) o.throttle = LS.utils.clamp((o.throttle || 0) + (dir * fwd + (this.claw.t || 0)) * .012, 0, 1);
          if (!o.riders.length) o.throttle = 0;
          const up = -b.bounds.max.y > 80; r.w.forEach(w => w.collisionFilter.mask = up ? 0 : 0xFFFFFFFF); o.gearUp = up;
          const nose = rot(fwd, 0, b.angle), sp = b.velocity.x * nose.x + b.velocity.y * nose.y, th = o.throttle || 0;
          if (th > 0) { push(nose.x * th * m * .0007, nose.y * th * m * .0007); this.exhaust(at(o, (fwd > 0 ? Math.min : Math.max)(...o.verts.map(v => v.x)), 6), rot(-fwd, 0, b.angle), th, 1); r.w.forEach(w => B.setAngularVelocity(w, Math.max(w.angularVelocity, Math.min(1.5, sp / 9)))); }
          else r.w.forEach(w => B.setAngularVelocity(w, w.angularVelocity * .9));
          if (on) B.setAngularVelocity(b, pad.u && sp > 3 ? -.022 * fwd : pad.d ? .022 * fwd : b.angularVelocity * .8);
          if (sp > 3) { const L = m * LS.world.engine.gravity.y * .001 * Math.min(1.1, (sp / 9) ** 2); push(nose.y * L * fwd, -Math.abs(nose.x) * L); }
        } else r.w.forEach(w => { if (dir) B.setAngularVelocity(w, w.angularVelocity + (dir * (o.veh === 'lorry' ? .3 : .45) - w.angularVelocity) * .1); else if (o.riders.length) B.setAngularVelocity(w, w.angularVelocity * .85); });
        if (this.armed(o)) this.arm(o, o === this.picker());
      }
      for (const o of LS.objects.slice()) { const d = o.veh && o.ex.dmg; if (!d || d < 40) continue;
        const p = at(o, 0, -20); if (Math.random() < .3) fx.push({ x: p.x, y: p.y, vx: Math.random() - .5, vy: -2, a: .8 });
        if (d >= 70) { fx.push({ x: p.x + Math.random() * 40 - 20, y: p.y, vx: 0, vy: -2.5, a: 1 }); o.ex.dmg += .05; }
        if (o.ex.dmg >= 100) this.explode(o); }
      meet(); this.smoke();
      const n = LS.npc.selected, sel = LS.selected, rec = LS.recorder.active, cam = LS.camera;
      if (pad.l || pad.r || pad.u || pad.d) cam.free = false;
      const held = cam.free || LS.input.mode === 'grab' || LS.input.mode === 'edit' || LS.input.mode === 'pan';
      const f = held ? null : n ? (n.ride || n).body : sel && LS.objects.includes(sel) ? sel.body : null;
      if (f && f.speed > 1) { const dx = f.position.x - cam.x, dy = f.position.y - cam.y, view = rec ? LS.recorder.rect() : null, mx = (view ? view.w * .2 : cam.W * .25) / cam.zoom, my = (view ? view.h * .2 : cam.H * .25) / cam.zoom;
        cam.x += dx - LS.utils.clamp(dx, -mx, mx); cam.y += dy - LS.utils.clamp(dy, -my, my); }
    },
    explode(o) {
      const c = { x: o.body.position.x, y: o.body.position.y }; (o.riders || []).slice().forEach(n => { this.exit(n); n.health -= 60; });
      for (const b of LS.objects.map(q => q.body).concat(LS.npc.bodies())) { const dx = b.position.x - c.x, dy = b.position.y - c.y, d = Math.hypot(dx, dy) || 1; if (b !== o.body && d < 260 && !b.isStatic) M.Body.setVelocity(b, { x: dx / d * 14 * (1 - d / 260), y: -9 * (1 - d / 260) }); }
      for (let i = 0; i < 90; i++) { const a = Math.random() * 7, v = Math.random() * 9; fx.push({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: 1 }); }
      this.drop(o, rigs.get(o)); LS.model.remove(o);
    },
    arm(o, on) {
      const a = o.arm = o.arm || { x: 130, y: -40 }, k = this.claw;
      if (on) { a.x = LS.utils.clamp(a.x + ((k.r || 0) - (k.l || 0)) * 3, -220, 220); a.y = LS.utils.clamp(a.y + ((k.d || 0) - (k.u || 0)) * 3, -180, 90); }
      const L = o.ex.reach || 110, sy = -10, d = Math.hypot(a.x, a.y - sy) || 1, c = LS.utils.clamp(d, L * .25, L * 1.98);
      a.x *= c / d; a.y = sy + (a.y - sy) * c / d;
      const q = o.held, f = this.off(o), p = at(o, f.x + a.x, f.y + a.y);
      if (q && LS.objects.includes(q)) { const v = d => LS.utils.clamp(d * .2, -8, 8); M.Body.setVelocity(q.body, { x: v(p.x - q.body.position.x), y: v(p.y - q.body.position.y) }); } else o.held = null;
    },
    grab(o) {
      if (o.held) return o.held = null;
      const f = this.off(o), p = at(o, f.x + o.arm.x, f.y + o.arm.y), hit = LS.objects.find(q => q !== o && !q.hidden && !q.body.isStatic && q.body.mass <= 40 && M.Query.region([q.body], { min: { x: p.x - 18, y: p.y - 18 }, max: { x: p.x + 18, y: p.y + 18 } }).length);
      if (hit) o.held = hit; else alert('Move the claw onto a loose shape first.');
    },
    picker() { const n = LS.npc.selected, o = n ? n.ride : LS.selected; return o && o.veh && this.armed(o) ? o : null; },
    exhaust(p, d, power, count) {
      for (let i = 0; i < count && fx.length < 500; i++) { const v = 5 + Math.random() * 5 * power, j = (Math.random() - .5) * 1.6; fx.push({ x: p.x, y: p.y, vx: d.x * v + d.y * j, vy: d.y * v - d.x * j, a: 1 }); }
    },
    smoke() {
      for (const p of fx) { p.x += p.vx; p.y += p.vy; p.vx *= .95; p.vy *= .95; p.a -= .018; const floor = LS.terrain.y(p.x) - 4; if (p.y > floor && p.vy > 0) { p.y = floor; p.vx += (Math.random() - .5) * p.vy * 2.5; p.vy *= -.1; } }
      fx = fx.filter(p => p.a > 0);
    },
    flames(ctx) {
      for (const p of fx) { const hot = p.a > .82; ctx.globalAlpha = hot ? .9 : p.a * .28; ctx.fillStyle = p.a > .93 ? '#fff6c2' : hot ? '#ff9a1f' : '#8b93a3'; ctx.beginPath(); ctx.arc(p.x, p.y, 3 + (1 - p.a) * 22, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    },
    person(ctx, n, x, y, legs, jolt) {   // the same person who got in, seated, shaken by the ride
      const k = n.look, c = k.col, t = performance.now() / 45 + n.body.id, a = Math.min(4, jolt || 0);
      y += Math.sin(t) * a; x += Math.sin(t * .6) * a * .4;
      if (k.kind === 'creature') { ctx.fillStyle = c.body; ctx.beginPath(); ctx.arc(x, y + 4, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 4, y + 2, 2.5, 0, 7); ctx.fill(); return; }
      const line = (col, q) => { ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); q.forEach((p, i) => i ? ctx.lineTo(x + p[0], y + p[1]) : ctx.moveTo(x + p[0], y + p[1])); ctx.stroke(); };
      ctx.lineCap = 'round'; line(c.body, [[0, 6], [-2, 22]]); line(c.arms, [[0, 10], [7, 17 + Math.sin(t) * a * .5], [14, 13]]);
      if (legs !== undefined) [0, Math.PI].forEach(p => line(c.legs, [[-2, 22], [10, 26], [8 + Math.cos(legs + p) * 6, 40 + Math.sin(legs + p) * 6]]));
      ctx.fillStyle = c.head; ctx.beginPath(); ctx.arc(x + 1 + Math.sin(t * .8) * a * .3, y, 6.5 * Math.min(1.3, k.head), 0, 7); ctx.fill();
      if (k.sex === 'female') line(c.head, [[-4, -4], [-8, 8]]);
    },
    body(ctx, o, r) {   // drawn in the vehicle's own frame, so it follows edits and tilting
      const D = P(o.ex.d || T[o.veh][1]), span = (a, k) => [Math.min(...a.map(v => v[k])), Math.max(...a.map(v => v[k]))];
      const [a, b] = [span(D, 'x'), span(D, 'y')], [c, d] = [span(o.verts, 'x'), span(o.verts, 'y')];
      if (o.ex.dir === -1) c.splice(0, 2, -c[1], -c[0]);
      const X = x => c[0] + (x - a[0]) / (a[1] - a[0]) * (c[1] - c[0]), Y = y => d[0] + (y - b[0]) / (b[1] - b[0]) * (d[1] - d[0]);
      const poly = s => { ctx.beginPath(); P(s).forEach((p, i) => i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))); ctx.closePath(); ctx.fillStyle = o.color; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#0a1b3d'; ctx.stroke(); };
      ctx.save(); ctx.translate(o.body.position.x, o.body.position.y); ctx.rotate(o.body.angle);
      if (o.ex.parts) { if (o.ex.dir === -1) ctx.scale(-1, 1); const panes = o.ex.parts.filter(p => p.role === 'window').sort((a, b) => a.x - b.x), seats = o.ex.parts.filter(p => p.role === 'seat'); o.ex.parts.filter(p => p.role !== 'wheel').forEach((p, i) => { LS.parts.draw(ctx, p, p.role === 'leg' ? o.body.position.x / 14 + i * Math.PI : 0); if (p.role === 'window' && o.ex.broken) { ctx.beginPath(); ctx.moveTo(p.x - p.w / 2, p.y - p.h / 2); ctx.lineTo(p.x, p.y + p.h / 4); ctx.lineTo(p.x + p.w / 2, p.y - p.h / 4); ctx.stroke(); } }); (o.riders || []).slice(0, seats.length || 1).forEach((n, i) => { const g = panes[i] || seats[i] || panes[0]; if (!g) return; const k = Math.min(1, g.h / 26, g.w / 24); ctx.save(); ctx.beginPath(); LS.parts.path(ctx, g); ctx.clip(); ctx.translate(g.x - 2, g.y - g.h / 2 + 9 * k); ctx.scale(k, k); this.person(ctx, n, 0, 0, undefined, o.jolt); ctx.restore(); }); ctx.restore(); return; }
      const k = (c[1] - c[0]) / (a[1] - a[0]); if (o.ex.dir === -1) ctx.scale(-1, 1);   // mirrored outline has a mirrored range
      const riders = o.riders || [];
      if (o.veh === 'bicycle') { const x = X(0), y = Y(-6); ctx.strokeStyle = o.color; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(-40), Y(4)); ctx.lineTo(x - 8, y - 12); ctx.lineTo(x, Y(4)); ctx.lineTo(X(40), Y(4)); ctx.lineTo(x + 22, y - 22); ctx.lineTo(x + 30, y - 22); ctx.stroke();
        if (riders[0]) this.person(ctx, riders[0], x - 6, y - 36, r ? r.w[0].angle : 0, o.jolt); }
      if (o.veh === 'plane') { poly('-84,-6 -96,6 -62,6 -60,-4'); }
      if (o.veh === 'boat') poly('-44,-6 -44,-42 40,-42 54,-6');
      const glass = { car: ['26,-29 31,-29 43,-4 33,-4', '-24,-28 -20,-28 -20,-4 -36,-4'], pickup: ['45,-36 57,-10 49,-10 45,-36', '7,-36 11,-36 11,-10 7,-10'], lorry: ['90,-55 95,-55 100,-16 92,-16', '46,-55 51,-55 51,-16 46,-16'] }[o.veh] || [];
      glass.forEach(g => { const q = P(g); ctx.beginPath(); q.forEach((p, i) => i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))); ctx.closePath(); ctx.fillStyle = '#bfe0ff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#0a1b3d'; ctx.stroke(); if (o.ex.broken) { ctx.beginPath(); ctx.moveTo(X(q[0].x), Y(q[0].y)); ctx.lineTo(X(q[2].x), Y(q[2].y)); ctx.stroke(); } });
      let W = win[o.veh] || (o.veh === 'custom' && /-3[48]|-36/.test(o.ex.d || T.custom[1]) ? [[28, -30, 24, 22]] : []);
      riders.slice(W.length).forEach((n, i) => { if (o.veh !== 'bicycle') this.person(ctx, n, X(a[0] + 20 + i * 24), Y(0) - 22, undefined, o.jolt); });   // extra seats ride in the open
      W.forEach(([wx, wy, w0, h0], i) => {
        const w = w0 * k, h = h0 * k;
        const x = X(wx), y = Y(wy);
        ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, o.veh === 'rocket' ? 13 : 5); ctx.fillStyle = '#d6ecff'; ctx.fill(); ctx.clip();
        if (riders[i]) this.person(ctx, riders[i], x + w / 2 - 2, y + 9, undefined, o.jolt);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x + 3, y, 4, h);
        if (o.ex.broken) { ctx.strokeStyle = '#0a1b3d'; ctx.lineWidth = 1; ctx.beginPath(); [[0, 0], [1, .2], [.8, 1], [0, .8], [.5, 0]].forEach(([u, v]) => { ctx.moveTo(x + w * .5, y + h * .45); ctx.lineTo(x + w * u, y + h * v); }); ctx.stroke(); }
        ctx.restore();
        ctx.lineWidth = 2; ctx.strokeStyle = '#0a1b3d'; ctx.beginPath(); ctx.roundRect(x, y, w, h, o.veh === 'rocket' ? 13 : 5); ctx.stroke();
        if (o.veh !== 'rocket' && o.veh !== 'plane' && o.veh !== 'boat') { ctx.lineWidth = 1; ctx.strokeRect(x - 2, y + h + 1, w + 4, Math.max(8, Y(16) - y - h)); ctx.fillStyle = '#0a1b3d'; ctx.fillRect(x + 1, y + h + 5, 7, 2); }
      });
      const shape = (pts, col) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#0a1b3d'; ctx.stroke(); };
      if (o.veh === 'drill') { const now = performance.now(), on = now - (o.run || -1e9) < 120, j = on ? Math.sin(now / 18) * 1.5 : 0, spin = on ? now / 600 % .25 : 0;
        shape([[52 + j, 2], [70 + j, -8], [92 + j, 40]], '#8b93a3'); [.05, .3, .55, .75].forEach(k => { const u = k + spin; shape([[52 + 40 * u + j, 2 + 38 * u], [70 + 22 * u + j, -8 + 48 * u]], '#8b93a3'); }); }
      const ram = (performance.now() - (o.pressing || -1e9)) / 1500, push = ram < 1 ? Math.sin(Math.PI * ram) * 12 : 0;
      if (o.veh === 'press') { shape([[-68, -46], [-22, -46], [-22, -38], [-68, -38]], '#8b93a3'); shape([[-49, -38], [-41, -38], [-41, -24 + push], [-49, -24 + push]], '#c9d1e0'); shape([[-64, -24 + push], [-26, -24 + push], [-26, -16 + push], [-64, -16 + push]], '#8b93a3'); }
      if (o.veh === 'collector') { const K = [[0, 88, 18], [.35, 92, 40], [.5, 74, 36], [.75, 10, -52], [1, 88, 18]], u = o.cyc || 0, i = Math.max(1, K.findIndex(k => k[0] >= u)), [a, ax, ay] = K[i - 1], [z, zx, zy] = K[i], f = (u - a) / (z - a), x = ax + (zx - ax) * f, y = ay + (zy - ay) * f;
        const arm = [[52, -10], [(52 + x) / 2 + 8, Math.min(-10, y) - 24], [x, y - 8]]; [[8, '#0a1b3d'], [5, '#f5b700']].forEach(([w, col]) => { ctx.beginPath(); arm.forEach(([px, py], n) => n ? ctx.lineTo(X(px), Y(py)) : ctx.moveTo(X(px), Y(py))); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); });
        if (o.load) shape([[x - 9, y - 10], [x, y - 18], [x + 9, y - 10]], '#8a5a2b'); shape([[x - 12, y - 10], [x + 12, y - 10], [x + 6, y + 6], [x - 8, y + 6]], '#f5b700'); }
      if (o.veh === 'plane') { poly('8,1 -34,36 -16,36 34,2'); ctx.fillStyle = '#0a1b3d'; ctx.beginPath(); ctx.ellipse(X(-6), Y(13) + 4, 14, 6, 0, 0, 7); ctx.fill(); }
      const stroke = (pts, col, w) => { ctx.beginPath(); pts.forEach(([px, py], n) => n ? ctx.lineTo(X(px), Y(py)) : ctx.moveTo(X(px), Y(py))); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); };
      if (o.veh === 'bulldozer') { stroke([[55, 8], [86, 16]], '#0a1b3d', 7); shape([[84, -16], [96, -12], [96, 34], [84, 30]], '#f5b700'); }
      if (o.veh === 'crane') { stroke([[-50, -10], [10, -100], [110, -110]], '#0a1b3d', 9); stroke([[-50, -10], [10, -100], [110, -110]], '#f5b700', 5); if (!o.hook) stroke([[110, -110], [110, -60]], '#0a1b3d', 2); }
      if (o.veh === 'harvester') { stroke([[55, 0], [90, 0]], '#0a1b3d', 7); const u = performance.now() / (o.run && performance.now() - o.run < 200 ? 100 : 1e9); for (let k = 0; k < 4; k++) { const a = u + k * Math.PI / 2; stroke([[90, 0], [90 + 22 * Math.cos(a), 22 * Math.sin(a)]], '#1fa971', 5); } }
      if (o.veh === 'dumper') { const f = Math.min(1, (o.ex.stock || 0) / 900); if (f) shape([[-84, -5], [-40, -5 - 34 * f], [10, -5]], '#c98a48'); }
      if (o.veh !== 'bicycle' && o.veh !== 'rocket' && o.veh !== 'boat') [[c[1] - 5, '#ffe27a'], [c[0] + 1, '#e8453c']].forEach(([x, col]) => { ctx.fillStyle = col; ctx.fillRect(x, Y(8), 4, 7); });   // head and tail lights
      ctx.restore();
    },
    draw(ctx, inside, wanted) {
      if (!wanted) this.flames(ctx);
      for (const o of LS.objects) {
        if (!o.veh || o.hidden || inside.includes(o) !== wanted) continue;
        const r = rigs.get(o);
        if (LS.editor.obj !== o) this.body(ctx, o, r);
        ctx.lineWidth = 4; ctx.strokeStyle = '#000';
        for (const w of r && !o.gearUp && !(this.has(o, 'leg') && !this.has(o, 'wheel')) ? r.w : []) { const { x, y } = w.position, R = w.circleRadius; ctx.fillStyle = '#c9d1e0'; ctx.beginPath(); ctx.arc(x, y, R - 2, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(w.angle) * (R - 2), y + Math.sin(w.angle) * (R - 2)); ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 4; }
        if (o.arm) { const L = o.ex.reach || 110, x = o.arm.x, y = o.arm.y + 10, d = Math.hypot(x, y), q = Math.atan2(y, x) - (x < 0 ? -1 : 1) * Math.acos(Math.min(1, d / (2 * L)));
          const f = this.off(o), J = [at(o, f.x, f.y - 10), at(o, f.x + L * Math.cos(q), f.y - 10 + L * Math.sin(q)), at(o, f.x + o.arm.x, f.y + o.arm.y)];
          [[13, '#0a1b3d'], [9, '#f5b700']].forEach(([w, c]) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); J.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); });
          J.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, 7); ctx.fillStyle = '#c9d1e0'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#0a1b3d'; ctx.stroke(); });
          ctx.beginPath(); ctx.arc(J[2].x, J[2].y + 9, 10, .2, 2.94, true); ctx.stroke(); ctx.lineWidth = 4; }
      }
    }
  };
  const box = document.createElement('div'); box.id = 'vbox'; box.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);display:flex;gap:6px;z-index:20;white-space:nowrap';
  box.innerHTML = '<button class="btn" data-a="ride"></button><button class="btn" data-a="turn">Turn ⇄</button><button class="btn" data-a="less">Seat −</button><button class="btn" data-a="more">Seat +</button><button class="btn" data-a="edit">Edit vehicle</button><button class="btn" data-a="contact"></button>' + [['l', '◀'], ['u', '▲'], ['d', '▼'], ['r', '▶']].map(([k, s]) => `<button class="btn" data-k="${k}" style="touch-action:none" aria-label="Claw ${k}">${s}</button>`).join('') + '<button class="btn" data-a="claw">Claw grab</button><button class="btn" data-t="-1" style="touch-action:none">Throttle −</button><button class="btn" data-t="1" style="touch-action:none">Throttle +</button><span class="btn" data-a="hud"></span>';
  document.body.appendChild(box);
  box.querySelectorAll('[data-k]').forEach(b => { b.onpointerdown = () => V.claw[b.dataset.k] = 1; b.onpointerup = b.onpointerleave = b.onpointercancel = () => V.claw[b.dataset.k] = 0; });
  box.querySelectorAll('[data-t]').forEach(b => { b.onpointerdown = () => V.claw.t = +b.dataset.t; b.onpointerup = b.onpointerleave = b.onpointercancel = () => V.claw.t = 0; });
  const hud = box.querySelector('[data-a=hud]'), show = (e, on) => e.style.display = on ? '' : 'none';
  const ride = box.querySelector('[data-a=ride]'), grab = box.querySelector('[data-a=claw]');
  ride.onclick = () => { const n = LS.npc.selected, o = LS.selected; if (n) { if (n.ride) V.exit(n); else { const v = V.near(n); if (v) V.enter(n, v); } } else if (o && o.riders && o.riders.length) V.exit(o.riders[o.riders.length - 1]); };
  grab.onclick = () => { const o = V.picker(); if (o && o.arm) V.grab(o); };
  const cur = () => V.active() || (LS.selected && LS.selected.veh ? LS.selected : null);
  box.querySelector('[data-a=turn]').onclick = () => { const o = cur(); if (o) V.flip(o); };
  [['less', -1], ['more', 1]].forEach(([a, d]) => box.querySelector(`[data-a=${a}]`).onclick = () => { const o = cur(); if (o) o.ex.cap = LS.utils.clamp(V.cap(o) + d, 0, 6); });
  const contact = box.querySelector('[data-a=contact]'); contact.onclick = () => { const o = cur(); if (o) { o.ex.contact = !o.ex.contact; contact.textContent = o.ex.contact ? 'Contact: on' : 'Contact: off'; } };
  const ed = box.querySelector('[data-a=edit]'); ed.onclick = () => { const o = cur(); if (o && o.ex.parts) LS.builder('vehicle', o); };
  setInterval(() => {
    show(ed, cur() && cur().ex.parts);
    const v = cur(); show(contact, v); if (v) contact.textContent = v.ex.contact ? 'Contact: on' : 'Contact: off'; box.querySelectorAll('[data-a=turn],[data-a=less],[data-a=more]').forEach(b => show(b, v)); if (v) box.querySelector('[data-a=more]').textContent = `Seat + (${V.cap(v)})`;
    const n = LS.npc.selected, o = V.active(), label = n ? (n.ride ? 'Get out' : V.near(n) ? 'Get in' : '') : o ? 'Get out' : '';
    ride.textContent = label; show(ride, label);
    const k = V.picker(), plane = o && o.veh === 'plane';
    box.querySelectorAll('[data-k],[data-a=claw]').forEach(b => show(b, k));
    box.querySelectorAll('[data-t],[data-a=hud]').forEach(b => show(b, plane));
    if (plane) hud.textContent = `Power ${Math.round((o.throttle || 0) * 100)}% · Speed ${Math.round(o.body.speed * 6)} · Height ${Math.max(0, Math.round(-o.body.bounds.max.y / 10))}`;
    box.style.flexWrap = 'wrap'; box.style.width = 'max-content'; box.style.maxWidth = '75vw';
    grab.textContent = k && k.held ? 'Drop' : 'Claw grab';
    if (!n) document.getElementById('pad').classList.toggle('hidden', !o);
  }, 160);
})();
