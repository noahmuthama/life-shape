// On-screen D-pad (and arrow keys / WASD) for the selected person. Shown only when a person is selected.
(function () {
  const pad = document.getElementById('pad'), knob = pad.querySelector('.knob'); let id = null;
  const put = (x, y) => { knob.style.transform = `translate(${x * 46}px,${y * 46}px)`; const m = v => v > .18 ? (v - .18) / .82 : 0;
    Object.assign(LS.pad, { l: m(-x), r: m(x), u: y < -.55 ? 1 : 0, d: y > .55 ? 1 : 0, cap: 4.2 }); };
  const move = e => { if (e.pointerId !== id) return; const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 56, y = (e.clientY - r.top - r.height / 2) / 56; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } put(x, y); };
  const end = e => { if (e.pointerId === id) { id = null; put(0, 0); } };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; pad.setPointerCapture(id); move(e); });
  pad.addEventListener('pointermove', move); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => pad.addEventListener(n, end));
  const clear = () => { id = null; put(0, 0); };
  addEventListener('blur', clear);
  setInterval(() => { if (pad.classList.contains('hidden') && id !== null) clear(); }, 200);
  const map = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ' ': 'u', ArrowDown: 'd', s: 'd' };
  addEventListener('keydown', e => { if (/INPUT|SELECT/.test(e.target.tagName) || !(LS.npc.selected || LS.vehicles.active())) return; const k = map[e.key.length > 1 ? e.key : e.key.toLowerCase()]; if (k) { LS.pad[k] = 1; LS.pad.cap = e.shiftKey ? 4.2 : 2.8; e.preventDefault(); } });
  addEventListener('keyup', e => { const k = map[e.key.length > 1 ? e.key : e.key.toLowerCase()]; if (k) LS.pad[k] = 0; });
  const pause = document.getElementById('mPause'); pause.onclick = () => { LS.physics.paused = !LS.physics.paused; pause.textContent = LS.physics.paused ? 'Play' : 'Pause'; };
  const acts = document.getElementById('acts'), grab = document.getElementById('aGrab'), lift = document.getElementById('aLift');
  grab.onclick = () => { const n = LS.npc.selected; if (n) LS.npc.hold(n); };
  lift.onclick = () => { const h = LS.npc.selected && LS.npc.selected.holding; if (h) h.high = !h.high; };
  const eat = document.createElement('button'); eat.className = grab.className; eat.textContent = 'Eat'; acts.append(eat);
  eat.onclick = () => { const n = LS.npc.selected; if (n) LS.nature.eat(n); };
  setInterval(() => {
    const n = LS.npc.selected, h = n && n.holding;
    pad.classList.toggle('hidden', !n && !LS.vehicles.active());
    acts.classList.toggle('hidden', !n || !!n.ride);
    grab.classList.toggle('hidden', !n || !(h || LS.npc.near(n))); eat.classList.toggle('hidden', !n || n.look.kind === 'creature' || !!n.inside);
    grab.textContent = h ? 'Release' : 'Grab'; lift.textContent = h && h.high ? 'Lower' : 'Lift'; lift.classList.toggle('hidden', !h);
  }, 150);
})();
