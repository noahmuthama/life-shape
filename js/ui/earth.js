// Tunnels, flowing water, rain, land lift, steerable drill and the object gallery.
(function () {
  const M = Matter, T = LS.terrain, S = 8, R = Math.random;
  const key = (i, j) => i * 65536 + j + 32768, cell = k => { const i = Math.floor(k / 65536); return [i, k - i * 65536 - 32768]; };
  const old = { build: T.build, data: T.data, load: T.load, draw: T.draw, front: T.front, cut: T.cut, machines: T.machines, step: T.step };
  Object.assign(T, { v: {}, wet: new Set(), rain: [], raining: false, tank: 0, n: 0 });
  T.solid = (x, y) => y > T.y(x) && !(T.v[Math.round(x / S)] || []).some(q => y > q[0] && y < q[1]);
  T.floor = (x, y) => { const s = T.y(x); if (y < s) return s; const q = (T.v[Math.round(x / S)] || []).find(q => y >= q[0] - 2 && y < q[1]); return q ? q[1] : s; };
  T.carve = (i, t, b) => {
    let s = T.d[i] || 0, list = T.v[i] || [];
    if (b <= s) return; list.push([t, b]); list.sort((a, c) => a[0] - c[0]);
    const out = [];
    for (const q of list) { const last = out[out.length - 1]; if (q[0] <= s + 2) s = Math.max(s, q[1]); else if (last && q[0] <= last[1]) last[1] = Math.max(last[1], q[1]); else out.push(q.slice()); }
    T.set(i, s); T.dirty = true; if (out.length) T.v[i] = out; else delete T.v[i];
  };
  T.hole = (x, y, r) => { for (let i = Math.ceil((x - r) / S); i * S <= x + r; i++) { const h = Math.sqrt(r * r - (i * S - x) ** 2); if (h > 3) T.carve(i, y - h, y + h); } };
  T.tunnel = pts => { pts.forEach((p, k) => { const q = pts[k - 1] || p, n = Math.ceil(Math.hypot(p.x - q.x, p.y - q.y) / 10) || 1; for (let j = 1; j <= n; j++) T.hole(q.x + (p.x - q.x) * j / n, q.y + (p.y - q.y) * j / n, 34); }); T.build(); };
  T.cut = function (pts, raise) {
    const was = Object.assign({}, T.d), oy = x => was[Math.round(x / S)] || 0;
    old.cut.call(T, pts, raise);
    for (const i of Object.keys(T.v)) { const q = T.v[i]; delete T.v[i]; q.forEach(([a, b]) => T.carve(+i, a, b)); }
    if (!raise) return T.build();
    for (const b of M.Composite.allBodies(LS.world.engine.world)) {   // whatever stands on the land rises with it
      if (b.isStatic) continue; let up = 0; const l = b.bounds.min.x, r = b.bounds.max.x;
      for (let x = l; ; x = Math.min(r, x + S)) { if (b.bounds.max.y <= oy(x) + 10) up = Math.max(up, oy(x) - T.y(x)); if (x >= r) break; }
      if (up > 0) M.Body.translate(b, { x: 0, y: -up });
    }
  };
  T.build = function () {
    const cols = Object.keys(T.v).map(Number); if (!cols.length) return old.build.call(T);
    const W = LS.world.engine.world, all = cols.concat(Object.keys(T.d).map(Number)), lo = Math.min(...all) - 1, hi = Math.max(...all) + 1, opt = { isStatic: true, friction: .8 };
    T.dirty = false; T.bodies.forEach(b => M.Composite.remove(W, b)); T.bodies = []; M.Composite.remove(W, LS.world.ground);
    const base = Math.max(800, ...Object.values(T.d), ...cols.map(i => T.v[i][T.v[i].length - 1][1])) + 800;
    const solids = i => { let t = T.d[i] || 0; const out = (T.v[i] || []).map(q => { const s = [t, q[0]]; t = q[1]; return s; }); out.push([t, base]); return out; };
    for (let i = lo; i < hi; i++) {
      let a = solids(i), b = solids(i + 1); if (a.length !== b.length) a = b = a.length > b.length ? a : b;
      a.forEach((p, k) => { const q = b[k], v = [{ x: i * S, y: p[0] }, { x: i * S + S, y: q[0] }, { x: i * S + S, y: q[1] }, { x: i * S, y: p[1] }], c = M.Vertices.centre(v); T.bodies.push(M.Bodies.fromVertices(c.x, c.y, [v], opt)); });
    }
    T.bodies.push(M.Bodies.rectangle(lo * S - 5e5, 500, 1e6, 1000, opt), M.Bodies.rectangle(hi * S + 5e5, 500, 1e6, 1000, opt)); M.Composite.add(W, T.bodies);
  };
  // ripples: each water column is a spring that passes its motion to its neighbours
  const wave = new Map(), seen = new WeakMap(); let wetCols = new Set();
  T.splash = (x, power) => { const i = Math.round(x / S), p = Math.max(-6, Math.min(6, power)); for (let d = -2; d <= 2; d++) if (wetCols.has(i + d)) { const w = wave.get(i + d) || { h: 0, v: 0 }; w.v += p * (1 - Math.abs(d) / 3); wave.set(i + d, w); } };
  const spray = (x, y, power) => { for (let k = 0, n = Math.min(14, Math.round(power * 2)); k < n && T.drops.length < 200; k++) T.drops.push({ x: x + R() * 20 - 10, y: y - 2, vx: (R() - .5) * power * .8, vy: -R() * Math.min(7, power) }); };
  const ripple = () => {
    wetCols = new Set(); for (const k of T.wet) wetCols.add(cell(k)[0]);
    for (const b of LS.objects.filter(o => !o.hidden).map(o => o.body).concat(LS.npc.bodies())) {
      const x = b.position.x, top = T.waterTop(x, b.bounds.min.y, b.bounds.max.y), vx = b.velocity.x, vy = b.velocity.y;
      if (top !== null) {
        const l = b.bounds.min.x, r = b.bounds.max.x;
        if (seen.get(b) === false && vy > 1.5) { T.splash(l, vy); T.splash(x, vy); T.splash(r, vy); spray(l, top, vy); spray(r, top, vy); }
        else if (b.bounds.min.y < top + 12) {
          if (Math.abs(vx) > .4) { T.splash(vx > 0 ? r : l, Math.abs(vx) * .22); T.splash(vx > 0 ? l : r, -Math.abs(vx) * .12); if (Math.abs(vx) > 3 && R() < .3) spray(vx > 0 ? r : l, top, 2); }
          if (Math.abs(vy) > .25) { T.splash(l, vy * .12); T.splash(r, vy * .12); }
        }
      }
      seen.set(b, top !== null);
    }
    for (const i of wetCols) if (!wave.has(i)) wave.set(i, { h: 0, v: 0 });
    for (const [i, w] of wave) { if (!wetCols.has(i)) { wave.delete(i); continue; } const a = wave.get(i - 1), c = wave.get(i + 1); w.v = (w.v + ((a ? a.h : w.h) + (c ? c.h : w.h) - 2 * w.h) * .24 - w.h * .012) * .982; }
    for (const w of wave.values()) w.h = Math.max(-14, Math.min(14, w.h + w.v));
    T.drops = T.drops.filter(q => { if (q.vy > 0 && T.wet.has(key(Math.round(q.x / S), Math.floor(q.y / S)))) { T.splash(q.x, .25); return false; } return true; });
  };
  // water: every cell falls, slides and levels, so it follows any new cut or tunnel
  T.waterTop = (x, from, to) => {   // surface of the flowing water around a body, or null when dry
    const i = Math.round(x / S), w = j => T.wet.has(key(i - 1, j)) || T.wet.has(key(i, j)) || T.wet.has(key(i + 1, j)), z = Math.floor(to / S);
    let j = Math.floor(from / S); while (j <= z && !w(j)) j++; if (j > z) return null; while (w(j - 1)) j--; return j * S;
  };
  const free = (i, j) => !T.wet.has(key(i, j)) && !T.solid(i * S, j * S + 4);
  const move = (k, i, j) => { T.wet.delete(k); T.wet.add(key(i, j)); };
  T.add = (i, j) => { for (let n = 0; n < 60 && !free(i, j); n++) j--; if (T.wet.size < 7000) T.wet.add(key(i, j)); };
  T.flow = () => {
    for (const k of [...T.wet].sort((a, b) => cell(b)[1] - cell(a)[1])) {
      let [i, j] = cell(k); const d = R() < .5 ? -1 : 1;
      if (T.solid(i * S, j * S + 4)) { T.wet.delete(k); T.add(i, j); continue; }
      if (free(i, j + 1)) { move(k, i, free(i, j + 2) ? j + 2 : j + 1); continue; }
      if (T.solid(i * S, j * S + 12) && R() < .0007) { T.wet.delete(k); continue; }   // soaks into the land
      let done = false;
      for (const s of [d, -d]) { for (let n = 1; n <= 24 && !done && free(i + s * n, j); n++) if (free(i + s * n, j + 1)) { move(k, i + s * Math.min(n, 3), j); done = true; } if (done) break; }
      if (!done && T.wet.has(key(i, j - 1))) for (const s of [d, -d]) if (free(i + s, j)) { move(k, i + s, j); break; }
    }
  };
  T.water = (x, y) => { if (T.solid(x, y)) return false; const i = Math.round(x / S), j = Math.floor(y / S); for (let a = -8; a <= 8; a++) for (let b = 0; b < 8; b++) if (free(i + a, j - b)) T.add(i + a, j - b); return true; };
  const near = (x, y, r, fn) => { let n = 0; for (const k of [...T.wet]) { const [i, j] = cell(k); if (Math.hypot(i * S - x, j * S - y) < r) { fn(k); n++; } } return n; };
  T.drain = p => near(p.x, p.y, 70, k => T.wet.delete(k));
  T.collect = p => T.tank += near(p.x, p.y, 70, k => T.wet.delete(k));
  T.pour = p => { let n = Math.min(150, T.tank); T.tank -= n; while (n--) T.add(Math.round(p.x / S + R() * 8 - 4), Math.floor(p.y / S)); };
  T.step = function () {
    old.step.call(T); T.n++; ripple();
    const cam = LS.camera, w = cam.W / cam.zoom, drop = (x, y) => T.rain.length < 250 && T.rain.push({ x, y });
    if (T.raining && T.n % 2 === 0) drop(cam.x + (R() - .5) * w, cam.y - cam.H / cam.zoom / 2);
    for (const c of LS.nature.clouds) if (c.type !== 'white' && R() < (c.type === 'storm' ? .7 : .35)) drop(c.x + (R() - .5) * 140 * c.s, c.y + 20);
    T.rain = T.rain.filter(q => { q.y += 7; if (!T.solid(q.x, q.y) && !T.wet.has(key(Math.round(q.x / S), Math.floor(q.y / S)))) return q.y < 3000; T.splash(q.x, .7); T.add(Math.round(q.x / S), Math.floor((q.y - 7) / S)); return false; });
    if (T.n % 2 === 0) T.flow();
    const g = LS.world.engine.gravity;
    for (const o of LS.objects.map(o => [o.body, o.veh]).concat(LS.npc.bodies().map(b => [b]))) {   // floating
      const [b, veh] = o; if (b.isStatic || (b.plugin.npc && b.plugin.npc.swim)) continue; const i = Math.round(b.position.x / S), a = Math.floor(b.bounds.min.y / S), z = Math.floor(b.bounds.max.y / S); let n = 0;
      for (let j = a; j <= z; j++) if (T.wet.has(key(i - 1, j)) || T.wet.has(key(i, j)) || T.wet.has(key(i + 1, j))) n++;
      if (!n) continue; const f = n / (z - a + 1), lift = veh === 'boat' ? 2.6 : veh ? 0 : 1.5;
      M.Body.applyForce(b, b.position, { x: 0, y: -b.mass * g.y * g.scale * f * lift }); M.Body.setVelocity(b, { x: b.velocity.x * .97, y: b.velocity.y * .92 });
      if (lift) { const w = wave.get(i); M.Body.setVelocity(b, { x: b.velocity.x, y: b.velocity.y + (w ? w.v * .12 : 0) }); M.Body.setAngularVelocity(b, b.angularVelocity * .95); }
    }
  };
  const float = T.step;
  T.step = function () {
    float.call(T);
    for (const o of LS.objects) { if (o.veh !== 'boat' || o.body.isStatic) continue;
      const b = o.body, a = Math.atan2(Math.sin(b.angle), Math.cos(b.angle));
      M.Body.setAngle(b, Math.max(-.3, Math.min(.3, a)) * .92); M.Body.setAngularVelocity(b, b.angularVelocity * .8); }
  };
  // drill: press down to burrow, then push the joystick where you want to go
  let dig = null;
  const end = up => { const o = dig.o, b = o.body; M.Body.setStatic(b, false); dig.w.forEach(w => { M.Body.setStatic(w, false); w.isSensor = false; }); if (up) { const dy = up - 60 - b.position.y; [b, ...dig.w].forEach(q => M.Body.translate(q, { x: 0, y: dy })); } M.Body.setAngle(b, 0); dig = null; };
  T.machines = function () {
    const o = LS.vehicles.active(), pad = LS.pad;
    if (dig && dig.o !== o) end();
    if (!dig && o && o.veh === 'drill' && pad.d && !o.body.isStatic) {
      const w = M.Composite.allConstraints(LS.world.engine.world).filter(c => c.bodyA === o.body && c.bodyB && c.bodyB.plugin.wheel).map(c => c.bodyB);
      const face = o.ex.dir || 1; dig = { o, w, face, kg: 0, x0: o.body.position.x - face * 130, a: face > 0 ? .8 : Math.PI - .8 };
      M.Body.setStatic(o.body, true); w.forEach(q => { M.Body.setStatic(q, true); q.isSensor = true; });
    }
    old.machines.call(T);
    if (!dig) return; const x = pad.r - pad.l, y = pad.d - pad.u; if (!x && !y) return;
    const b = dig.o.body, turn = Math.atan2(Math.sin(Math.atan2(y, x) - dig.a), Math.cos(Math.atan2(y, x) - dig.a));
    dig.a += Math.max(-.035, Math.min(.035, turn));
    const c = Math.cos(dig.a), s = Math.sin(dig.a), p = { x: b.position.x, y: b.position.y }, ang = dig.a + (dig.face < 0 ? Math.PI : 0), da = ang - b.angle;
    M.Body.setAngle(b, ang); M.Body.translate(b, { x: c * 1.3, y: s * 1.3 });
    dig.w.forEach(q => { const dx = q.position.x - p.x, dy = q.position.y - p.y; M.Body.setPosition(q, { x: b.position.x + dx * Math.cos(da) - dy * Math.sin(da), y: b.position.y + dx * Math.sin(da) + dy * Math.cos(da) }); });
    if (T.solid(b.position.x + c * 80, b.position.y + s * 80) && (dig.kg += .6) >= 6) {   // spoil heap beside the entrance
      const x = dig.x0 + R() * 60 - 30; if (T.grains.length < 600) T.grains.push({ x, y: T.y(x) - 30, vx: 0, vy: 0, v: dig.kg }); else T.grains[Math.floor(R() * 600)].v += dig.kg; dig.kg = 0; }
    for (const d of [-40, 20, 75]) T.hole(b.position.x + c * d, b.position.y + s * d, 46);
    const rim = Math.min(T.y(b.position.x - 110), T.y(b.position.x + 110)); if (s < -.2 && b.position.y < rim) end(rim);
  };
  T.data = () => Object.assign(old.data.call(T), { v: JSON.parse(JSON.stringify(T.v)), w: [...T.wet], tank: T.tank, pools: [] });
  T.load = d => { d = d || {}; dig = null; T.v = {}; T.wet = new Set(); T.rain = []; const pools = d.pools || []; old.load.call(T, Object.assign({}, d, { pools: [] })); T.v = JSON.parse(JSON.stringify(d.v || {})); T.wet = new Set((d.w || []).slice(0, 7000)); T.tank = +d.tank || 0; T.build();
    for (const p of pools) for (const s of [-1, 1]) for (let i = Math.round(p.x / S) + (s > 0 ? 1 : 0), n = 0; n < 500 && T.y(i * S) > p.level; i += s, n++) for (let j = Math.ceil(p.level / S); j * S < T.y(i * S) && T.wet.size < 7000; j++) T.wet.add(key(i, j)); };
  T.draw = ctx => {   // tunnels as rounded shapes with the same black edge as the land
    old.draw.call(T, ctx);
    const chains = []; let prev = [];
    for (const i of Object.keys(T.v).map(Number).sort((a, b) => a - b)) {
      const runs = T.v[i].map(([a, b]) => ({ i, a, b }));
      for (const r of runs) { const near = prev.find(q => q.i === i - 1 && !q.used && q.a < r.b && r.a < q.b); if (near) { near.used = true; r.chain = near.chain; } else { const side = prev.find(q => q.i === i - 1 && q.a < r.b && r.a < q.b); chains.push(r.chain = side ? [side] : []); } r.chain.push(r); }
      prev = runs;
    }
    const shapes = chains.map(c => {
      const soft = (n, k) => { const w = c.slice(Math.max(0, n - 2), n + 3); return w.reduce((v, q) => v + q[k], 0) / w.length; };
      const first = c[0], last = c[c.length - 1];
      const pts = [[first.i * S - 7, (first.a + first.b) / 2], ...c.map((r, n) => [r.i * S, soft(n, 'a')]), [last.i * S + 7, (last.a + last.b) / 2], ...c.map((r, n) => [r.i * S, soft(n, 'b')]).reverse()];
      const p = new Path2D(), mid = n => { const u = pts[n % pts.length], v = pts[(n + 1) % pts.length]; return [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; };
      p.moveTo(...mid(0)); for (let n = 1; n <= pts.length; n++) p.quadraticCurveTo(...pts[n % pts.length], ...mid(n)); p.closePath(); return p;
    });
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#000'; ctx.lineWidth = 8; shapes.forEach(p => ctx.stroke(p));   // edge first, fills cover the joins
    ctx.fillStyle = '#4a2f1b'; shapes.forEach(p => ctx.fill(p));
  };
  T.front = ctx => {   // the original cartoon water, traced around the flowing cells
    const t = performance.now() / 500, cols = {};
    for (const k of T.wet) { const [i, j] = cell(k); (cols[i] = cols[i] || []).push(j); }
    const chains = []; let prev = [];
    for (const i of Object.keys(cols).map(Number).sort((a, b) => a - b)) {
      const js = cols[i].sort((a, b) => a - b), runs = [];
      for (const j of js) { const r = runs[runs.length - 1]; if (r && j - r.b <= 2) r.b = j + 1; else runs.push({ i, a: j, b: j + 1 }); }
      for (const r of runs) { const near = prev.find(q => q.i === i - 1 && !q.used && q.a < r.b + 1 && r.a < q.b + 1); if (near) { near.used = true; r.chain = near.chain; } else { const side = prev.find(q => q.i === i - 1 && q.a < r.b && r.a < q.b); chains.push(r.chain = side ? [side] : []); } r.chain.push(r); }
      prev = runs;
    }
    for (const c of chains) {
      const top = c.map((r, n) => { const w = c.slice(Math.max(0, n - 6), n + 7), x = r.i * S; return [x, w.reduce((v, q) => v + q.a, 0) / w.length * S + (wave.get(r.i)?.h || 0) + Math.sin(x / 23 + t * 2) * .9 + Math.sin(x / 61 - t * 1.3) * .9]; });
      const bot = c.map(r => { const x = r.i * S, y = r.b * S; return [x, T.solid(x, y + 4) ? T.floor(x, y - 4) : y]; });
      for (const l of [top, bot]) { l.unshift([l[0][0] - 4, l[0][1]]); l.push([l[l.length - 1][0] + 4, l[l.length - 1][1]]); }
      const path = l => l.forEach(([x, y], n) => n ? ctx.lineTo(x, y) : ctx.moveTo(x, y)), y0 = Math.min(...top.map(q => q[1]));
      ctx.beginPath(); path(top); for (let n = bot.length - 1; n >= 0; n--) ctx.lineTo(bot[n][0], Math.max(bot[n][1], top[n][1] + 3)); ctx.closePath();
      const g = ctx.createLinearGradient(0, y0, 0, y0 + 180); g.addColorStop(0, 'rgba(74,200,255,.75)'); g.addColorStop(1, 'rgba(18,86,200,.9)'); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); path(top); ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.5)';
      for (let n = 4; n < top.length - 4; n += 9) { const [x, y] = top[n]; if (bot[n][1] > y + 22) { const u = x + Math.sin(t + x) * 6; ctx.beginPath(); ctx.moveTo(u, y + 15); ctx.quadraticCurveTo(x + 10, y + 11, u + 20, y + 15); ctx.stroke(); } }
    }
    ctx.strokeStyle = '#2f7bff'; ctx.lineWidth = 1.5; ctx.beginPath(); for (const q of T.rain) { ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - 2, q.y + 10); } ctx.stroke();
    old.front.call(T, ctx);
  };
  // object gallery
  const btn = document.createElement('button'), box = document.createElement('div'); btn.className = 'cat'; btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>Objects';
  btn.style.cssText = 'flex:0 0 auto';
  box.style.cssText = 'position:fixed;right:12px;top:calc(82px + env(safe-area-inset-top,0px));z-index:46;width:min(300px,calc(100vw - 24px));max-height:60vh;overflow:auto;display:none;grid-template-columns:repeat(3,1fr);gap:6px;padding:8px;border-radius:12px;background:var(--bar);border:1px solid var(--line);color:var(--text)';
  document.body.append(box); document.querySelector('[data-undo]').after(btn);
  const items = () => [
    ...LS.objects.map((o, i) => ({ name: (o.veh || o.kind) + ' ' + (i + 1), on: LS.selected === o, b: o.body.bounds, pick: () => LS.select(o), edit: () => { LS.select(o); LS.panel.toggle(true); }, del: () => { (o.riders || []).slice().forEach(n => LS.vehicles.exit(n)); LS.model.remove(o); }, paint: c => { const r = LS.renderer, keep = r.ctx, h = o.hidden; r.ctx = c; o.hidden = false; r.drawObject(o); if (o.veh) LS.vehicles.draw(c, [o], true); o.hidden = h; r.ctx = keep; } })),
    ...LS.npc.list.map((n, i) => ({ name: n.name || 'Person ' + (i + 1), on: LS.npc.selected === n, b: n.body.bounds, pick: () => LS.selectPerson(n), edit: () => { LS.selectPerson(n); LS.panel.toggle(true); }, del: () => LS.npc.remove(n), paint: c => LS.npc.draw(c, !!n.inside) })),
    ...LS.buildings.list.map((q, i) => { const e = LS.buildings.bounds(q); return { name: (q.t || 'Building') + ' ' + (i + 1), on: LS.buildings.cur === q, b: { min: { x: e.l, y: e.t }, max: { x: e.r, y: 0 } }, pick: () => { LS.select(null); LS.buildings.cur = q; }, edit: () => LS.builder('building', q), del: () => LS.buildings.remove(q), paint: c => { LS.buildings.back(c, q); LS.buildings.front(c, q); } }; }),
    ...LS.nature.plants.map((p, i) => { const h = p.h * p.g, y = T.y(p.x); return { name: p.stem + ' ' + (i + 1), on: LS.nature.sel === p, b: { min: { x: p.x - h * .5, y: y - h * 1.2 }, max: { x: p.x + h * .5, y } }, pick: () => { LS.select(null); LS.nature.sel = p; }, edit: () => { const h = +prompt('Height (current ' + Math.round(p.h) + ')', Math.round(p.h)); if (h) p.h = Math.max(10, Math.min(2000, h)); }, del: () => LS.nature.remove(p), paint: c => { c.translate(p.x, y); LS.nature.drawPlant(c, p); } }; })];
  const show = () => {
    const list = items(), cur = list.find(q => q.on); box.innerHTML = '';
    const head = document.createElement('strong'); head.style.gridColumn = '1/-1'; head.textContent = cur ? 'Selected: ' + cur.name : list.length ? 'Nothing selected. Tap one below.' : 'No objects yet. Add one from the toolbar.'; box.append(head);
    if (cur) {
      const act = (label, fn) => { const a = document.createElement('button'); a.className = 'btn'; a.textContent = label; a.onclick = fn; box.append(a); };
      act('Edit', () => { box.style.display = 'none'; cur.edit(); });
      act('Delete', () => { cur.del(); show(); });
    }
    for (const q of list) {
      const el = document.createElement('button'), cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = 72; cv.style.width = '100%';
      const w = q.b.max.x - q.b.min.x, h = q.b.max.y - q.b.min.y, k = Math.min(1.5, 60 / Math.max(w, h, 1));
      c.translate(36, 36); c.scale(k, k); c.translate(-(q.b.min.x + w / 2), -(q.b.min.y + h / 2)); try { q.paint(c); } catch (e) {}
      el.style.cssText = 'background:#fff;color:#0a1b3d;border-radius:8px;font-size:11px;padding:2px;border:3px solid ' + (q.on ? '#1f5bff' : 'transparent'); el.append(cv, q.name);
      el.onclick = () => { q.pick(); LS.camera.free = true; LS.camera.x = q.b.min.x + w / 2; LS.camera.y = q.b.min.y + h / 2; show(); }; box.append(el);
    }
  };
  btn.onclick = () => { const open = box.style.display === 'none'; box.style.display = open ? 'grid' : 'none'; if (open) show(); };
})();