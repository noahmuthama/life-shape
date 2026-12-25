// A building is a list of shapes with roles. Exterior: wall, window, door, roof, feature. Interior: floor, wall, stairs, furniture.
(function () {
  const P = (role, x, y, w, h, c, inside, k) => ({ role, k: k || 'rect', x, y, w, h, r: 0, c, in: !!inside, flip: false });
  const box = p => ({ l: p.x - p.w / 2, r: p.x + p.w / 2, t: p.y - p.h / 2, b: p.y + p.h / 2 });
  const B = LS.buildings = {
    list: [], cur: null, types: { house: 'House', office: 'Office', factory: 'Factory', custom: 'Build your own' },
    preset(t, width, floors, color) {   // a starting point: every shape can be edited afterwards
      const w = width || 320, f = floors || 2, H = f * 100, a = [P('wall', 0, -H / 2, w, H, color || '#5b8cff'), P('door', -w / 2 + 40, -36, 40, 72, '#7a4a21')];
      for (let i = 0; i < f; i++) for (let x = -w / 2 + 110; x < w / 2 - 30; x += 75) a.push(P('window', x, -i * 100 - 55, 42, t === 'office' ? 60 : 42, '#bfe0ff'));
      for (let i = 1; i < f; i++) { const dir = i % 2; a.push(P('floor', dir ? -70 : 70, -i * 100 + 5, w - 140, 10, '#8b93a3', true), Object.assign(P('stairs', dir ? w / 2 - 75 : 75 - w / 2, -i * 100 + 50, 130, 100, '#8b93a3', true), { flip: !!dir })); }
      if (t === 'house') a.push(P('roof', 0, -H - 35, w + 30, 70, '#e8453c', false, 'tri')); else if (t === 'factory') a.push(P('roof', w / 2 - 50, -H - 40, 30, 80, '#8b93a3')); else a.push(P('roof', 0, -H - 7, w + 16, 14, '#0a1b3d'));
      return a;
    },
    clean(b) { const parts = b.parts && b.parts.length ? b.parts : this.preset(b.t, LS.utils.clamp(+b.width || 320, 200, 1600), LS.utils.clamp(Math.round(+b.floors) || 2, 1, 10), /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : undefined); return { x: +b.x || 0, cars: ['over', 'solid'].includes(b.cars) ? b.cars : 'pass', parts: LS.parts.clean(parts), open: !!b.open }; },
    bounds(b) { let a = b.parts.filter(p => p.role === 'wall' && !p.in); if (!a.length) a = b.parts; const q = a.map(box); return { l: b.x + Math.min(...q.map(v => v.l)), r: b.x + Math.max(...q.map(v => v.r)), t: Math.min(0, ...q.map(v => v.t)) }; },
    at(w) { return this.list.slice().reverse().find(b => { const e = this.bounds(b); return w.x > e.l && w.x < e.r && w.y < 0 && w.y > e.t - 40; }); },
    of(n) { return n.home && this.list.includes(n.home) ? n.home : this.at({ x: n.body.position.x, y: -5 }); },
    doorAt(n) { const b = this.of(n); if (!b) return null; const q = n.body, d = b.parts.find(p => p.role === 'door' && Math.abs(b.x + p.x - q.position.x) < p.w / 2 + 14 && q.bounds.max.y > p.y - p.h / 2 && q.bounds.max.y < p.y + p.h / 2 + 14); return d ? { b, d } : null; },
    use(n) { const h = this.doorAt(n); if (h && !n.going) n.going = { b: h.b, d: h.d, t: 0 }; },
    add(t, o, x) {
      const b = this.clean({ x, t, width: o.width, floors: o.floors, color: o.color, parts: o.parts }); this.list.push(this.cur = b);
      for (const p of b.parts.filter(p => p.in && p.role === 'furniture')) {   // furniture is real and movable
        const m = LS.shapes.add(p.k === 'circle' ? 'circle' : 'rect', x + p.x, p.y); m.color = p.c;
        if (p.k === 'circle') m.r = p.w / 2; else m.verts = LS.parts.points(Object.assign({}, p, { x: 0, y: 0 }));
        LS.shapes.rebuild(m); Matter.Body.setPosition(m.body, { x: x + p.x, y: p.y - 1 }); Matter.Body.setVelocity(m.body, { x: 0, y: 0 }); }
      b.parts = b.parts.filter(p => !(p.in && p.role === 'furniture')); return b;
    },
    remove(b) { LS.npc.list.forEach(n => { if (n.home === b) { n.inside = false; n.home = null; } }); this.list.splice(this.list.indexOf(b), 1); if (this.cur === b) this.cur = null; },
    holds(o) { if (o.veh) return false; const q = o.body.bounds; return this.list.some(b => { const e = this.bounds(b); return q.min.x > e.l - 2 && q.max.x < e.r + 2 && q.min.y > e.t - 2; }); },
    contents(b) { const e = this.bounds(b), inX = q => q.position.x > e.l && q.position.x < e.r; return LS.objects.filter(o => this.holds(o) && inX(o.body)).map(o => o.body).concat(LS.npc.list.filter(n => n.inside && inX(n.body)).map(n => n.body)); },
    move(b, dx, items) { b.x += dx; for (const q of items) Matter.Body.setPosition(q, { x: q.position.x + dx, y: q.position.y }); },
    step() {
      const M = Matter.Body;
      for (const b of this.list) {
        if (b.openT > 0) b.openT--;
        for (const o of LS.objects) { const q = o.body; if (q.isStatic || q.velocity.y < 0) continue;   // furniture rests on upper floors
          for (const p of b.parts) if (p.role === 'floor') { const e = box(p), under = q.bounds.max.y - e.t; if (q.position.x > b.x + e.l && q.position.x < b.x + e.r && under > 0 && under < 16) { M.setPosition(q, { x: q.position.x, y: q.position.y - under }); M.setVelocity(q, { x: q.velocity.x * .8, y: 0 }); } } }
      }
      for (const n of LS.npc.list) {
        if (n.ride) continue; const q = n.body, half = (q.bounds.max.y - q.bounds.min.y) / 2, g = n.going;
        if (g) { g.b.openT = 20; M.setVelocity(q, { x: 0, y: q.velocity.y }); if (++g.t === 25) { n.inside = !n.inside; n.home = n.inside ? g.b : null; n.iy = q.position.y + half; n.vy = 0; } if (g.t > 40) n.going = null; }
        if (!n.inside) continue; const b = this.of(n); if (!b) { n.inside = false; continue; } n.home = b;
        const e = this.bounds(b), r = (q.bounds.max.x - q.bounds.min.x) / 2; let x = LS.utils.clamp(q.position.x, e.l + r, e.r - r), feet = n.iy === undefined ? q.position.y + half : n.iy;
        for (const p of b.parts) if (p.in && p.role === 'wall') { const w = box(p); if (feet > w.t + 4 && feet - 2 * half < w.b && x + r > b.x + w.l && x - r < b.x + w.r) x = q.position.x < b.x + p.x ? b.x + w.l - r : b.x + w.r + r; }
        const pad = n === LS.npc.selected ? LS.pad : {};
        let floor = 0, stair = null, step = null;
        for (const p of b.parts) { const s = box(p), lx = x - b.x; if (lx < s.l || lx > s.r) continue;
          if (p.role === 'stairs') { const u = (lx - s.l) / (s.r - s.l), y = s.b - (p.flip ? 1 - u : u) * (s.b - s.t);
            if (Math.abs(y - feet) < (n.stair === p ? 40 : 18) && !(pad.d && y < feet - 1)) { stair = y; step = p; } }   // holding down: don't start climbing
          if (p.role === 'floor' && s.t >= feet - 8 && s.t < floor) floor = s.t; }
        const goal = stair !== null ? stair : floor, kept = step && n.stair === step;
        n.vy = (n.vy || 0) + .55; if (pad.u && n.ground && n.vy >= 0) n.vy = -8;
        feet += n.vy; n.ground = false;
        if (n.vy >= 0 && (feet >= goal || (stair !== null && goal - feet < (kept ? 40 : 14)))) { feet = goal; n.vy = 0; n.ground = true; }
        n.stair = n.ground ? step : null;
        n.iy = feet; M.setPosition(q, { x, y: feet - half }); M.setVelocity(q, { x: q.velocity.x, y: 0 });
      }
    },
    back(ctx, b) {
      const e = this.bounds(b); ctx.fillStyle = '#eef2f8'; ctx.fillRect(e.l, e.t, e.r - e.l, -e.t); ctx.save(); ctx.translate(b.x, 0);
      for (const p of b.parts) if (p.in) { if (p.role !== 'stairs') { LS.parts.draw(ctx, p); continue; }
        const s = box(p), W = p.w, H = p.h, n = Math.max(3, Math.round(H / 12)); ctx.fillStyle = p.c; for (let i = 0; i < n; i++) { const h = (i + 1) * H / n, x = p.flip ? s.r - (i + 1) * W / n : s.l + i * W / n; ctx.fillRect(x, s.b - h, W / n + .5, 5); } }
      ctx.restore();
    },
    front(ctx, b) {
      const out = b.parts.filter(p => !p.in); ctx.save(); ctx.translate(b.x, 0);
      const holes = out.filter(p => p.role === 'window' || (p.role === 'door' && b.openT > 0));
      if (!b.open) {
        ctx.save(); for (const h of holes) { ctx.beginPath(); ctx.rect(-1e5, -1e5, 2e5, 2e5); LS.parts.path(ctx, h); ctx.clip('evenodd'); }
        out.filter(p => p.role !== 'window' && p.role !== 'door').forEach(p => LS.parts.draw(ctx, p)); ctx.restore();
        for (const p of out) { if (p.role === 'window') { ctx.globalAlpha = .28; LS.parts.draw(ctx, p); ctx.globalAlpha = 1; ctx.strokeStyle = '#0a1b3d'; ctx.lineWidth = 3; ctx.beginPath(); LS.parts.path(ctx, p); ctx.stroke(); } }
      }
      for (const p of out) if (p.role === 'door') { LS.parts.draw(ctx, b.openT > 0 ? Object.assign({}, p, { x: p.x - p.w * .4, w: p.w * .2 }) : p); ctx.strokeStyle = '#0a1b3d'; ctx.lineWidth = 2; ctx.beginPath(); LS.parts.path(ctx, p); ctx.stroke(); }
      ctx.restore();
    },
    preview(ctx, t, o) {
      const b = this.clean({ t, width: o.width, floors: o.floors, color: o.color }), e = this.bounds(b), S = Math.min(320 / (e.r - e.l + 60), 175 / (-e.t + 90));
      ctx.setTransform(S, 0, 0, S, 180, 200); this.back(ctx, b); this.front(ctx, b); ctx.fillStyle = '#000'; ctx.fillRect(-180 / S, 0, 360 / S, 3 / S);
    }
  };
  const ui = document.createElement('div'); ui.id = 'bbox';
  ui.innerHTML = '<button class="btn"></button><button class="btn"></button><button class="btn">Edit building</button><button class="btn">Delete building</button><button class="btn"></button>'; document.body.appendChild(ui);
  const [go, wall, edit, del, cars] = ui.children, names = { pass: 'Cars: drive past', over: 'Cars: drive over', solid: 'Cars: stop at wall' };
  cars.onclick = () => { const b = B.cur, k = Object.keys(names); if (b) { b.cars = k[(k.indexOf(b.cars) + 1) % k.length]; cars.textContent = names[b.cars]; } };
  go.onclick = () => { const n = LS.npc.selected; if (n) B.use(n); };
  wall.onclick = () => { if (B.cur) B.cur.open = !B.cur.open; };
  edit.onclick = () => { if (B.cur) LS.builder('building', B.cur); };
  del.onclick = () => { if (B.cur && confirm('Delete this building?')) B.remove(B.cur); };
  setInterval(() => {
    const n = LS.npc.selected, door = n && B.doorAt(n); if (door) B.cur = door.b; if (!B.list.includes(B.cur)) B.cur = null;
    go.style.display = door ? '' : 'none'; go.textContent = n && n.inside ? 'Go outside' : 'Go inside';
    if (B.cur) cars.textContent = names[B.cur.cars]; [wall, edit, del, cars].forEach(e => e.style.display = B.cur ? '' : 'none'); wall.textContent = B.cur && B.cur.open ? 'Show outside' : 'See inside';
  }, 160);
})();
