// Vehicles are ordinary shapes (editable, dentable) with pinned wheels, seats and drive controls.
(function () {
  const M = Matter, P = s => s.split(' ').map(p => { const [x, y] = p.split(',').map(Number); return { x, y }; });
  const T = {
    bicycle: ['Bicycle', '-40,-6 40,-6 40,4 -40,4', [0, 1], 18, 1, 4],
    car: ['Car (2 seats)', '-70,0 -40,0 -22,-32 28,-32 44,0 72,4 72,22 -70,22', [.18, .82], 16, 2, 9],
    pickup: ['Pickup', '-95,-20 -87,-20 -87,6 5,6 5,-40 45,-40 60,-8 90,-4 90,22 -95,22', [.18, .82], 18, 2, 14],
    lorry: ['Lorry', '-150,-45 -140,-45 -140,4 45,4 45,-60 95,-60 105,22 -150,22', [.1, .3, .85], 20, 2, 30],
    picker: ['Picker', '-80,0 30,0 30,-35 65,-35 80,0 80,20 -80,20', [.18, .82], 18, 1, 25],
    plane: ['Aeroplane', '-80,-34 -62,-10 40,-12 80,0 60,14 -70,12', [.3, .8], 9, 2, 8],
    rocket: ['Rocket', '0,-80 20,-45 20,30 36,55 -36,55 -20,30 -20,-45', [], 0, 1, 8]
  };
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
        o.fire = false;
        if (o.veh === 'rocket') {
          if (on) { B.setAngularVelocity(b, dir ? dir * .03 : b.angularVelocity * .9); if (pad.u) { const f = rot(0, -m * .0019, b.angle); push(f.x, f.y); o.fire = true; } }
        } else if (o.veh === 'plane') {
          if (!on) continue;
          const nose = rot(1, 0, b.angle), sp = b.velocity.x * nose.x + b.velocity.y * nose.y;
          if (dir) { push(nose.x * dir * m * .0006, nose.y * dir * m * .0006); o.fire = dir > 0; r.w.forEach(w => B.setAngularVelocity(w, dir * Math.min(1.2, Math.abs(w.angularVelocity) + .03))); }
          B.setAngularVelocity(b, pad.u ? -.02 : pad.d ? .02 : -Math.sin(b.angle) * .03);
          if (sp > 3) push(0, -m * LS.world.engine.gravity.y * .001 * Math.min(1, (sp / 8) ** 2));
        } else r.w.forEach(w => { if (dir) B.setAngularVelocity(w, w.angularVelocity + (dir * (o.veh === 'lorry' ? .3 : .45) - w.angularVelocity) * .1); else if (o.riders.length) B.setAngularVelocity(w, w.angularVelocity * .85); });
        if (o.veh === 'picker') this.arm(o, on);
      }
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
    draw(ctx) {
      for (const [o, r] of rigs) {
        if (o.hidden || !LS.objects.includes(o)) continue;
        ctx.lineWidth = 4; ctx.strokeStyle = '#000';
        for (const w of r.w) { const { x, y } = w.position, R = w.circleRadius; ctx.beginPath(); ctx.arc(x, y, R - 2, 0, 7); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(w.angle) * R, y + Math.sin(w.angle) * R); ctx.stroke(); }
        (o.riders || []).forEach((n, i) => { const p = at(o, 15 - i * 25, o.veh === 'rocket' ? -30 : -22); ctx.fillStyle = n.look.col.head || n.look.col.body; ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); });
        if (o.fire) { const p = o.veh === 'rocket' ? at(o, 0, 65 + Math.random() * 15) : at(o, -90, 0); ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.arc(p.x, p.y, 10 + Math.random() * 5, 0, 7); ctx.fill(); }
        if (o.arm) { const s = at(o, 0, -10), e = at(o, o.arm.x, o.arm.y); ctx.strokeStyle = '#f5b700'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo((s.x + e.x) / 2, Math.min(s.y, e.y) - 50); ctx.lineTo(e.x, e.y); ctx.stroke(); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(e.x, e.y, 12, .6, 2.5, true); ctx.stroke(); }
      }
    }
  };
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);display:flex;gap:6px;z-index:20;white-space:nowrap';
  box.innerHTML = '<button class="btn" data-a="ride"></button>' + [['l', '◀'], ['u', '▲'], ['d', '▼'], ['r', '▶']].map(([k, s]) => `<button class="btn" data-k="${k}" style="touch-action:none" aria-label="Claw ${k}">${s}</button>`).join('') + '<button class="btn" data-a="claw">Claw grab</button>';
  document.body.appendChild(box);
  box.querySelectorAll('[data-k]').forEach(b => { b.onpointerdown = () => V.claw[b.dataset.k] = 1; b.onpointerup = b.onpointerleave = b.onpointercancel = () => V.claw[b.dataset.k] = 0; });
  const ride = box.querySelector('[data-a=ride]'), grab = box.querySelector('[data-a=claw]');
  ride.onclick = () => { const n = LS.npc.selected, o = LS.selected; if (n) { if (n.ride) V.exit(n); else { const v = V.near(n); if (v) V.enter(n, v); } } else if (o && o.riders && o.riders.length) V.exit(o.riders[o.riders.length - 1]); };
  grab.onclick = () => { const o = V.active(); if (o && o.arm) V.grab(o); };
  setInterval(() => {
    const n = LS.npc.selected, o = V.active(), label = n ? (n.ride ? 'Get out' : V.near(n) ? 'Get in' : '') : o ? 'Get out' : '';
    ride.textContent = label; ride.hidden = !label;
    box.querySelectorAll('[data-k],[data-a=claw]').forEach(b => b.hidden = !(o && o.veh === 'picker'));
    grab.textContent = o && o.held ? 'Drop' : 'Claw grab';
    if (!n) document.getElementById('pad').classList.toggle('hidden', !o);
  }, 160);
})();
