// Tiny playable demo for the landing page: shapes fall on a black line, drag to throw.
(function () {
  const c = document.getElementById('demo'); if (!c) return;
  const ctx = c.getContext('2d'); let W, H, dpr, drag = null;
  const cols = ['#1f5bff', '#5b8cff', '#0a1b3d', '#8fb1ff', '#2a49c9'];
  const S = []; for (let i = 0; i < 9; i++) S.push({ x: 60 + i * 55, y: -i * 70, vx: 0, vy: 0, r: 20 + (i % 3) * 8, sq: i % 2, c: cols[i % 5] });
  function size() { dpr = devicePixelRatio || 1; W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); addEventListener('resize', size);
  const pt = e => { const b = c.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  c.onpointerdown = e => { const p = pt(e); drag = S.find(s => Math.hypot(s.x - p.x, s.y - p.y) < s.r + 6); if (drag) c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!drag) return; const p = pt(e); drag.vx = (p.x - drag.x) * .5; drag.vy = (p.y - drag.y) * .5; drag.x = p.x; drag.y = p.y; };
  c.onpointerup = () => drag = null;
  function tick() {
    const g = H * .82; ctx.clearRect(0, 0, W, H);
    for (const s of S) {
      if (s !== drag) { s.vy += .45; s.x += s.vx; s.y += s.vy; if (s.y + s.r > g) { s.y = g - s.r; s.vy *= -.45; s.vx *= .94; } if (s.x < s.r || s.x > W - s.r) { s.vx *= -.6; s.x = Math.max(s.r, Math.min(W - s.r, s.x)); } }
      ctx.fillStyle = s.c; ctx.beginPath(); if (s.sq) ctx.rect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2); else ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#000'; ctx.fillRect(0, g, W, 3); requestAnimationFrame(tick);
  }
  tick();
})();
