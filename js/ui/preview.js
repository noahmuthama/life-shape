// Pick by name, see it (next to a person), adjust, then add.
LS.preview = function (type, value) {
  const items = LS.toolbar.cats[{ add: 'shapes', veh: 'vehicles', emit: 'matter' }[type]].items.filter(i => i[0] === type);
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:50;background:rgba(10,27,61,.5);display:flex;align-items:center;justify-content:center';
  d.innerHTML = `<div style="background:#fff;color:#0a1b3d;border-radius:12px;padding:12px;width:min(360px,94vw);max-height:92vh;overflow:auto"><div data-n style="display:flex;flex-wrap:wrap;gap:4px"></div><canvas width="340" height="200" style="width:100%"></canvas><div data-f></div><button class="btn" data-ok>Add</button> <button class="btn" data-no>Cancel</button></div>`;
  document.body.appendChild(d);
  const q = s => d.querySelector(s), ctx = q('canvas').getContext('2d'), o = { size: 1, color: '#1f5bff', seats: 1, fuel: 'petrol' };
  const outline = v => { if (type === 'veh') return LS.vehicles.types[v][1].split(' ').map(p => p.split(',').map(Number)); const n = { rect: 4, triangle: 3, pentagon: 5, circle: 32 }[v], a = v === 'rect' ? Math.PI / 4 : -Math.PI / 2; return Array.from({ length: n }, (_, i) => [40 * Math.cos(a + i * 2 * Math.PI / n), 40 * Math.sin(a + i * 2 * Math.PI / n)]); };
  const draw = () => {
    ctx.clearRect(0, 0, 340, 200); ctx.fillStyle = '#000'; ctx.fillRect(0, 180, 340, 3); ctx.save();
    if (type === 'emit') { const e = LS.elements[value]; ctx.fillStyle = e.color;
      for (let i = 0; i < 90; i++) { const u = (i * 37 % 90) / 90 - .5, w = (i * 53 % 90) / 90; ctx.beginPath(); ctx.arc(170 + u * (e.kind === 'liquid' ? 220 : 130), e.kind === 'liquid' ? 176 - w * 12 : e.kind === 'gas' ? 30 + w * 110 : 177 - w * 70 * (1 - Math.abs(u) * 2), 5, 0, 7); ctx.fill(); } }
    else { const P = outline(value), xs = P.map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs), bottom = Math.max(...P.map(p => p[1])) + (type === 'veh' && value !== 'rocket' ? 16 : 0);
      const k = Math.min(1, 250 / ((hi - lo) * o.size), 170 / (150 * o.size)); ctx.translate(20, 180); ctx.scale(k, k);
      ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(12, -61, 8, 0, 7); ctx.moveTo(12, -53); ctx.lineTo(12, -28); ctx.lineTo(3, 0); ctx.moveTo(12, -28); ctx.lineTo(21, 0); ctx.moveTo(0, -36); ctx.lineTo(12, -48); ctx.lineTo(24, -36); ctx.stroke();
      ctx.translate(40 - lo * o.size, -bottom * o.size); ctx.scale(o.size, o.size); ctx.fillStyle = o.color; ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.closePath(); ctx.fill();
      if (type === 'veh') for (const f of LS.vehicles.types[value][2]) { ctx.beginPath(); ctx.arc(lo + f * (hi - lo), Math.max(...P.map(p => p[1])), LS.vehicles.types[value][3], 0, 7); ctx.fillStyle = '#444'; ctx.fill(); } }
    ctx.restore();
  };
  const pick = v => { value = v;
    q('[data-n]').innerHTML = items.map(i => `<button class="btn" data-v="${i[1]}" aria-pressed="${i[1] === v}">${i[2]}</button>`).join('');
    if (type === 'veh') { o.seats = LS.vehicles.types[v][4]; o.fuel = v === 'bicycle' ? 'electric' : 'petrol'; }
    q('[data-f]').innerHTML = type === 'emit' ? '' : `<label>Size <input type="range" data-k="size" min="0.5" max="2" step="0.1" value="${o.size}"></label> <label>Colour <input type="color" data-k="color" value="${o.color}"></label>` + (type === 'veh' ? ` <label>Seats <input type="number" data-k="seats" min="1" max="8" value="${o.seats}" style="width:4em"></label>` + (v === 'bicycle' || v === 'rocket' ? '' : ` <label>Power <select data-k="fuel"><option value="petrol">Petrol / diesel</option><option value="electric">Electric</option></select></label>`) : '');
    draw(); };
  d.oninput = e => { const k = e.target.dataset.k; if (k) { o[k] = k === 'color' || k === 'fuel' ? e.target.value : +e.target.value; draw(); } };
  d.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) return pick(b.dataset.v); d.remove(); if (!b.hasAttribute('data-ok')) return;
    const c = LS.camera.toWorld(LS.camera.W / 2, LS.camera.H * .3), y = Math.min(c.y, -150);
    if (type === 'emit') LS.particles.burst(value, c.x, y);
    else if (type === 'veh') LS.vehicles.add(value, o);
    else { const m = LS.shapes.add(value, c.x, y); LS.vehicles.copy(m, o.size, o.color, 0); LS.model.remove(m); } };
  pick(value);
};
