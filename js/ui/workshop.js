// Land, water, soil machines and undo. The ground is a smooth line you cut or raise by drawing it.
(function () {
  const M = Matter, S = 8, clamp = (v, a, b) => Math.max(a, Math.min(b, +v || 0));
  const T = LS.terrain = {
    d: {}, pools: [], grains: [], drops: [], bodies: [], stroke: null, dirty: false, tick: 0,
    y(x) { const i = Math.floor(x / S), f = x / S - i; return (this.d[i] || 0) * (1 - f) + (this.d[i + 1] || 0) * f; },
    range() { const k = Object.keys(this.d).map(Number); return k.length ? [k.reduce((a, b) => Math.min(a, b)) - 1, k.reduce((a, b) => Math.max(a, b)) + 1] : null; },
    build() {   // collision follows the drawn line: one sloped piece per straight stretch
      const W = LS.world.engine.world, r = this.range(); this.dirty = false;
      this.bodies.forEach(b => M.Composite.remove(W, b)); this.bodies = []; M.Composite.remove(W, LS.world.ground);
      if (!r) return M.Composite.add(W, LS.world.ground);
      const [lo, hi] = r, h = i => this.d[i] || 0, opt = { isStatic: true, friction: .8 };
      const add = v => { const c = M.Vertices.centre(v); this.bodies.push(M.Bodies.fromVertices(c.x, c.y, [v], opt)); };
      for (let a = lo; a < hi;) {
        let b = a + 1;
        const straight = e => { for (let i = a + 1; i < e; i++) if (Math.abs(h(a) + (h(e) - h(a)) * (i - a) / (e - a) - h(i)) > 1) return false; return true; };
        while (b < hi && b - a < 120 && straight(b + 1)) b++;
        const base = Math.max(h(a), h(b), 0) + 800;
        add([{ x: a * S, y: h(a) }, { x: b * S, y: h(b) }, { x: b * S, y: base }, { x: a * S, y: base }]); a = b;
      }
      this.bodies.push(M.Bodies.rectangle(lo * S - 5e5, 500, 1e6, 1000, opt), M.Bodies.rectangle(hi * S + 5e5, 500, 1e6, 1000, opt));
      M.Composite.add(W, this.bodies);
    },
    set(i, v) { v = clamp(v, -1e5, 1e5); const was = this.d[i] || 0; if (Math.abs(v) < .5) delete this.d[i]; else this.d[i] = v; this.dirty = true; return v - was; },
    soil(x, area, spots, width = 0) {   // dug earth is thrown out of the hole and heaps up beside it
      if (area <= 0) return;
      const n = Math.max(6, Math.min(140, Math.ceil(area / 250))), v = area / 200 / n, off = 30 + Math.sqrt(n) * 6, t = 40;
      spots = spots || [x - off, x + width + off];
      for (let k = 0; k < n; k++) {
        if (this.grains.length >= 900) { this.grains[Math.floor(Math.random() * 900)].v += v; continue; }   // full: keep the weight
        const sx = x + Math.random() * width, sy = this.y(sx) - 8, tx = spots[k % spots.length] + (Math.random() - .5) * 24;
        this.grains.push({ x: sx, y: sy, vx: (tx - sx) / t, vy: (this.y(tx) - sy - .15 * t * (t + 1)) / t, v });
      }
    },
    vol() {   // how much earth has been taken out, surface and tunnels together
      let a = 0; for (const k in this.d) a += this.d[k];
      for (const k in this.v || {}) for (const q of this.v[k]) a += q[1] - q[0];
      return a * S;
    },
    settle() {   // loose soil falls, slides down steep sides and stacks into heaps
      const h = {}, top = i => this.y(i * S + 4) - (h[i] || 0);
      this.grains.forEach((g, k) => {
        if (!g.rest) {
          g.vy += .3; g.x += g.vx; g.y += g.vy;
          if (g.vy <= 0 || g.y < top(Math.floor(g.x / S)) - 4) return;
          if (g.vy > 2) this.splash(g.x, 1);
          g.rest = true; g.vx = g.vy = 0;
        }
        let i = Math.floor(g.x / S);
        for (let n = 0; n < 12; n++) {
          const l = top(i - 1), r = top(i + 1); if (Math.max(l, r) - top(i) <= 7) break;
          i += l > r ? -1 : 1; g.x = i * S + 1 + k % 6;
        }
        const y = top(i) - 4; g.y = g.y < y - 6 ? g.y + 6 : y; h[i] = (h[i] || 0) + 4;
      });
    },
    cut(pts, raise) {   // the ground takes the shape of the drawn line
      let total = 0;
      for (let k = 1; k < pts.length; k++) {
        const [p, q] = pts[k - 1].x < pts[k].x ? [pts[k - 1], pts[k]] : [pts[k], pts[k - 1]]; let removed = 0;
        for (let i = Math.ceil(p.x / S); i * S <= q.x; i++) { const y = p.y + (q.y - p.y) * (i * S - p.x) / (q.x - p.x || 1), now = this.d[i] || 0; if (raise ? y < now : y > now) removed += Math.max(0, this.set(i, y)) * S; }
        total += removed;
      }
      const xs = pts.map(p => p.x), lo = Math.min(...xs);
      this.soil(lo, total, null, Math.max(...xs) - lo);
      this.build();
    },
    drill(x, speed) {   // round-bottomed bite
      let area = 0; for (let i = Math.ceil((x - 40) / S); i * S < x + 40; i++) area += this.set(i, (this.d[i] || 0) + speed * (.5 + .5 * Math.cos((i * S - x) / 40 * Math.PI))) * S;
      this.spill = (this.spill || 0) + area; if (this.spill > 400) { this.soil(x - 40, this.spill, [x - 90, x + 90], 80); this.spill = 0; }
    },
    basin(x, level) {   // water spreads from the tapped spot until the banks stop it
      if (this.y(x) <= level + 2) return null; let a = x, b = x;
      while (this.y(a) > level && x - a < 6000) a -= 4; while (this.y(b) > level && b - x < 6000) b += 4;
      if (x - a >= 6000 || b - x >= 6000) return null;
      const n = Math.ceil((b - a) / 6) + 1; return { x, level, a, b, h: new Array(n).fill(0), v: new Array(n).fill(0) };
    },
    water(x, level) { const p = this.basin(x, level); if (!p) return false; this.pools = this.pools.filter(q => q.b < p.a || q.a > p.b); this.pools.push(p); return true; },
    poolAt(x) { return this.pools.find(p => x > p.a && x < p.b); },
    splash(x, power) {
      const p = this.poolAt(x); if (!p) return; const i = Math.round((x - p.a) / 6); if (i >= 0 && i < p.v.length) p.v[i] += clamp(power, -6, 6);
      if (Math.abs(power) > 2) for (let k = 0; k < 8 && this.drops.length < 200; k++) this.drops.push({ x: x + Math.random() * 20 - 10, y: p.level, vx: Math.random() * 3 - 1.5, vy: -Math.random() * Math.abs(power) });
    },
    data() { return JSON.parse(JSON.stringify({ s: S, d: this.d, pools: this.pools.map(p => ({ x: p.x, level: p.level })), grains: this.grains.map(g => ({ x: Math.round(g.x), y: Math.round(g.y), vx: 0, vy: 0, v: g.v })) })); },
    load(v) {
      v = v || {}; this.d = {}; this.drops = [];
      for (const [k, q] of Object.entries(v.d || {}).slice(0, 20000)) { const i = Math.round(+k), h = clamp(q, -1e5, 1e5); if (!Number.isFinite(i)) continue; if (v.s === S) this.d[i] = h; else for (let j = 0; j < 3; j++) this.d[i * 3 + j] = h; }
      this.grains = (v.grains || []).slice(0, 900).map(g => ({ x: +g.x || 0, y: +g.y || 0, vx: 0, vy: 0, v: clamp(g.v || 1, 0, 500) }));
      this.pools = []; this.build(); (v.pools || []).slice(0, 40).forEach(p => Number.isFinite(p.level) && this.water(+p.x || 0, +p.level));
    },
    step() {
      if (this.dirty && ++this.tick % 6 === 0) { this.build(); this.pools = this.pools.map(p => this.basin(p.x, p.level)).filter(Boolean); }
      this.settle();
      for (const q of this.drops) { q.vy += .3; q.x += q.vx; q.y += q.vy; }
      this.drops = this.drops.filter(q => { const p = this.poolAt(q.x); return q.y < (p && q.vy > 0 ? p.level : this.y(q.x)); });
      for (const p of this.pools) { const { h, v } = p, n = h.length;
        for (let i = 0; i < n; i++) v[i] = (v[i] + ((h[i - 1] ?? h[i]) + (h[i + 1] ?? h[i]) - 2 * h[i]) * .22 - h[i] * .012) * .975;
        for (let i = 0; i < n; i++) h[i] = clamp(h[i] + v[i], -18, 18); }
      const g = LS.world.engine.gravity;
      for (const [body, veh] of LS.objects.filter(o => !o.hidden).map(o => [o.body, o.veh]).concat(LS.npc.bodies().map(b => [b]))) {
        const x = body.position.x, p = this.poolAt(x); if (!p || body.isStatic) continue;
        const top = body.bounds.min.y, bot = body.bounds.max.y; if (bot <= p.level) continue;
        if (top < p.level) { const power = body.velocity.y * .5 + Math.abs(body.velocity.x) * .25; if (power > .15) { this.splash(body.bounds.min.x, power * .4); this.splash(body.bounds.max.x, power * .4); this.splash(x, power); } }
        const f = Math.min(1, (bot - p.level) / Math.max(10, bot - top)), lift = veh === 'boat' ? 2.6 : veh ? 0 : 1.5;
        M.Body.applyForce(body, body.position, { x: 0, y: -body.mass * g.y * g.scale * f * lift });
        M.Body.setVelocity(body, { x: body.velocity.x * .97, y: body.velocity.y * .92 });
        if (lift) M.Body.setAngularVelocity(body, body.angularVelocity * .92 - body.angle * (veh ? .02 : 0));
      }
      this.machines();
    },
    machines() {   // every machine works only while someone is driving it
      const act = LS.vehicles.active(), pad = LS.pad;
      for (const o of LS.objects) {
        if (!o.veh) continue; const on = o === act && !o.body.isStatic, b = o.body, dir = o.ex.dir || 1, c = Math.cos(b.angle), s = Math.sin(b.angle), at = (x, y) => ({ x: b.position.x + x * c - y * s, y: b.position.y + x * s + y * c });
        if (!on) continue;
        if (o.veh === 'boat' && pad.r - pad.l && [-70, 0, 70].some(d => this.waterTop(b.position.x + d, b.bounds.min.y, b.bounds.max.y + 10) !== null || LS.particles.list.some(p => LS.elements[p.k].kind === 'liquid' && Math.abs(p.x - b.position.x - d) < 35 && p.y > b.bounds.min.y && p.y < b.bounds.max.y + 10))) M.Body.setVelocity(b, { x: (pad.r - pad.l) * 4, y: b.velocity.y });
        const bite = q => { if (this.y(q.x) - q.y < 45) this.drill(q.x, 1.2); };
        if (o.veh === 'drill' && pad.d) bite(at(92 * dir, 40));
        if (o.veh === 'collector') {   // scoop cycle: lower, bite, lift, tip into the bed
          this.grains = this.grains.filter(g => { const take = (o.ex.stock || 0) < 300 && g.x > b.bounds.min.x - 20 && g.x < b.bounds.max.x + 20 && g.y > b.position.y - 10 && g.y < b.bounds.max.y + 45; if (!take) return true; const n = Math.min(g.v, 300 - (o.ex.stock || 0)); o.ex.stock = (o.ex.stock || 0) + n; g.v -= n; return g.v > .01; });
          const press = pad.d && LS.objects.find(q => q.veh === 'press' && Math.abs(q.body.position.x - b.position.x) < 230);
          if (press) { o.cyc = 0; const n = Math.min(1.5, o.ex.stock || 0); if (n) { o.ex.stock -= n; press.ex.stock = (press.ex.stock || 0) + n; o.feed = { to: press, t: performance.now() }; } }
          else if (o.cyc || pad.d) {
            const was = o.cyc || 0, u = was + 1 / 100;
            if (was < .35 && u >= .35 && (o.ex.stock || 0) < 300) { const q = at(90 * dir, 40); if (this.y(q.x) - q.y < 45) { let area = 0; for (let i = Math.ceil((q.x - 30) / S); i * S < q.x + 30; i++) area += this.set(i, (this.d[i] || 0) + 14 * Math.cos((i * S - q.x) / 30 * Math.PI / 2)) * S; o.load = area / 100; this.build(); } }
            if (was < .75 && u >= .75 && o.load) { o.ex.stock = Math.min(300, (o.ex.stock || 0) + o.load); o.load = 0; }
            o.cyc = u >= 1 ? 0 : u;
          }
        }
        for (const p of o.ex.parts || []) {
          if (p.role === 'thruster' && pad.u) { const a = b.angle + p.r * dir * Math.PI / 180, k = (b.mass + 3) * .0014, d = { x: -Math.sin(a), y: Math.cos(a) };
            M.Body.applyForce(b, b.position, { x: -d.x * k, y: -d.y * k }); LS.vehicles.exhaust(at(p.x * dir, p.y + p.h / 2), d, 1, 2); }
          if (p.role === 'drill' && pad.d) bite(at(p.x * dir, p.y + p.h / 2));
        }
      }
    },
    draw(ctx) {
      const cam = LS.camera, l = cam.x - cam.W / cam.zoom, r = cam.x + cam.W / cam.zoom, deep = cam.y + cam.H / cam.zoom + 600;
      if (!this.range()) { ctx.fillStyle = '#000'; ctx.fillRect(l, 0, r - l, Math.max(3, 3 / cam.zoom)); return; }
      ctx.beginPath(); ctx.moveTo(l, this.y(l)); for (let x = Math.ceil(l / S) * S; x < r; x += S) ctx.lineTo(x, this.d[x / S] || 0); ctx.lineTo(r, this.y(r));
      ctx.lineJoin = 'round'; ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.stroke(); ctx.lineTo(r, deep); ctx.lineTo(l, deep);
      const g = ctx.createLinearGradient(0, -100, 0, 500); g.addColorStop(0, '#b9824f'); g.addColorStop(1, '#5e3c22'); ctx.fillStyle = g; ctx.fill();
    },
    front(ctx) {   // cartoon water: deep blue body, bright rippling rim, drifting glints
      const t = performance.now() / 500;
      for (const p of this.pools) {
        const top = []; for (let x = p.a, i = 0; x <= p.b; x += 6, i++) top.push([x, Math.min(this.y(x), p.level + (p.h[i] || 0) + Math.sin(x / 23 + t * 2) * 1.6)]);
        ctx.beginPath(); top.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); for (let x = p.b; x >= p.a; x -= 6) ctx.lineTo(x, this.y(x)); ctx.closePath();
        const g = ctx.createLinearGradient(0, p.level, 0, p.level + 180); g.addColorStop(0, 'rgba(74,200,255,.75)'); g.addColorStop(1, 'rgba(18,86,200,.9)'); ctx.fillStyle = g; ctx.fill();
        ctx.beginPath(); top.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 3.5; ctx.stroke();
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.5)'; for (let x = p.a + 30; x < p.b - 30; x += 70) { const y = p.level + 14 + (x % 3) * 6; if (this.y(x) > y + 6) { ctx.beginPath(); ctx.moveTo(x + Math.sin(t + x) * 6, y); ctx.quadraticCurveTo(x + 10, y - 4, x + 20 + Math.sin(t + x) * 6, y); ctx.stroke(); } }
      }
      ctx.fillStyle = '#9fe4ff'; for (const q of this.drops) { ctx.beginPath(); ctx.arc(q.x, q.y, 2.5, 0, 7); ctx.fill(); }
      this.grains.forEach((g, i) => { ctx.fillStyle = ['#e0a866', '#c98a48', '#ad7034'][i % 3]; ctx.beginPath(); ctx.ellipse(g.x, g.y, 5 + i % 2, 4 + i % 2, i, 0, 7); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#3a2210'; ctx.stroke(); });
      ctx.fillStyle = '#000'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
      for (const o of LS.objects) if (o.veh === 'press' || o.veh === 'collector') {
        const kg = o.ex.stock || 0, b = o.body;
        if (o.veh === 'collector') { const f = Math.min(1, kg / 300), k = o.ex.s || 1; ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle); ctx.scale((o.ex.dir || 1) * k, k);
          ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-65, -4 - 30 * f, 70, 30 * f); ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.strokeRect(-65, -34, 70, 30); ctx.restore(); }
        ctx.fillStyle = '#000'; ctx.fillText('Soil ' + Math.round(kg) + (o.veh === 'collector' ? ' / 300 kg' : ' kg'), b.position.x, b.bounds.min.y - 10);
      }
      for (const o of LS.objects) if (o.feed && performance.now() - o.feed.t < 120) { const a = o.body.position, z = o.feed.to.body.position; ctx.fillStyle = '#8a5a2b';
        for (let i = 0; i < 8; i++) { const u = (performance.now() / 500 + i / 8) % 1; ctx.beginPath(); ctx.arc(a.x + (z.x - a.x) * u, a.y - 30 + (z.y - a.y - 20) * u - Math.sin(u * Math.PI) * 50, 3, 0, 7); ctx.fill(); } }
      const s = this.stroke; if (s) { ctx.setLineDash([8, 6]); ctx.strokeStyle = '#1f5bff'; ctx.lineWidth = 3; ctx.beginPath(); s.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); ctx.setLineDash([]); }
    }
  };

  // hook into saving, physics and drawing
  const P = LS.project, ser = P.serialize, app = P.apply, step = LS.physics.step, veh = LS.vehicles.draw, part = LS.particles.draw;
  P.serialize = function () { return Object.assign(ser.call(this), { terrain: T.data() }); };
  P.apply = function (d) { T.load(d && d.terrain); app.call(this, d); LS.nature.texts.splice(0).forEach(t => LS.shapes.text(t.text, 28 * t.s, t.x, Math.min(t.y, T.y(t.x) - 14 * t.s - 2), t.col)); };
  LS.physics.step = function (dt) { if (!this.paused) T.step(); step.call(this, dt); };
  LS.particles.draw = function (ctx) { ctx.save(); part.call(this, ctx); ctx.restore(); T.front(ctx); };

  // undo: remember the world before each touch or click
  const history = [];
  const r = (v, n) => Math.round(v / n);
  const sig = d => JSON.stringify([d.objs.map(o => [o.veh, o.color, o.verts, o.ex && o.ex.parts, o.props, o.state, o.hidden, r(o.x, 20), r(o.y, 20), r(o.a, .2)]),
    d.npcs.map(n => [n.look, n.pose, r(n.x, 40)]), r(d.matter.length, 10), d.buildings, d.joints, d.nature.plants.map(p => [p.x, p.h, p.stem]), d.nature.clouds.map(c => [c.shape, c.type, c.s]), d.terrain.d, d.terrain.v]);
  let last = 0;
  const remember = () => { if (!P.key || Date.now() - last < 500) return; last = Date.now(); const d = P.serialize(), s = sig(d); if (history.length && history[history.length - 1].s === s) return; history.push({ s, d: JSON.stringify(d) }); if (history.length > 30) history.shift(); };
  addEventListener('pointerdown', e => { if (!e.target.closest('[data-undo],#builder')) remember(); }, true);
  const undo = LS.undo = () => {
    const now = sig(P.serialize());
    while (history.length) { const h = history.pop(); if (h.s === now) continue; const d = JSON.parse(h.d); d.camera = { x: LS.camera.x, y: LS.camera.y, zoom: LS.camera.zoom }; P.apply(d); return; }
    alert('Nothing to undo yet.');
  };

  // top bar "Land" section
  let tool = null;
  const note = document.createElement('div'); note.style.cssText = 'position:fixed;left:50%;top:96px;transform:translateX(-50%);z-index:44;display:none;gap:8px;align-items:center;padding:6px 10px;border-radius:10px;background:var(--bar);border:1px solid var(--line);color:var(--text);max-width:90vw';
  note.innerHTML = '<span></span><button class="btn">Done</button>'; document.body.appendChild(note);
  const use = k => { tool = k; T.stroke = null; note.style.display = k ? 'flex' : 'none'; if (k) note.firstChild.textContent = { dig: 'Draw the shape of your cut below the ground line.', raise: 'Draw the outline of the new land above the ground.', water: 'Tap anywhere to add water.', drain: 'Tap the water to remove it.', tunnel: 'Draw the path of your tunnel.', collect: 'Tap water to collect it.', pour: 'Tap to pour collected water. Tank: ' + Math.round(T.tank) }[k]; };
  note.lastChild.onclick = () => use(null);
  LS.landTools = (sheet, tile, row, close) => { const r = row(); [['dig', 'Cut land'], ['raise', 'Raise land'], ['water', 'Add water'], ['drain', 'Remove water'], ['tunnel', 'Cut tunnel'], ['collect', 'Collect water'], ['pour', 'Pour water'], ['rain', 'Rain on / off']].forEach(([k, l]) => tile(r, l, '', () => { close(); if (k === 'rain') T.raining = !T.raining; else use(k); })); };
  const cv = document.getElementById('world');
  const at = e => { const r = cv.getBoundingClientRect(); return LS.camera.toWorld(e.clientX - r.left, e.clientY - r.top); };
  cv.addEventListener('pointerdown', e => {
    if (!tool) return; e.stopImmediatePropagation(); cv.setPointerCapture(e.pointerId); const p = at(e);
    if (tool === 'water') { T.water(p.x, p.y); }
    else if (tool === 'drain') T.drain(p);
    else if (tool === 'collect') { T.collect(p); note.firstChild.textContent = 'Tank: ' + T.tank; }
    else if (tool === 'pour') { T.pour(p); note.firstChild.textContent = 'Tank: ' + T.tank; }
    else T.stroke = [p];
  }, true);
  cv.addEventListener('pointermove', e => { if (T.stroke) { e.stopImmediatePropagation(); T.stroke.push(at(e)); } }, true);
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, e => { if (T.stroke) { e.stopImmediatePropagation(); if (n === 'pointerup') tool === 'tunnel' ? T.tunnel(T.stroke) : T.cut(T.stroke, tool === 'raise'); T.stroke = null; } }, true));

  // press controls, shown to whoever is driving the press
  const ui = document.createElement('div'); ui.style.cssText = 'display:none;flex-direction:column;gap:6px;color:#0a1b3d;font-size:13px';
  ui.innerHTML = '<select class="btn" aria-label="What to make"><option value="rect">Square</option><option value="circle">Circle</option><option value="triangle">Triangle</option><option value="text">Text</option></select><input type="text" maxlength="80" placeholder="Your words" style="width:150px"><label>Size <span></span><br><input type="range" min="5" step="1" style="width:150px"></label><button class="btn">Make</button>';
  document.getElementById('vbox').append(ui);
  const [sel, words, label, make] = ui.children, size = label.querySelector('input'), shown = label.querySelector('span');
  const driven = () => { const o = LS.vehicles.active(); return o && o.veh === 'press' ? o : null; };
  let chosen = null; size.oninput = () => { chosen = +size.value; };
  setInterval(() => {
    const o = driven(); ui.style.display = o ? 'flex' : 'none'; if (!o) return;
    const have = Math.floor(o.ex.stock || 0); words.style.display = sel.value === 'text' ? '' : 'none';
    size.max = Math.max(5, have); size.value = Math.min(chosen ?? have, Math.max(5, have)); size.disabled = have < 5;
    shown.textContent = have < 5 ? '(need 5 kg)' : size.value + ' of ' + have + ' kg';
  }, 200);
  make.onclick = () => {
    const o = driven(); if (!o || performance.now() - (o.pressing || -1e9) < 1500) return; const have = o.ex.stock || 0; if (have < 5) return alert('The press needs at least 5 kg of soil. Bring some with the collector and hold \u25bc beside the press.');
    const kind = sel.value, text = words.value.trim(); if (kind === 'text' && !text) return alert('Type the words first.');
    const n = Math.min(+size.value, have), a = n * 200, s = Math.sqrt(a) / 2, t = Math.sqrt(a / 1.7), side = o.ex.dir || 1;
    o.ex.stock = have - n; chosen = null; o.pressing = performance.now();
    setTimeout(() => { if (!LS.objects.includes(o)) return;
    if (kind === 'text') { const h = Math.max(16, Math.sqrt(a / (.6 * text.length))), x = o.body.position.x - side * (110 + h * text.length * .3); LS.shapes.text(text, h, x, T.y(x) - h / 2 - 10, '#8a5a2b'); }
    else { const x = o.body.position.x - side * (110 + s);
      LS.shapes.restore({ kind, r: Math.sqrt(a / Math.PI), verts: kind === 'circle' ? null : kind === 'rect' ? [{ x: -s, y: -s }, { x: s, y: -s }, { x: s, y: s }, { x: -s, y: s }] : [{ x: 0, y: -t }, { x: t, y: t * .7 }, { x: -t, y: t * .7 }], x, y: T.y(x) - 2 * s - 10, a: 0, color: '#8a5a2b', ex: {}, props: {} }); }
    }, 1500);
  };
})();
