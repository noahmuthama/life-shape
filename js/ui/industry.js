// Hand tools, shaft lift, tunnel trolley, minerals and factory.
(function () {
  const T = LS.terrain, M = Matter, K = ['iron', 'copper', 'crystal'], COL = { iron: '#c9d1e0', copper: '#e07b39', crystal: '#7ee8fa' };
  const fresh = () => ({ mined: [], ore: [], lifts: [], carts: [], factories: [], basket: [], dropped: [], held: [], stock: { iron: 0, copper: 0, crystal: 0 }, pumps: [], belts: [] });
  let W = fresh(), mined = new Set(), making = null;
  LS.works = () => W;
  const say = t => alert(t), who = () => LS.npc.selected, feet = n => n.body.bounds.max.y, px = n => n.body.position.x;
  const here = () => who() ? px(who()) + who().facing * 60 : LS.camera.toWorld(LS.camera.W / 2, LS.camera.H / 2).x;
  const list = o => K.filter(k => o[k]).map(k => o[k] + ' ' + k).join(', ') || 'nothing';
  const move = (from, to) => K.forEach(k => { to[k] = (to[k] || 0) + (from[k] || 0); from[k] = 0; });
  const ripeNear = n => LS.nature.plants.find(p => LS.nature.ripe(p) && Math.abs(p.x - px(n)) < 50);
  // mineral seams: wavy layers at set depths, in patches with plain soil between them
  const DEPTH = [190, 340, 500], CW = 30;
  const seam = (i, n) => { const v = Math.sin(i * .17 + n * 2.1) + Math.sin(i * .071 + n * 5.3); if (v < .5) return null; const x = i * CW;
    return { x, y: DEPTH[n] + 34 * Math.sin(x / 260 + n * 2) + 12 * Math.sin(x / 83 + n), h: 4 + Math.min(1, v - .5) * 11, id: 's' + n + ',' + i }; };

  const tools = {
    shovel(n) { T.drill(px(n) + n.facing * 24, 18); T.dirty = true; },
    pickaxe(n) { const x = px(n) + n.facing * 26, was = T.vol(); T.hole(x, feet(n) - 14, 26); T.build(); T.soil(x, T.vol() - was, [px(n) - n.facing * 45]); },
    bucket(n) { const x = px(n) + n.facing * 40, before = T.tank; T.collect({ x, y: feet(n) - 10 }); if (T.tank === before) say('Stand next to water to fill the bucket.'); },
    axe(n) { const P = LS.nature.plants, p = P.find(q => Math.abs(q.x - px(n)) < 50); if (p) P.splice(P.indexOf(p), 1); else say('Stand next to a plant.'); },
    hammer(n) {
      const J = LS.joints, d = o => Math.hypot(o.body.position.x - px(n), o.body.position.y - n.body.position.y);
      const near = LS.objects.filter(o => !o.veh && !o.hidden && d(o) < 160).sort((a, b) => d(a) - d(b)), a = near[0];
      const b = a && near.find(o => o !== a && !J.group(a).includes(o) && Matter.Collision.collides(a.body, o.body));
      if (!b) return say('Stand next to two shapes that touch.');
      const at = { x: (a.body.position.x + b.body.position.x) / 2, y: (a.body.position.y + b.body.position.y) / 2 };
      J.attach(b, J.local(b, at), a, at, true);
    },
    basket(n) { const p = LS.nature.plants.find(q => LS.nature.ripe(q) && Math.abs(q.x - px(n)) < 90); if (!p) return say('Stand next to ripe fruit.'); while (p.n > 0 && W.basket.length < 60) { p.n--; W.basket.push(p.fruit || '#e8453c'); } }
  };
  const eat = LS.nature.eat;
  const eatStored = n => { if (!W.basket.length) return; W.basket.pop(); n.health = Math.min(100, n.health + 12); n.act = { k: 'eat', el: 0, ms: 1600 }; };
  LS.nature.eat = function (n) { return n.tool === 'basket' && W.basket.length ? eatStored(n) : eat.call(this, n); };

  const C = LS.toolbar.cats;
  C.hand = { label: 'Tools', icon: '<path d="M14 6l4-3 3 3-3 4zM15 9L4 20"/>', items: Object.keys(tools).map(k => ['kit', k, () => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); c.translate(22, 34); toolArt(c, k);
    return '<img alt="" width="56" height="56" style="display:block;background:#fff;border-radius:6px" src="' + cv.toDataURL() + '">' + k[0].toUpperCase() + k.slice(1); }]) };
  const KINDS = { lift: ['lifts', 'Lift'], cart: ['carts', 'Tunnel trolley'], factory: ['factories', 'Factory'], pump: ['pumps', 'Water pump'], belt: ['belts', 'Conveyor belt'], tool: ['dropped', 'Tool'] };
  const preview = (k, label) => () => { const cv = document.createElement('canvas'); cv.width = 110; cv.height = 70; const c = cv.getContext('2d'), z = { lift: .42, factory: .42, pump: .28, belt: .42, cart: 1.2 }[k];
    c.translate(k === 'pump' ? 12 : k === 'belt' ? 5 : 55, 66); c.scale(z, z); art(c, k, { x: 0, y: 0, top: 0, dir: 1, load: {} }); return '<img alt="" width="110" height="70" style="display:block;background:#fff;border-radius:6px" src="' + cv.toDataURL() + '">' + label; };
  C.works = { label: 'Mining', icon: '<path d="M3 21V11l6 4v-4l6 4V4h5v17z"/>', items: Object.entries(KINDS).filter(([k]) => k !== 'tool').map(([k, [, l]]) => ['kit', k, preview(k, l)]).concat([['kit', 'orders', 'Factory orders']]) };
  const { select, hand, works, ...others } = C; LS.toolbar.cats = { select, hand, works, ...others };

  // placed machines: tap to select, drag to move, then edit, duplicate or delete
  let sel = null, drag = false;
  const depth = q => q.depth || 300;
  const riding = new WeakMap();   // trolley -> the rail it is on (not saved)
  const start = c => { if (!c.on && !LS.rail.find(c)) return say('Draw a rail first (Rail \u2192 Draw rail), then put the trolley on it.'); c.on = !c.on; };
  const moveTo = (q, k, x, y) => { q.x = x; q.y = y; if (k === 'lift') q.top = q.to = y; };
  const drop1 = (q, k) => { q.held = false; if (k === 'lift') q.fall = true; };
  const handle = (q, k) => k === 'lift' ? { x: q.x, y: q.top + depth(q) } : null;
  const setRail = (q, v) => { q.depth = Math.max(60, v); q.to = Math.min(q.to, q.top + q.depth); };   // lift shaft length
  const boxOf = (q, k) => { const z = q.s || 1; if (k === 'tool') return [q.x - 30 * z, q.y - 50 * z, q.x + 30 * z, q.y + 6]; if (k === 'lift') return [q.x - 40 * z, q.y - 75, q.x + 40 * z, q.y + 12]; if (k === 'factory') { const y = q.y; return [q.x - 80 * z, y - 150 * z, q.x + 80 * z, y]; }
    if (k === 'belt') { const e = q.x + q.dir * 240 * z; return [Math.min(q.x, e), q.y - 16, Math.max(q.x, e), q.y + 14]; } return [q.x - 36 * z, q.y - (k === 'pump' ? 80 : 40) * z, q.x + 36 * z, q.y + 8]; };
  const place = (k, x, n) => { const q = { x, y: n ? feet(n) : T.y(x), dir: n ? n.facing : 1, on: false, load: {} }; if (k === 'lift') q.top = q.y = q.to = T.y(x); if (k === 'factory') q.y = T.y(x); W[KINDS[k][0]].push(q); choose({ q, k }); };
  const bar = document.createElement('div'); bar.style.cssText = 'position:fixed;left:50%;top:96px;transform:translateX(-50%);z-index:46;display:none;gap:6px;flex-wrap:wrap;justify-content:center;width:max-content;max-width:94vw;padding:6px;border-radius:10px;background:var(--bar);border:1px solid var(--line);color:var(--text)';
  const name = document.createElement('strong'), tint = document.createElement('input'); tint.type = 'color'; tint.value = '#f5b700'; tint.setAttribute('aria-label', 'Colour'); tint.oninput = () => { if (sel) sel.q.color = tint.value; };
  bar.append(name, tint);
  const bb = (label, fn) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = label; b.onclick = () => sel && fn(sel.q, sel.k); bar.append(b); return b; };
  const duplicate = () => { const q = JSON.parse(JSON.stringify(sel.q)); q.load = {}; moveTo(q, sel.k, q.x + 110 * (q.s || 1), sel.k === 'lift' ? q.top : q.y); drop1(q, sel.k); W[KINDS[sel.k][0]].push(q); choose({ q, k: sel.k }); };
  const go = bb('Start', q => { start(q); choose(sel); });
  bb('Flip', q => q.dir = -(q.dir || 1)); bb('Bigger', q => q.s = Math.min(3, (q.s || 1) * 1.25)); bb('Smaller', q => q.s = Math.max(.5, (q.s || 1) / 1.25));
  bb('Duplicate', duplicate); bb('Delete', (q, k) => { const L = W[KINDS[k][0]]; L.splice(L.indexOf(q), 1); choose(null); }); bb('Done', () => choose(null));
  const only = [[bb('Up', q => q.to = q.top), 'lift'], [bb('Down', q => q.to = q.top + depth(q)), 'lift'], [bb('Rail +', q => setRail(q, depth(q) + 100)), 'lift'], [bb('Rail \u2212', q => setRail(q, depth(q) - 100)), 'lift'],
    [bb('Give to person', q => { const n = LS.npc.list.filter(p => !p.ride).sort((a, b) => Math.abs(px(a) - q.x) - Math.abs(px(b) - q.x))[0]; if (!n) return say('Add a person first.'); drop(n); n.tool = q.t; W.dropped.splice(W.dropped.indexOf(q), 1); choose(null); }), 'tool']];
  function choose(v) { sel = v; panel.hidden = !(v && v.k === 'factory'); bar.style.display = v ? 'flex' : 'none'; if (!v) return; name.textContent = v.k === 'tool' ? v.q.t : KINDS[v.k][1]; tint.style.display = v.k === 'tool' ? 'none' : ''; only.forEach(([b, ks]) => b.style.display = ks.includes(v.k) ? '' : 'none'); go.style.display = v.k === 'cart' ? '' : 'none'; go.textContent = v.q.on ? 'Stop' : 'Start'; }
  document.body.append(bar);
  const cv = document.getElementById('world'), at = e => { const r = cv.getBoundingClientRect(); return LS.camera.toWorld(e.clientX - r.left, e.clientY - r.top); };
  cv.addEventListener('pointerdown', e => {
    if (LS.railMode || LS.input.tool !== 'select' || LS.nature.placing) return; const p = at(e);
    const begin = v => { e.stopImmediatePropagation(); cv.setPointerCapture(e.pointerId); LS.select(null); choose(v); };
    if (sel) { const h = handle(sel.q, sel.k); if (h && Math.hypot(p.x - h.x, p.y - h.y) < 24) { e.stopImmediatePropagation(); cv.setPointerCapture(e.pointerId); drag = { rail: true }; return; } }
    const hit = M.Query.point(LS.npc.bodies().concat(LS.objects.map(o => o.body)), p).length;
    for (const k of ['tool', 'cart', 'pump', 'belt', 'lift', 'factory']) { if (hit && k !== 'tool') break; for (const q of [...W[KINDS[k][0]]].reverse()) { const [a, b, c, d] = boxOf(q, k);
      if (p.x >= a && p.x <= c && p.y >= b && p.y <= d) { begin({ q, k }); drag = { dx: q.x - p.x, dy: (k === 'lift' ? q.top : q.y) - p.y }; return; } } }
    choose(null);
  }, true);
  cv.addEventListener('pointermove', e => { if (!drag || !sel) return; e.stopImmediatePropagation(); const p = at(e), { q, k } = sel; if (drag.rail) return setRail(q, p.y - q.top); q.held = true; moveTo(q, k, p.x + drag.dx, p.y + drag.dy); }, true);
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { if (drag && sel && sel.q.held) drop1(sel.q, sel.k); drag = false; }, true));
  const dup = LS.duplicate; LS.duplicate = () => sel ? duplicate() : dup();
  document.getElementById('fly').addEventListener('click', e => {
    const b = e.target.closest('[data-t=kit]'); if (!b) return; const v = b.dataset.v, n = who(), x = here();
    if (tools[v]) { if (!n) return say('Tap a person first.'); if (n.tool !== v) { drop(n); n.tool = v; } }
    else if (KINDS[v]) place(v, x, n);
    else if (!W.factories.length) say('Place a factory first.'); else panel.hidden = !panel.hidden;
    if (!tools[v] || n) LS.toolbar.toggle(LS.toolbar.open);
  });

  const nearTool = n => [...W.dropped].reverse().find(d => Math.abs(d.x - px(n)) < 55 && Math.abs(d.y - feet(n)) < 60);
  const drop = n => { if (!n.tool) return; W.dropped.push({ t: n.tool, x: px(n) + n.facing * 28, y: feet(n) - 4 }); n.tool = null; };
  const pickUp = n => { const d = nearTool(n); if (!d) return; W.dropped.splice(W.dropped.indexOf(d), 1); drop(n); n.tool = d.t; };

  // buttons for the selected person
  const acts = document.getElementById('acts'), btn = fn => { const b = document.createElement('button'); b.className = 'btn hidden'; b.onclick = () => who() && fn(who()); acts.append(b); return b; };
  const nearLift = n => W.lifts.find(l => Math.abs(l.x - px(n)) < 80), nearCart = n => W.carts.find(c => Math.abs(c.x - px(n)) < 60 && Math.abs(c.y - feet(n)) < 60);
  const use = btn(n => { n.used = performance.now(); tools[n.tool](n); }), pourBtn = btn(n => T.pour({ x: px(n) + n.facing * 40, y: feet(n) - 40 })), eatBtn = btn(eatStored), dropBtn = btn(drop), pickBtn = btn(pickUp), cartBtn = btn(n => { const c = nearCart(n); if (c) start(c); });
  const liftBtn = btn(n => { const l = nearLift(n); if (!l) return; const low = l.top + depth(l);
    if (Math.abs(px(n) - l.x) < 30 && Math.abs(feet(n) - l.y) < 20) l.to = l.y > l.top + 10 ? l.top : low; else l.to = feet(n) > l.top + 40 ? low : l.top; });
  const panel = document.createElement('div'); panel.hidden = true; panel.style.cssText = 'position:fixed;right:10px;top:96px;z-index:45;padding:10px;border-radius:10px;background:var(--bar);border:1px solid var(--line);color:var(--text)';
  const COST = { bicycle: { iron: 2 }, car: { iron: 4, copper: 1 }, collector: { iron: 5, copper: 2 }, drill: { iron: 5, crystal: 2 }, press: { iron: 6, copper: 2 }, bulldozer: { iron: 6 }, crane: { iron: 5, copper: 2 }, harvester: { iron: 4, copper: 2 }, dumper: { iron: 7, copper: 1 }, plane: { iron: 6, copper: 3, crystal: 2 } };
  const stock = document.createElement('p'); panel.append(stock); const haul = document.createElement('button'); haul.className = 'btn'; haul.textContent = 'Haul surface ore here'; haul.onclick = () => { W.ore = W.ore.filter(o => { if (o.y > T.y(o.x) + 20 || o.y < T.y(o.x) - 60) return true; W.stock[o.k]++; return false; }); }; panel.append(haul); document.body.append(panel);
  for (const [v, cost] of Object.entries(COST)) { if (!LS.vehicles.types[v]) continue; const b = document.createElement('button'); b.className = 'btn'; b.style.display = 'block'; b.textContent = v + ': ' + list(cost);
    b.onclick = () => { if (making) return say('The factory is busy.'); if (K.some(k => (cost[k] || 0) > W.stock[k])) return say('Needs ' + list(cost) + '. Stock: ' + list(W.stock) + '. Mine more with a pickaxe or drill.'); K.forEach(k => W.stock[k] -= cost[k] || 0); making = { v, t: 0 }; }; panel.append(b); }
  setInterval(() => { const n = who(), show = (b, on, text) => { b.classList.toggle('hidden', !on); if (on) b.textContent = text; };
    show(use, n && n.tool, n && ({ bucket: 'Fill bucket', basket: 'Pick fruit' }[n.tool] || 'Use ' + n.tool));
    show(pourBtn, n && n.tool === 'bucket' && T.tank, 'Pour bucket (' + Math.round(T.tank) + ')'); show(dropBtn, n && n.tool && !n.ride, n && 'Drop ' + n.tool); const d = n && !n.ride && nearTool(n); show(pickBtn, d, d && 'Pick up ' + d.t);
    show(eatBtn, n && n.tool === 'basket' && W.basket.length, 'Eat from basket (' + W.basket.length + ')');
    const l = n && nearLift(n); show(liftBtn, l, l && (l.y > l.top + 10 ? 'Lift up' : 'Lift down'));
    const c = n && nearCart(n); show(cartBtn, c, c && (c.on ? 'Stop trolley' : 'Start trolley'));
    stock.textContent = 'Stock: ' + list(W.stock) + (making ? ' (building ' + making.v + ')' : ''); if (!W.factories.length) panel.hidden = true; }, 200);

  const step = LS.physics.step;
  LS.physics.step = function (dt) {
    step.call(this, dt); if (this.paused) return;
    machines();
    const nearF = (x, y, r, h) => W.factories.some(q => Math.abs(x - q.x) < r && Math.abs(y - q.y) < h), F = W.factories[0];
    tickL++;
    for (const [k, [name]] of Object.entries(KINDS)) if (k !== 'lift' && k !== 'cart') for (const q of W[name]) if (!q.held) q.y = Math.min(q.y + 6, T.floor(q.x, q.y - 10));
    for (const l of W.lifts) { if (l.held) continue;
      if (l.fall) { const g = T.floor(l.x, l.top - 10); l.top = l.y = l.to = Math.min(l.top + 6, g); l.fall = l.top < g; continue; }
      const d = Math.max(-1.6, Math.min(1.6, l.to - l.y)); l.y += d;
      if (d > 0) { const was = T.vol(), w = 44 * (l.s || 1); for (let i = Math.ceil((l.x - w) / 8); i * 8 <= l.x + w; i++) T.carve(i, l.top - 4, l.y + 2);
        l.spoil = (l.spoil || 0) + T.vol() - was; if (l.spoil > 2500) { T.soil(l.x, l.spoil, [l.x - 140]); l.spoil = 0; } if (tickL % 6 === 0 || l.y === l.to) T.build(); }
      const load = l.load || (l.load = {});
      if (l.y > l.top + 20) { W.ore = W.ore.filter(o => { if (Math.abs(o.x - l.x) > 50 || Math.abs(o.y - l.y) > 40) return true; load[o.k] = (load[o.k] || 0) + 1; return false; });
        for (const c of W.carts) if (Math.abs(c.x - l.x) < 70 && Math.abs(c.y - l.y) < 40) move(c.load, load); }
      else if (l.y <= l.top + 1) K.forEach(k => { for (; load[k] > 0; load[k]--) W.ore.push({ k, x: l.x + 70 + Math.random() * 40, y: l.top - 12 }); });
      for (const n of LS.npc.list) if (!n.ride && Math.abs(px(n) - l.x) < 30 * (l.s || 1) && feet(n) > l.y - (d > 0 ? 8 : 1) && feet(n) < l.y + 20 && !(n === who() && LS.pad.u)) {
        M.Body.translate(n.body, { x: 0, y: l.y - feet(n) }); M.Body.setVelocity(n.body, { x: n.body.velocity.x, y: 0 }); n.ground = true; } }
    for (const o of W.ore) o.y = Math.min(o.y + 4, T.floor(o.x, o.y - 8) - 4);
    for (const c of W.carts) { if (c.held) { riding.delete(c); continue; }
      let r = riding.get(c);
      if (!r || !W.tracks.includes(r.t) || Math.hypot(LS.rail.at(r.t, r.s).x - c.x, LS.rail.at(r.t, r.s).y + 4 - c.y) > 6) r = LS.rail.find(c);
      if (!r) { riding.delete(c); c.y = Math.min(c.y + 6, T.floor(c.x, c.y - 10)); }   // no rail: rest on the floor
      else { riding.set(c, r);
        if (c.on) { const L = LS.rail.len(r.t), flip = LS.rail.at(r.t, L).x < LS.rail.at(r.t, 0).x ? -1 : 1, s = r.s + c.dir * flip * 1.4, n = LS.rail.at(r.t, Math.max(0, Math.min(L, s)));
          if (s < 0 || s > L || T.solid(n.x, n.y - 12)) c.dir *= -1; else r.s = s; }
        const p = LS.rail.at(r.t, r.s); c.x = p.x; c.y = p.y + 4; }
      W.ore = W.ore.filter(o => { if (Math.hypot(o.x - c.x, o.y - c.y) > 34) return true; c.load[o.k] = (c.load[o.k] || 0) + 1; return false; });
      if (nearF(c.x, c.y, 130, 40)) move(c.load, W.stock); }
    for (const n of LS.npc.list) { const bag = n.bag || (n.bag = {}), c = nearCart(n); if (c) move(c.load, bag);
      W.ore = W.ore.filter(o => { if (Math.hypot(o.x - px(n), o.y - feet(n)) > 30) return true; bag[o.k] = (bag[o.k] || 0) + 1; return false; });
      if (nearF(px(n), feet(n), 110, 50)) move(bag, W.stock); }
    if (W.factories.length) W.ore = W.ore.filter(o => { if (!nearF(o.x, o.y, 600, 140)) return true; W.stock[o.k]++; return false; });
    if (making && F && (making.t += dt) > 4000) { const cam = LS.camera, x = cam.x; cam.x = F.x + 240; LS.vehicles.add(making.v); cam.x = x; making = null; }
  };

  // machines: the driven vehicle, then pumps and belts
  let tick = 0, tickL = 0;
  const machines = () => {
    tick++;
    const o = LS.vehicles.active(), pad = LS.pad, press = x => LS.objects.find(q => q.veh === 'press' && Math.abs(q.body.position.x - x) < 130);
    for (const c of LS.objects) if (c.veh === 'crane' && (c !== o || !pad.d)) { c.hook = null; if (c.mq) { drop1(c.mq.q, c.mq.k); c.mq = null; } }
    if (o && !o.body.isStatic) {
      const b = o.body, f = o.ex.dir || 1, x = b.position.x, y = b.position.y, moving = pad.r - pad.l;
      if (o.veh === 'bulldozer') {
        const bx = x + 92 * f;
        for (const g of T.grains) if ((g.x - bx) * f > -35 && (g.x - bx) * f < 10 && Math.abs(g.y - y - 20) < 70) { g.x = bx + 14 * f; g.rest = true; }
        if (pad.d) { const level = T.y(x - 40 * f); for (let k = Math.floor((bx - 24) / 8); k * 8 < bx + 24; k++) { const h = T.d[k] || 0; T.set(k, h + Math.max(-1.5, Math.min(1.5, level - h))); } }
      }
      if (o.veh === 'crane') {
        const hx = x + 110 * f;
        if (pad.d && !o.hook) o.hook = LS.objects.find(q => q !== o && !q.veh && !q.hidden && !q.body.isStatic && Math.abs(q.body.position.x - hx) < 70 && Math.abs(q.body.position.y - y) < 160) || null;
        const h = o.hook;
        if (h) { const p = h.body.position; M.Body.setPosition(h.body, { x: p.x + (hx - p.x) * .12, y: p.y + (y - 60 - p.y) * .08 }); M.Body.setVelocity(h.body, { x: 0, y: 0 }); }
      }
      if (o.veh === 'crane') { const hx = x + 110 * f;
        if (pad.d && !o.hook && !o.mq) for (const k of ['cart', 'pump', 'belt', 'factory', 'tool']) { const q = W[KINDS[k][0]].find(q => Math.abs(q.x - hx) < 80 && Math.abs(q.y - y) < 160); if (q) { o.mq = { q, k }; break; } }
        if (o.mq && pad.d) { const q = o.mq.q; q.held = true; moveTo(q, o.mq.k, q.x + (hx - q.x) * .12, q.y + (y - 40 - q.y) * .08); } }
      if (o.veh === 'harvester' && moving) {
        o.run = performance.now();
        const n = (o.riders || [])[0], p = tick % 20 === 0 && LS.nature.plants.find(q => LS.nature.ripe(q) && Math.abs(q.x - x - 90 * f) < 60);
        if (p && W.basket.length < 60) { p.n--; W.basket.push(p.fruit || '#e8453c'); }
      }
      if (o.veh === 'dumper') {
        const kg = o.ex.stock || 0, pr = press(x);
        if (!pad.d) T.grains = T.grains.filter(g => { if ((o.ex.stock || 0) >= 900 || !g.rest || Math.abs(g.x - x) > 100 || Math.abs(g.y - y - 20) > 50) return true; o.ex.stock = (o.ex.stock || 0) + g.v; return false; });
        else if (kg > 0) { const n = Math.min(kg, 4); o.ex.stock = kg - n; if (pr) pr.ex.stock = (pr.ex.stock || 0) + n; else if (tick % 4 === 0) T.soil(x - 100 * f, Math.min(kg, 16) * 200, [x - 150 * f]), o.ex.stock = Math.max(0, kg - 16); }
      }
    }
    if (tick % 30 === 0) for (const p of W.pumps) {
      const tank = T.tank; let got = 0; const near = [p.in]; for (let d = 0; d <= 480; d += 40) near.push(p.x - d, p.x + d);
      for (const ix of near) { if (ix === undefined || Math.abs(ix - p.x) > 480 || Math.abs(ix - p.out) <= 120) continue; T.collect({ x: ix, y: T.y(ix) - 10 }); got = T.tank - tank; if (got) { p.in = ix; if (ix !== p.x) p.dir = ix < p.x ? 1 : -1; p.run = performance.now(); break; } } T.tank = tank;
      if (got) p.out = p.x + p.dir * 300 * (p.s || 1);
      const ox = p.x + p.dir * 300 * (p.s || 1); for (let k = 0; k < got; k++) T.add(Math.round(ox / 8) + k % 7 - 3, Math.floor((T.y(ox) - 60) / 8));
    }
    for (const q of W.belts) {
      const on = (a, y) => (a - q.x) * q.dir >= 0 && (a - q.x) * q.dir < 240 * (q.s || 1) && Math.abs(y - q.y) < 40, end = q.x + q.dir * 240 * (q.s || 1), pr = press(end);
      T.grains = T.grains.filter(g => { if (!on(g.x, g.y)) return true; g.x += q.dir * 1.5; if (pr && !on(g.x, g.y)) { pr.ex.stock = (pr.ex.stock || 0) + g.v; return false; } return true; });
      for (const r of W.ore) if (on(r.x, r.y)) r.x += q.dir * 1.5;
    }
  };

  // nearest floor at x: tunnel bottoms or open ground, never one far above the rail (so it cannot jump to the surface)
  const railY = LS.railY = (x, y) => { let best = null; for (const f of [T.y(x), ...(T.v[Math.round(x / 8)] || []).map(q => q[1])]) if (f >= y - 40 && (best === null || Math.abs(f - y) < Math.abs(best - y))) best = f; return best === null ? y : best; };
  function art(ctx, k, q) {
    const z = q.s || 1;
    const box = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); ctx.lineWidth = 2; ctx.strokeStyle = '#000'; ctx.strokeRect(x, y, w, h); };
    const dot = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); };
    const line = (a, b, c, d, w) => { ctx.strokeStyle = '#000'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
    ctx.save(); ctx.strokeStyle = '#000';
    if (k === 'tool') { const flat = q.t !== 'basket' && q.t !== 'bucket'; ctx.translate(q.x, q.y - (flat ? 28 : 19) * z); ctx.scale(z * (q.dir || 1), z); if (flat) ctx.rotate(1.45); toolArt(ctx, q.t); }
    if (k === 'lift') { const w = 36 * z, t = q.top, end = t + depth(q); line(q.x - w, t, q.x - w, end, 3); line(q.x + w, t, q.x + w, end, 3); line(q.x - w, t, q.x - w, t - 110, 4); line(q.x + w, t, q.x + w, t - 110, 4); line(q.x - w - 4, t - 110, q.x + w + 4, t - 110, 4);
      line(q.x, t - 100, q.x, q.y - 70, 2); line(q.x, q.y - 70, q.x - 28 * z, q.y, 2); line(q.x, q.y - 70, q.x + 28 * z, q.y, 2); box(q.x - 30 * z, q.y, 60 * z, 6, q.color || '#f5b700'); dot(q.x, t - 108, 8, '#8b93a3'); let n = 0; K.forEach(o => { for (let i = 0; i < ((q.load || {})[o] || 0) && n < 6; i++, n++) dot(q.x - 18 + n * 7, q.y - 5, 4, COL[o]); }); }
    if (k === 'cart') {
      ctx.translate(q.x, q.y); ctx.scale(z * (q.dir || 1), z); line(-36, 0, 36, 0, 3); box(-24, -28, 48, 18, q.color || '#8b93a3'); box(18, -34, 6, 6, '#ffe27a');
      let n = 0; K.forEach(o => { for (let i = 0; i < (q.load[o] || 0) && n < 6; i++, n++) dot(-18 + n * 7, -30, 4, COL[o]); }); dot(-14, -6, 6, '#333'); dot(14, -6, 6, '#333'); }
    if (k === 'factory') { ctx.translate(q.x, q.y); ctx.scale(z, z); box(-80, -90, 160, 90, q.color || '#b5533c'); box(40, -150, 24, 60, '#777'); box(-20, -48, 40, 48, '#333'); ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Factory', 0, -66); }
    if (k === 'pump') { ctx.translate(q.x, q.y); const r = 300 * z * q.dir; line(0, -34, 0, -80, 5); line(0, -80, r, -80, 5); box(-14 * z, -34, 28 * z, 34, q.color || '#2f7bff'); if (q.in !== undefined) line(0, -10, q.in - q.x, T.y(q.in) - q.y - 6, 4);
      if (!(performance.now() - q.run < 900)) { ctx.fillStyle = '#c00'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('No water nearby', 0, -88); }
      if (performance.now() - q.run < 900) for (let n = 0; n < 6; n++) dot(r, -74 + (performance.now() / 6 + n * 14) % 74, 3, '#4ac8ff'); }
    if (k === 'belt') { const len = 240 * z, a = Math.min(q.x, q.x + q.dir * len); box(a, q.y - 4, len, 8, q.color || '#444'); for (let n = 0; n * 30 < len; n++) dot(a + (((n * 30 + q.dir * performance.now() / 12) % len) + len) % len, q.y, 4, '#aaa'); }
    ctx.restore();
  }
  const draw = T.draw;
  T.draw = function (ctx) {
    draw.call(this, ctx);
    const cam = LS.camera, l = cam.x - cam.W / cam.zoom, r = cam.x + cam.W / cam.zoom, deep = cam.y + cam.H / cam.zoom;
    const dot = (x, y, s, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); ctx.stroke(); };
    ctx.save(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#000';
    if (r - l < 12000) K.forEach((k, n) => {
      let run = [];
      const paint = () => { if (run.length > 1) {
          const p = new Path2D(), first = run[0], last = run[run.length - 1]; p.moveTo(first.x - 18, first.y);
          run.forEach(c => p.lineTo(c.x, c.y - c.h)); p.lineTo(last.x + 18, last.y); [...run].reverse().forEach(c => p.lineTo(c.x, c.y + c.h)); p.closePath();
          ctx.fillStyle = ['#6f6a70', '#9a5530', '#4f8f9c'][n]; ctx.fill(p);
          run.forEach((c, m) => { ctx.fillStyle = COL[k]; ctx.beginPath(); ctx.ellipse(c.x + (m * 7 % 13) - 6, c.y + (m * 5 % 9) - 4, 4, 2.5, m, 0, 7); ctx.fill(); }); }
        run = []; };
      for (let i = Math.floor(l / CW) - 2; i * CW < r + 60; i++) {
        const c = seam(i, n); if (!c || mined.has(c.id)) { paint(); continue; }
        if (T.solid(c.x, c.y)) { run.push(c); continue; }
        paint(); if (c.y > T.y(c.x) - 100) { mined.add(c.id); W.mined.push(c.id); if (i % 2 === 0) W.ore.push({ k, x: c.x, y: c.y }); }
      }
      paint();
    });
    W.ore.forEach(o => dot(o.x, o.y, 5, COL[o.k]));
    for (const [k, [list]] of Object.entries(KINDS)) for (const q of W[list]) art(ctx, k, q);
    const F = W.factories[0]; if (F) { ctx.fillStyle = '#000'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(making ? 'Building ' + making.v : 'Stock: ' + list(W.stock), F.x, F.y - 175); }
    if (F && making) { for (let n = 0; n < 4; n++) { const u = (performance.now() / 900 + n / 4) % 1; dot(F.x + 52 + u * 24, F.y - 155 - u * 60, 6 + u * 10, '#ddd'); } ctx.fillStyle = '#1fa971'; ctx.fillRect(F.x - 60, F.y - 165, 120 * Math.min(1, making.t / 4000), 8); }
    if (sel) { const [a, b, c, d] = boxOf(sel.q, sel.k); ctx.setLineDash([8, 6]); ctx.strokeStyle = '#1f5bff'; ctx.lineWidth = 3; ctx.strokeRect(a - 4, b - 4, c - a + 8, d - b + 8); const h = handle(sel.q, sel.k); if (h) { ctx.setLineDash([]); ctx.fillStyle = '#1f5bff'; ctx.beginPath(); ctx.arc(h.x, h.y, 11, 0, 7); ctx.fill(); } }
    ctx.restore();
  };
  // basket and bucket held by the person using them
  const front = LS.particles.draw;
  LS.particles.draw = function (ctx) {
    front.call(this, ctx);
    for (const n of LS.npc.list) { if (n.ride || !n.tool) continue;
      const u = (performance.now() - (n.used || -1e9)) / 400, swing = u < 1 ? Math.sin(u * Math.PI) * 1.2 : 0;   // swings when used
      ctx.save(); ctx.translate(px(n) + n.facing * 18, n.body.position.y + 4); ctx.scale(n.facing, 1); ctx.rotate(swing); toolArt(ctx, n.tool); ctx.restore(); }
  };
  function toolArt(ctx, t) {   // drawn around the hand at 0,0
    const shape = (p, col) => { ctx.beginPath(); p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.stroke(); };
    const handle = (a, b, c, d) => { ctx.lineCap = 'round'; [[7, '#000'], [4, '#a06c3c']].forEach(([w, col]) => { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }); ctx.lineWidth = 2; ctx.strokeStyle = '#000'; };
    ctx.lineWidth = 2; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round';
    if (t === 'shovel') { handle(-4, -18, 14, 18); shape([[8, 16], [21, 10], [28, 26], [22, 34], [13, 31]], '#c9d1e0'); }
    if (t === 'pickaxe') { handle(-4, 14, 14, -20); shape([[-4, -24], [14, -26], [32, -12], [14, -19], [4, -16]], '#8b93a3'); }
    if (t === 'axe') { handle(-4, 14, 14, -20); shape([[9, -19], [18, -28], [29, -16], [19, -8], [15, -13]], '#c9d1e0'); }
    if (t === 'hammer') { handle(-4, 14, 12, -16); shape([[2, -22], [8, -30], [26, -20], [20, -12]], '#8b93a3'); }
    if (t === 'basket' || t === 'bucket') { ctx.beginPath(); ctx.arc(0, 4, 11, Math.PI, 0); ctx.stroke();
      if (t === 'basket') W.basket.slice(-9).forEach((col, i) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(-8 + i % 5 * 4, 4 - (i > 4 ? 5 : 1), 4, 0, 7); ctx.fill(); ctx.stroke(); });
      shape([[-12, 4], [12, 4], [8, 19], [-8, 19]], t === 'basket' ? '#b9824f' : '#8b93a3');
      if (t === 'bucket' && T.tank) { ctx.fillStyle = '#4ac8ff'; ctx.fillRect(-10, 6, 20, 4); } }
  }

  const tbox = document.createElement('label'), tin = document.createElement('input'); tin.type = 'number'; tin.min = 4; tin.step = 4; tin.style.width = '90px';
  tbox.style.cssText = 'position:fixed;right:12px;bottom:170px;z-index:46;display:none;gap:6px;align-items:center;padding:6px 10px;border-radius:10px;background:var(--bar);border:1px solid var(--line);color:var(--text)'; tbox.append('Text size', tin); document.body.append(tbox);
  const height = o => { const ys = o.verts.map(v => v.y); return Math.max(...ys) - Math.min(...ys); };
  tin.onchange = () => { const o = LS.selected, v = +tin.value; if (!o || !o.ex.text || !(v >= 4)) return; const k = v / height(o), bottom = o.body.bounds.max.y, fixed = o.body.isStatic;
    o.verts = o.verts.map(p => ({ x: p.x * k, y: p.y * k })); LS.shapes.rebuild(o, fixed); M.Body.translate(o.body, { x: 0, y: bottom - o.body.bounds.max.y }); };
  setInterval(() => { const o = LS.selected, on = o && o.ex && o.ex.text; tbox.style.display = on ? 'flex' : 'none'; if (on && document.activeElement !== tin) tin.value = Math.round(height(o)); }, 200);

  const P = LS.project, ser = P.serialize, app = P.apply;
  P.serialize = function () { W.held = LS.npc.list.map(n => n.tool || null); return Object.assign(ser.call(this), { works: JSON.parse(JSON.stringify(W)) }); };
  P.apply = function (d) { W = Object.assign(fresh(), d && JSON.parse(JSON.stringify(d.works || {}))); if (W.factory) { W.factories.push(W.factory); delete W.factory; } mined = new Set(W.mined); making = null; choose(null); app.call(this, d); LS.npc.list.forEach((n, i) => n.tool = W.held[i] || null); };
})();
