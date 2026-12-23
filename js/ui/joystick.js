// On-screen D-pad (and arrow keys / WASD) for the selected person. Shown only when a person is selected.
(function () {
  const pad = document.getElementById('pad'), key = { left: 'l', right: 'r', up: 'u', down: 'd' };
  pad.querySelectorAll('button').forEach(b => {
    const k = key[b.dataset.k], on = e => { e.preventDefault(); LS.pad[k] = 1; b.classList.add('on'); }, off = () => { LS.pad[k] = 0; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, off));
  });
  const map = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ' ': 'u', ArrowDown: 'd', s: 'd' };
  addEventListener('keydown', e => { if (/INPUT|SELECT/.test(e.target.tagName) || !LS.npc.selected) return; const k = map[e.key.length > 1 ? e.key : e.key.toLowerCase()]; if (k) { LS.pad[k] = 1; e.preventDefault(); } });
  addEventListener('keyup', e => { const k = map[e.key.length > 1 ? e.key : e.key.toLowerCase()]; if (k) LS.pad[k] = 0; });
  setInterval(() => pad.classList.toggle('hidden', !LS.npc.selected), 150);
})();
