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
    rocket: ['Rocket', '0,-80 20,-45 20,30 36,55 -36,55 -20,30 -20,-45', [], 0, 1, 8]
  };
  const win = { car: [[-20,-28,20,24],[5,-28,24,24]], pickup: [[31,-35,20,25],[9,-35,20,25]], lorry: [[76,-53,20,28],[50,-53,22,28]], picker: [[35,-31,28,27]], plane: [[18,-11,17,15],[-6,-11,17,15]], rocket: [[-13,-42,26,28]] };
  let fx = [];
  const rot = (x, y, a) => ({ x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) });
  const at = (o, x, y) => { const r = rot(x, y, o.body.angle); return { x: o.body.position.x + r.x, y: o.body.position.y + r.y }; };
  const rigs = new Map(); let gid = 1000;
  const V = LS.vehicles = {
    types: T, claw: {},
    add(type) {
      const c = LS.camera.toWorld(LS.camera.W / 2, LS.camera.H * .3), o = { kind: 'poly', verts: P(T[type][1]) };
      o.body = LS.shapes.make(o, c.x, Math.min(c.y, -150)); M.Composite.add(LS.world.engine.world, o.body);
      const m = LS.model.create(o.body, 'poly', LS.shapes.palette[LS.objects.length % 8], { verts: o.verts, veh: type });
      Object.assign(m.props, { mass: T[type][5], hardness: 25 * T[type][5] }); LS.model.applyProps(m); LS.select(m);
    },
    drop(o, r) { if (!r) return; r.w.forEach((w, i) => { M.Composite.remove(LS.world.engine.world, [w, r.c[i]]); }); rigs.delete(o); },
    sync(o) {
      let r = rigs.get(o);
      if (LS.editor.obj === o) return this.drop(o, r);
      if (!r || r.body !== o.body) {
        this.drop(o, r); const [, , fr, rad] = T[o.veh], xs = o.verts.map(v => v.x), lo = Math.min(...xs), hi = Math.max(...xs), y = Math.max(...o.verts.map(v => v.y));
        r = { body: o.body, w: [], c: [], g: -(gid++) };
        for (const f of fr) { const x = lo + f * (hi - lo), p = at(o, x, y), w = M.Bodies.circle(p.x, p.y, rad, { friction: 1, frictionStatic: 5 }); M.Body.setMass(w, 1.5); M.Body.setVelocity(w, o.body.velocity);
          const c = M.Constraint.create({ bodyA: o.body, pointA: rot(x, y, o.body.angle), bodyB: w, length: 0, stiffness: 1 }); r.w.push(w); r.c.push(c); M.Composite.add(LS.world.engine.world, [w, c]); }
        rigs.set(o, r);
      }
      const g = o.group || r.g; o.body.parts.concat(r.w).forEach(p => p.collisionFilter.group = g);
      return r;
    },
    active() { const n = LS.npc.selected; if (n) return n.ride || null; const o = LS.selected; return o && o.veh && o.riders && o.riders.length ? o : null; },
    near(n) { const b = n.body.position; return LS.objects.find(o => o.veh && (o.riders || []).length < T[o.veh][4] && b.x > o.body.bounds.min.x - 40 && b.x < o.body.bounds.max.x + 40 && b.y > o.body.bounds.min.y - 60 && b.y < o.body.bounds.max.y + 60); },
    enter(n, o) { n.ride = o; n.holding = null; (o.riders = o.riders || []).push(n); M.Composite.remove(LS.world.engine.world, n.body); },
    exit(n) {
      const o = n.ride; if (!o) return; n.ride = null; o.riders = o.riders.filter(x => x !== n);
      const half = (n.body.bounds.max.y - n.body.bounds.min.y) / 2;
      M.Body.setPosition(n.body, { x: o.body.bounds.min.x - 20, y: Math.min(o.body.position.y, -half - 2) }); M.Body.setVelocity(n.body, { x: 0, y: 0 }); M.Composite.add(LS.world.engine.world, n.body);
    },
    step() {
      for (const [o, r] of rigs) if (!LS.objects.includes(o)) { (o.riders || []).slice().forEach(n => this.exit(n)); this.drop(o, r); }
      const act = this.active(), pad = LS.pad, B = M.Body;
      for (const o of LS.objects) {
        if (!o.veh) continue;
        o.riders = (o.riders || []).filter(n => LS.npc.list.includes(n));
        const r = this.sync(o), b = o.body, on = o === act && !b.isStatic, dir = on ? pad.r - pad.l : 0;
        o.riders.forEach(n => B.setPosition(n.body, b.position));
        if (!r) continue;
        const m = b.mass + r.w.length * 1.5, push = (x, y) => B.applyForce(b, b.position, { x, y });
        o.fire = false; if (o.veh === 'rocket') o.power = LS.utils.clamp((o.power || 0) + (on && pad.u ? .016 : -.06), 0, 1);
        if (o.veh === 'rocket') {
          if (on) B.setAngularVelocity(b, dir ? dir * .02 : b.angularVelocity * .9);
          if (o.power > 0) { const k = m * .0017 * o.power, f = rot(0, -k, b.angle); push(f.x, f.y); o.fire = true; this.exhaust(at(o, 0, (Math.max(...o.verts.map(v => v.y)))), rot(0, 1, b.angle), o.power, 4); }
        } else if (o.veh === 'plane') {
          if (on) o.throttle = LS.utils.clamp((o.throttle || 0) + (dir + (this.claw.t || 0)) * .012, 0, 1);
          if (!o.riders.length) o.throttle = 0;
          const nose = rot(1, 0, b.angle), sp = b.velocity.x * nose.x + b.velocity.y * nose.y, th = o.throttle || 0;
          if (th > 0) { push(nose.x * th * m * .0007, nose.y * th * m * .0007); this.exhaust(at(o, Math.min(...o.verts.map(v => v.x)), 6), rot(-1, 0, b.angle), th, 1); r.w.forEach(w => B.setAngularVelocity(w, Math.max(w.angularVelocity, Math.min(1.5, sp / 9)))); }
          else r.w.forEach(w => B.setAngularVelocity(w, w.angularVelocity * .9));
          if (on) B.setAngularVelocity(b, pad.u && sp > 3 ? -.022 : pad.d ? .022 : b.angularVelocity * .8);
          if (sp > 3) { const L = m * LS.world.engine.gravity.y * .001 * Math.min(1.1, (sp / 9) ** 2); push(nose.y * L, -Math.abs(nose.x) * L); }
        } else r.w.forEach(w => { if (dir) B.setAngularVelocity(w, w.angularVelocity + (dir * (o.veh === 'lorry' ? .3 : .45) - w.angularVelocity) * .1); else if (o.riders.length) B.setAngularVelocity(w, w.angularVelocity * .85); });
        if (o.veh === 'picker') this.arm(o, o === this.picker());
      }
      this.smoke();
      const n = LS.npc.selected, f = act ? act.body : n && n.body, cam = LS.camera;
      if (f && f.speed > 1) { const dx = f.position.x - cam.x, dy = f.position.y - cam.y, mx = cam.W * .25 / cam.zoom, my = cam.H * .25 / cam.zoom;
        cam.x += dx - LS.utils.clamp(dx, -mx, mx); cam.y += dy - LS.utils.clamp(dy, -my, my); }
    },
    arm(o, on) {
      const a = o.arm = o.arm || { x: 130, y: -40 }, k = this.claw;
      if (on) { a.x = LS.utils.clamp(a.x + ((k.r || 0) - (k.l || 0)) * 3, -220, 220); a.y = LS.utils.clamp(a.y + ((k.d || 0) - (k.u || 0)) * 3, -180, 90); }
      const q = o.held, p = at(o, a.x, a.y);
      if (q && LS.objects.includes(q)) { const v = d => LS.utils.clamp(d * .2, -8, 8); M.Body.setVelocity(q.body, { x: v(p.x - q.body.position.x), y: v(p.y - q.body.position.y) }); } else o.held = null;
    },
    grab(o) {
      if (o.held) return o.held = null;
      const p = at(o, o.arm.x, o.arm.y), hit = LS.objects.find(q => q !== o && !q.hidden && !q.body.isStatic && q.body.mass <= 40 && M.Query.region([q.body], { min: { x: p.x - 18, y: p.y - 18 }, max: { x: p.x + 18, y: p.y + 18 } }).length);
      if (hit) o.held = hit; else alert('Move the claw onto a loose shape first.');
    },
    picker() { const n = LS.npc.selected, o = n ? n.ride : LS.selected; return o && o.veh === 'picker' ? o : null; },
    exhaust(p, d, power, count) {
      for (let i = 0; i < count && fx.length < 500; i++) { const v = 5 + Math.random() * 5 * power, j = (Math.random() - .5) * 1.6; fx.push({ x: p.x, y: p.y, vx: d.x * v + d.y * j, vy: d.y * v - d.x * j, a: 1 }); }
    },
    smoke() {
      for (const p of fx) { p.x += p.vx; p.y += p.vy; p.vx *= .95; p.vy *= .95; p.a -= .018; if (p.y > -4 && p.vy > 0) { p.y = -4; p.vx += (Math.random() - .5) * p.vy * 2.5; p.vy *= -.1; } }
      fx = fx.filter(p => p.a > 0);
    },
    flames(ctx) {
      for (const p of fx) { const hot = p.a > .82; ctx.globalAlpha = hot ? .9 : p.a * .28; ctx.fillStyle = p.a > .93 ? '#fff6c2' : hot ? '#ff9a1f' : '#8b93a3'; ctx.beginPath(); ctx.arc(p.x, p.y, 3 + (1 - p.a) * 22, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
    },
    person(ctx, n, x, y, legs) {   // seated: head, torso, arms (and pedalling legs on a bicycle)
      const c = n.look.col, line = (col, a) => { ctx.strokeStyle = col || c.body; ctx.lineWidth = 4; ctx.beginPath(); a.forEach((p, i) => i ? ctx.lineTo(x + p[0], y + p[1]) : ctx.moveTo(x + p[0], y + p[1])); ctx.stroke(); };
      ctx.lineCap = 'round'; line(c.body, [[0, 6], [-2, 22]]); line(c.arms, [[0, 10], [7, 17], [14, 13]]);
      if (legs !== undefined) [0, Math.PI].forEach(k => line(c.legs, [[-2, 22], [10, 26], [8 + Math.cos(legs + k) * 6, 40 + Math.sin(legs + k) * 6]]));
      ctx.fillStyle = c.head || c.body; ctx.beginPath(); ctx.arc(x + 1, y, 6.5, 0, 7); ctx.fill();
    },
    body(ctx, o, r) {   // drawn in the vehicle's own frame, so it follows edits and tilting
      const D = P(T[o.veh][1]), span = (a, k) => [Math.min(...a.map(v => v[k])), Math.max(...a.map(v => v[k]))];
      const [a, b] = [span(D, 'x'), span(D, 'y')], [c, d] = [span(o.verts, 'x'), span(o.verts, 'y')];
      const X = x => c[0] + (x - a[0]) / (a[1] - a[0]) * (c[1] - c[0]), Y = y => d[0] + (y - b[0]) / (b[1] - b[0]) * (d[1] - d[0]);
      const poly = s => { ctx.beginPath(); P(s).forEach((p, i) => i ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))); ctx.closePath(); ctx.fillStyle = o.color; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#0a1b3d'; ctx.stroke(); };
      ctx.save(); ctx.translate(o.body.position.x, o.body.position.y); ctx.rotate(o.body.angle);
      const riders = o.riders || [];
      if (o.veh === 'bicycle') { const x = X(0), y = Y(-6); ctx.strokeStyle = o.color; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X(-40), Y(4)); ctx.lineTo(x - 8, y - 12); ctx.lineTo(x, Y(4)); ctx.lineTo(X(40), Y(4)); ctx.lineTo(x + 22, y - 22); ctx.lineTo(x + 30, y - 22); ctx.stroke();
        if (riders[0]) this.person(ctx, riders[0], x - 6, y - 36, r ? r.w[0].angle : 0); }
      if (o.veh === 'plane') { poly('-84,-6 -96,6 -62,6 -60,-4'); }
      (win[o.veh] || []).forEach(([wx, wy, w, h], i) => {
        const x = X(wx), y = Y(wy);
        ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, o.veh === 'rocket' ? 13 : 5); ctx.fillStyle = '#d6ecff'; ctx.fill(); ctx.clip();
        if (riders[i]) this.person(ctx, riders[i], x + w / 2 - 2, y + 9);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x + 3, y, 4, h); ctx.restore();
        ctx.lineWidth = 2; ctx.strokeStyle = '#0a1b3d'; ctx.beginPath(); ctx.roundRect(x, y, w, h, o.veh === 'rocket' ? 13 : 5); ctx.stroke();
        if (o.veh !== 'rocket' && o.veh !== 'plane') { ctx.lineWidth = 1; ctx.strokeRect(x - 2, y + h + 1, w + 4, Math.max(8, Y(16) - y - h)); ctx.fillStyle = '#0a1b3d'; ctx.fillRect(x + 1, y + h + 5, 7, 2); }
      });
      if (o.veh === 'plane') { poly('8,1 -34,36 -16,36 34,2'); ctx.fillStyle = '#0a1b3d'; ctx.beginPath(); ctx.ellipse(X(-6), Y(13) + 4, 14, 6, 0, 0, 7); ctx.fill(); }
      ctx.restore();
    },
    draw(ctx) {
      this.flames(ctx);
      for (const o of LS.objects) {
        if (!o.veh || o.hidden) continue;
        const r = rigs.get(o);
        if (LS.editor.obj !== o) this.body(ctx, o, r);
        ctx.lineWidth = 4; ctx.strokeStyle = '#000';
        for (const w of r ? r.w : []) { const { x, y } = w.position, R = w.circleRadius; ctx.fillStyle = '#c9d1e0'; ctx.beginPath(); ctx.arc(x, y, R - 2, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(w.angle) * (R - 2), y + Math.sin(w.angle) * (R - 2)); ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 4; }
        if (o.arm) { const s = at(o, 0, -10), e = at(o, o.arm.x, o.arm.y); ctx.strokeStyle = '#f5b700'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo((s.x + e.x) / 2, Math.min(s.y, e.y) - 50); ctx.lineTo(e.x, e.y); ctx.stroke(); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, 12, .6, 2.5, true); ctx.stroke(); }
      }
    }
  };
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);display:flex;gap:6px;z-index:20;white-space:nowrap';
  box.innerHTML = '<button class="btn" data-a="ride"></button>' + [['l', '◀'], ['u', '▲'], ['d', '▼'], ['r', '▶']].map(([k, s]) => `<button class="btn" data-k="${k}" style="touch-action:none" aria-label="Claw ${k}">${s}</button>`).join('') + '<button class="btn" data-a="claw">Claw grab</button><button class="btn" data-t="-1" style="touch-action:none">Throttle −</button><button class="btn" data-t="1" style="touch-action:none">Throttle +</button><span class="btn" data-a="hud"></span>';
  document.body.appendChild(box);
  box.querySelectorAll('[data-k]').forEach(b => { b.onpointerdown = () => V.claw[b.dataset.k] = 1; b.onpointerup = b.onpointerleave = b.onpointercancel = () => V.claw[b.dataset.k] = 0; });
  box.querySelectorAll('[data-t]').forEach(b => { b.onpointerdown = () => V.claw.t = +b.dataset.t; b.onpointerup = b.onpointerleave = b.onpointercancel = () => V.claw.t = 0; });
  const hud = box.querySelector('[data-a=hud]'), show = (e, on) => e.style.display = on ? '' : 'none';
  const ride = box.querySelector('[data-a=ride]'), grab = box.querySelector('[data-a=claw]');
  ride.onclick = () => { const n = LS.npc.selected, o = LS.selected; if (n) { if (n.ride) V.exit(n); else { const v = V.near(n); if (v) V.enter(n, v); } } else if (o && o.riders && o.riders.length) V.exit(o.riders[o.riders.length - 1]); };
  grab.onclick = () => { const o = V.picker(); if (o && o.arm) V.grab(o); };
  setInterval(() => {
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
