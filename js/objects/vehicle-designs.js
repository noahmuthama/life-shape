// Collector, press and drill drawn from the reference art, in the pictures' own pixel coordinates.
(function () {
  const V = LS.vehicles, INK = '#061233', GREY = '#c9d4ee', SOIL = '#8b5a2b', DARK = '#333a4a', GOLD = '#ffc400';
  // picture centre x, ground line y, truck width, wheel radius in the game
  const SPEC = { collector: [632, 765, 1065, 17], press: [670, 780, 1220, 18], drill: [570, 750, 870, 18] };
  const mine = o => SPEC[o.veh] && !o.ex.parts && LS.editor.obj !== o;
  let c, blue, now = 0;
  const turn = (x, y, a, fn) => { c.save(); c.translate(x, y); c.rotate(a); c.translate(-x, -y); fn(); c.restore(); };
  const WIN = { collector: [505, 318, 225, 148], press: [700, 215, 240, 170], drill: [548, 270, 190, 132] };
  const s = (d, fill, w = 11) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (w) { c.lineWidth = w; c.strokeStyle = INK; c.stroke(p); } };
  const dot = (x, y, r, fill, w) => s(`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`, fill, w);
  const box = (x, y, w, h, r, fill, lw) => s(`M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}z`, fill, lw);
  const bar = (d, w) => { const p = new Path2D(d); c.lineCap = 'round'; [[w + 22, INK], [w, blue]].forEach(([lw, col]) => { c.lineWidth = lw; c.strokeStyle = col; c.stroke(p); }); };
  const wheel = (x, y, r, a) => { dot(x, y, r, GREY, 22); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * .75, y + Math.sin(a) * r * .75); c.lineWidth = 14; c.strokeStyle = INK; c.stroke(); };
  const rollers = (xs, y, r, a) => xs.forEach(x => { dot(x, y, r, GREY); dot(x + Math.cos(a) * 5, y + Math.sin(a) * 5, r * .3, INK, 0); });
  const beacon = (x, y) => { box(x - 32, y, 64, 45, 24, '#ff9800'); c.lineWidth = 11; c.strokeStyle = GOLD; c.lineCap = 'round'; c.beginPath(); [-1, 0, 1].forEach(i => { c.moveTo(x + i * 42, y - 22); c.lineTo(x + i * 68, y - 58 + Math.abs(i) * 8); }); c.stroke(); };
  const gear = (x, y) => { c.save(); c.translate(x, y); c.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { c.fillRect(-11, -56, 22, 30); c.rotate(Math.PI / 4); } dot(0, 0, 40, '#fff', 0); dot(0, 0, 18, blue, 0); c.restore(); };
  const heap = (x, y, w, h) => { if (h > 1) s(`M${x} ${y}q${w * .05} ${-h * .6} ${w * .27} ${-h * .6}q${w * .08} ${-h * .55} ${w * .3} ${-h * .35}q${w * .25} ${-h * .1} ${w * .27} ${h * .4}q${w * .16} ${h * .1} ${w * .16} ${h * .55}z`, SOIL); };
  const art = {
    collector(o, a, fill, pour) {
      heap(15, 750, 260, fill ? 175 : 0);
      
      s('M320 600L460 540V425Q465 295 520 290H750Q795 295 805 350V505H960L1000 545H1135V695H320Z', blue);
      box(505, 318, 225, 148, 28, '#e8f8ff'); s('M455 418V618H740V470', null); box(662, 495, 52, 16, 8, INK, 0);
      turn(385, 458, now < o._scoop ? .22 + .14 * Math.sin(now / 130) : 0, () => { bar('M290 570L385 455', 46); dot(382, 458, 36, blue); s('M240 540L320 575V750H105Z', blue); box(100, 730, 212, 24, 5, GOLD); }); box(320, 660, 36, 30, 5, GOLD); box(1095, 635, 32, 38, 5, GOLD); box(1133, 572, 34, 66, 10, '#ff2020');
      heap(805, 265, 380, fill * 95);
      s('M790 265H1190V305H1175L1070 490H900L800 305H785Z', blue); box(897, 392, 30, 84, 4, GOLD); gear(998, 383);
      s('M1150 375L1195 320V275L1280 195H1400L1485 310L1385 362L1345 300L1300 250L1175 385Z', blue); s('M1385 340L1485 305L1497 332L1395 368Z', GOLD);
      s('M975 530L1290 290Q1345 300 1350 340L1105 545H990Z', DARK); [[1083, 507], [1145, 462], [1210, 410], [1275, 355]].forEach(p => rollers([p[0]], p[1], 26, a));
      beacon(614, 252); wheel(505, 665, 100, a); wheel(978, 665, 100, a);
      if (pour) { for (let i = 0; i < 16; i++) { const y = (performance.now() / 3 + i * 27) % 280; dot(1440 + (i % 3 - 1) * 28 + y * .08, 360 + y, 14, SOIL, 4); } heap(1255, 750, 340, 140); }
    },
    press(o, a, fill) {
      const made = now < o._made, live = made ? 1 : LS.vehicles.active() === o ? .35 : 0, w = now / (made ? 220 : 600);
      turn(975, 335, Math.sin(w) * .16 * live, () => { bar('M975 335L1170 180', 62); turn(1170, 180, Math.sin(w + 1.6) * .25 * live, () => { bar('M1170 180L1385 295', 62); turn(1385, 295, Math.sin(w + 3) * .3 * live, () => {
        bar('M1385 295L1465 455', 62); const g = made ? 0 : 14;
        s(`M${1440 - g} 480Q${1385 - g} 505 ${1392 - g} 570L${1420 - g} 600L${1430 - g} 545L${1465 - g} 520ZM${1500 + g} 470Q${1565 + g} 505 ${1555 + g} 575L${1528 + g} 600L${1520 + g} 540L${1475 + g} 515Z`, '#8b93a3'); dot(1470, 470, 36, blue); dot(1470, 470, 17, GREY);
        if (made) s('M1478 532L1503 580L1555 588L1516 620L1528 665L1478 640L1432 665L1440 618L1405 585L1458 580Z', blue);
        dot(1385, 295, 25, GREY); }); dot(1385, 295, 52, blue); dot(1385, 295, 25, GREY); }); dot(1170, 180, 52, blue); dot(1170, 180, 25, GREY); }); dot(975, 335, 52, blue); dot(975, 335, 25, GREY);
      s('M620 250L690 172H885Q920 175 935 230L980 460L965 480H620Z', blue); s('M690 210H885L960 390H720Z', '#fff');
      s('M90 500L140 465H330V640H90Z', blue); box(68, 520, 30, 65, 10, GOLD);
      heap(45, 318, 270, fill * 130); s('M27 318H333V350H325L255 490H110L40 350H27Z', blue); gear(182, 418);
      s('M370 305H395V245Q395 222 420 222H470V270H430V330H370Z', '#8b93a3'); box(505, 232, 115, 60, 8, blue); beacon(562, 190);
      s('M880 510H1270L1295 525L1225 620H1080L1000 665H880Z', blue); box(915, 532, 335, 62, 31, DARK); rollers([978, 1058, 1134, 1208], 563, 26, a);
      if (made) { box(1012, 422, 102, 90, 3, blue); s('M1198 422L1258 510H1140Z', blue); } box(715, 405, 265, 105, 14, blue); box(735, 405, 40, 12, 5, INK, 0);
      s('M325 340L430 280H650L715 330V600H325Z', blue); box(355, 348, 308, 122, 22, '#e8f8ff');
      s('M380 442Q375 415 405 410Q425 370 452 405Q478 412 475 442Z', SOIL, 0); s('M485 403H505V388L532 413L505 438V423H485Z', blue, 0); s('M548 385L592 363L640 385V438L592 462L548 438ZM548 385L592 405L640 385M592 405V462', blue, 5);
      dot(387, 513, 17, '#19c24a'); dot(445, 513, 17, '#ff2a2a'); s('M500 497H580M500 514H580M500 531H580', null, 9);
      box(92, 540, 866, 240, 115, DARK); box(140, 575, 770, 170, 82, blue, 8);
      wheel(252, 668, 82, a); wheel(815, 668, 82, a); rollers([405, 492, 578, 665], 712, 40, a);
    },
    drill(o, a, fill, pour, spin) {
      s('M160 385L190 362H490V245L515 228H790L815 270L870 450L930 490L945 520L910 560H175V400Z', blue);
      box(225, 318, 195, 50, 22, blue); [212, 256, 300, 343].forEach(x => box(x - 10, 398, 20, 68, 10, INK, 0)); box(137, 528, 36, 66, 10, '#ff2020');
      s('M545 270H725L745 385L730 402H560L545 390Z', '#d8f4ff'); s('M778 282H805L838 395H810Z', '#d8f4ff'); s('M548 400V535M748 400V535', null); box(572, 424, 56, 17, 8, INK, 0);
      const amp = spin || LS.pad.d && LS.vehicles.active() === o ? .09 : LS.vehicles.active() === o ? .025 : 0;
      turn(858, 420, Math.sin(now / 240) * amp, () => {
      s('M905 455L1050 345L1070 375L945 505Z', GREY);
      bar('M858 420L1058 240L1225 340L1268 440', 52); dot(1060, 250, 32, GREY); dot(1046, 342, 24, blue);
      s('M1205 478Q1210 465 1330 428Q1345 428 1350 440L1385 512L1400 555L1235 615L1215 565L1255 550Z', blue); 
      turn(1252, 437, Math.sin(now / 170) * amp * 1.6, () => {
      s('M1245 605L1392 560L1422 812Z', GREY);
      for (let i = 0; i < 4; i++) { const u = (i + 1 + spin) / 5.2, x1 = 1245 + 177 * u, x2 = 1392 + 30 * u; s(`M${x1} ${605 + 207 * u}L${x2} ${560 + 252 * u - 20}`, null, 9); }
      }); dot(1252, 437, 24, GREY); });
      box(172, 540, 830, 215, 105, blue, 16); box(200, 565, 778, 165, 80, DARK, 6); box(215, 580, 750, 135, 66, blue, 6);
      wheel(308, 648, 77, a); wheel(868, 648, 77, a); rollers([452, 545, 635, 722], 690, 40, a); beacon(570, 192);
    }
  };
  const body = V.body;
  V.body = function (ctx, o, r) {
    if (!mine(o)) return body.call(this, ctx, o, r);
    const [mid, ground, wide, rad] = SPEC[o.veh], xs = o.verts.map(v => v.x), lo = Math.min(...xs), hi = Math.max(...xs);
    const k = (hi - lo) * 1.15 / wide, stock = o.ex.stock || 0;
    now = performance.now(); if (stock > o._last) o._scoop = now + 500; if (stock < o._last) { o._pour = now + 300; o._made = now + 2500; } o._last = stock;
    const busy = LS.vehicles.active() === o && (LS.pad.l || LS.pad.r || LS.pad.u || LS.pad.d);
    c = ctx; blue = o.color; ctx.save(); ctx.translate(o.body.position.x, o.body.position.y); ctx.rotate(o.body.angle);
    const ox = (lo + hi) / 2 * (o.ex.dir === -1 ? -1 : 1), oy = Math.max(...o.verts.map(v => v.y)) + rad;
    if (LS.selected === o) { ctx.beginPath(); o.verts.forEach((v, i) => i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y)); ctx.closePath(); ctx.lineWidth = 3 / LS.camera.zoom; ctx.strokeStyle = '#1f5bff'; ctx.stroke(); }
    ctx.save(); ctx.translate(ox, oy); ctx.scale(o.ex.dir === -1 ? -k : k, k); ctx.translate(-mid, -ground);
    ctx.lineJoin = 'round';
    art[o.veh](o, r && r.w[0] ? r.w[0].angle : 0, Math.min(1, stock / 300), performance.now() < o._pour, busy ? now / 250 % 1 : 0);
    ctx.restore();
    const riders = o.riders || [];   // riders show in the cab window, like the other vehicles
    if (riders[0]) { const [wx, wy, ww, wh] = WIN[o.veh], flip = o.ex.dir === -1 ? -1 : 1, x = ox + (wx + ww / 2 - mid) * k * flip - ww * k / 2, y = oy + (wy - ground) * k;
      ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, ww * k, wh * k, 5); ctx.fillStyle = '#d6ecff'; ctx.fill(); ctx.clip(); this.person(ctx, riders[0], x + ww * k / 2 - 2, y + 9, undefined, o.jolt); ctx.restore();
      ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.beginPath(); ctx.roundRect(x, y, ww * k, wh * k, 5); ctx.stroke();
      riders.slice(1).forEach((n, i) => this.person(ctx, n, ox + (i * 24 - 30) * flip, y + 4, undefined, o.jolt)); }
    ctx.restore();
  };
  // hide the old silhouette and old wheels underneath the new art
  const shape = LS.renderer.drawObject;
  LS.renderer.drawObject = function (o) { if (!mine(o)) shape.call(this, o); };
  const draw = V.draw;
  V.draw = function (...args) {
    const up = LS.objects.filter(mine).map(o => [o, o.gearUp]); up.forEach(([o]) => o.gearUp = true);
    draw.apply(this, args); up.forEach(([o, g]) => o.gearUp = g);
  };
  const T = LS.terrain;
  T.soil = function (x, area) {
    const n = Math.max(8, Math.min(70, Math.ceil(area / 110))), v = area / 200 / n;
    for (let i = 0; i < n; i++) { if (this.grains.length >= 700) { this.grains[i].v += v; continue; } const gx = x + (Math.random() - .5) * 46; this.grains.push({ x: gx, y: this.y(gx) - 12 - Math.random() * 26, vx: (Math.random() - .5) * 3, vy: -1 - Math.random() * 3, v }); }
  };
  const tunnel = T.tunnel;
  T.tunnel = function (pts) { let len = 0; pts.forEach((p, i) => { if (i) len += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y); }); const p = pts[0]; tunnel.call(this, pts); if (p) this.soil(p.x - 60, Math.min(60000, len * 68)); };
  const step = T.step;
  T.step = function () {   // resting clods stack into heaps with sloping sides
    step.call(this); const h = {}, col = x => Math.round(x / 7);
    for (const g of this.grains.slice().sort((p, q) => q.y - p.y)) {
      let i = col(g.x); const rest = () => this.y(g.x) - 3 - (h[i] || 0) * 3.2;
      if (g.y < rest() - 3) continue;
      for (const d of [-1, 1]) if ((h[i] || 0) - (h[i + d] || 0) > 1) { g.x += d * 7; i += d; break; }
      g.y = rest(); g.vx = g.vy = 0; h[i] = (h[i] || 0) + 1;
    }
  };
  T.clod = (ctx, g, i) => {
    const seed = g.seed || (g.seed = 1 + Math.random() * 99), r = 2.6 + seed % 2.4;
    ctx.beginPath(); for (let k = 0; k < 6; k++) { const q = r * (.7 + (seed * (k + 3)) % 1 * .6), a = k * 1.05 + seed; ctx.lineTo(g.x + Math.cos(a) * q, g.y + Math.sin(a) * q * .8); }
    ctx.closePath(); ctx.fillStyle = ['#5a3a1e', '#734a26', '#8a5a2b', '#9c6b3a'][i % 4]; ctx.fill(); ctx.lineWidth = .7; ctx.strokeStyle = '#3a2412'; ctx.stroke(); ctx.fillStyle = 'rgba(255,220,170,.35)'; ctx.fillRect(g.x - 1, g.y - r * .5, 1.6, 1.2);
  };
})();
