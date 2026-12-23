// On-screen D-pad (and arrow keys / WASD) for the selected person. Shown only when a person is selected.
(function () {
  const pad = document.getElementById('pad'), key = { left: 'l', right: 'r', up: 'u', down: 'd' };
  pad.querySelectorAll('button').forEach(b => {
    const k = key[b.dataset.k], on = e => { e.preventDefault(); LS.pad[k] = 1; b.classList.add('on'); }, off = () => { LS.pad[k] = 0; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, off));
  });
  const map = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ' ': 'u', ArrowDown: 'd', s: 'd' };
  addEventListener('keydown', e => { if (/INPUT|SELECT/.test(e.target.tagName) || !(LS.npc.selected || LS.vehicles.active())) return; const k = map[e.key.length > 1 ? e.key : e.key.toLowerCase()]; if (k) { LS.pad[k] = 1; e.preventDefault(); } });
  addEventListener('keyup', e => { const k = map[e.key.length > 1 ? e.key : e.key.toLowerCase()]; if (k) LS.pad[k] = 0; });
  const acts = document.getElementById('acts'), grab = document.getElementById('aGrab'), lift = document.getElementById('aLift');
  grab.onclick = () => { const n = LS.npc.selected; if (n) LS.npc.hold(n); };
  lift.onclick = () => { const h = LS.npc.selected && LS.npc.selected.holding; if (h) h.high = !h.high; };
  setInterval(() => {
    const n = LS.npc.selected, h = n && n.holding;
    pad.classList.toggle('hidden', !n && !LS.vehicles.active());
    acts.classList.toggle('hidden', !n || n.ride || !(h || LS.npc.near(n)));
    grab.textContent = h ? 'Release' : 'Grab'; lift.textContent = h && h.high ? 'Lower' : 'Lift'; lift.classList.toggle('hidden', !h);
  }, 150);
})();
