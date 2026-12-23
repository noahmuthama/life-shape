// Choose and customise a person or creature before adding it. Joints show here only, never in the world.
LS.maker = {
  open(type) {
    const J = a => a.map(([x, y, p, r]) => ({ x, y, p, r: r || 0 })), C = (move, a) => ({ kind: 'creature', move, joints: J(a) });
    const list = type === 'person' ? [['Male', { sex: 'male' }], ['Female', { sex: 'female' }]] : [
      ['Four legs', C('walk', [[-20, -28, -1], [20, -28, 0], [32, -40, 1, 8], [-24, -14, 0], [-22, 0, 3], [-14, -14, 0], [-12, 0, 5], [16, -14, 1], [18, 0, 7], [26, -14, 1], [28, 0, 9], [-34, -38, 0]])],
      ['Swimmer', C('swim', [[18, -18, -1, 11], [0, -18, 0, 7], [-18, -18, 1], [-32, -30, 2], [-32, -6, 2], [0, -34, 1]])],
      ['Slitherer', C('slither', [[36, -8, -1, 7], [24, -6, 0], [12, -6, 1], [0, -6, 2], [-12, -6, 3], [-24, -6, 4], [-36, -5, 5]])]];
    const items = list.map(([name, k]) => ({ name, look: LS.npc.clean(k) }));
    const el = document.getElementById('maker'), q = s => el.querySelector(s); let cur = 0, sel = 0, show = false, drag = false;
    el.innerHTML = `<div class="mk-bar"><button class="btn ghost" id="mPrev" aria-label="Previous">‹</button><strong id="mName"></strong><button class="btn ghost" id="mNext" aria-label="Next">›</button><button class="btn ghost" id="mClose" aria-label="Close">✕</button></div>
      <div class="mk-strip">${items.map(() => `<canvas width="280" height="240" class="${type}"></canvas>`).join('')}</div>
      <label class="mk-check"><input type="checkbox" id="mJoints"> Show joints</label><div id="mProps"></div><button class="btn" id="mAdd">Add to world</button>`;
    el.classList.remove('hidden');
    const strip = q('.mk-strip'), cv = [...el.querySelectorAll('canvas')];
    const fake = it => { const h = LS.npc.box(it.look).h; return { look: it.look, alpha: 1, health: 100, alive: true, facing: 1, ground: true, phase: 0, body: { position: { x: 0, y: -h / 2 }, velocity: { x: 0 }, bounds: { min: { y: -h }, max: { y: 0 } } } }; };
    const scale = k => Math.min(2.4, 190 / LS.npc.box(k).h, 250 / LS.npc.box(k).w);
    const paint = () => { if (el.classList.contains('hidden')) return; items.forEach((it, i) => { const c = cv[i].getContext('2d'), S = scale(it.look); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, 280, 240); c.setTransform(S, 0, 0, S, 140, 215);
        LS.npc.figure(c, fake(it), 0);
        if (show) { const k = it.look, off = k.kind ? 0 : -LS.npc.box(k).h / 2, z = k.size; LS.npc.joints.forEach((p, n) => { c.beginPath(); c.arc(p.x * z, p.y * z + off, 4 / S + 1, 0, 7); c.fillStyle = k.kind && n === sel ? '#f5b700' : '#1f5bff'; c.fill(); }); } });
      requestAnimationFrame(paint); };
    const field = (id, label, input) => `<div class="field"><label for="${id}">${label}</label>${input}</div>`, range = (id, v, hi) => `<input type="range" id="${id}" min="0.5" max="${hi}" step="0.05" value="${v}">`;
    const props = () => {
      const k = items[cur].look; q('#mName').textContent = items[cur].name;
      const sl = k.kind ? [['size', 'Size', 2.5]] : [['size', 'Overall size', 2.5], ['head', 'Head size', 2], ['torso', 'Body length', 2], ['arms', 'Arm length', 2], ['legs', 'Leg length', 2]];
      q('#mProps').innerHTML = sl.map(([id, l, hi]) => field('m_' + id, l, range('m_' + id, k[id], hi))).join('') + field('mCol', 'Colour', `<input type="color" id="mCol" value="${k.col.body}">`)
        + (k.kind ? field('mMove', 'Movement', '<select id="mMove"><option value="walk">Walk</option><option value="swim">Swim</option><option value="slither">Slither</option></select>')
          + '<p>Turn on joints, then drag one to reshape.</p><button class="btn ghost" id="mPart">Add part</button> <button class="btn ghost" id="mBall">Round end</button> <button class="btn ghost" id="mCut">Remove part</button>' : '');
      sl.forEach(([id]) => q('#m_' + id).oninput = e => k[id] = +e.target.value);
      q('#mCol').oninput = e => Object.keys(k.col).forEach(p => k.col[p] = e.target.value);
      if (!k.kind) return;
      q('#mMove').value = k.move; q('#mMove').onchange = e => k.move = e.target.value;
      const reveal = () => { show = q('#mJoints').checked = true; };
      q('#mPart').onclick = () => { const j = k.joints[sel]; if (k.joints.length >= 60) return; k.joints.push({ x: LS.utils.clamp(j.x + 10, -90, 90), y: LS.utils.clamp(j.y - 12, -120, 0), p: sel, r: 0 }); sel = k.joints.length - 1; reveal(); };
      q('#mBall').onclick = () => k.joints[sel].r = k.joints[sel].r ? 0 : 7;
      q('#mCut').onclick = () => { if (!sel || k.joints.some(j => j.p === sel)) return alert('Pick an end joint to remove.'); k.joints.splice(sel, 1); k.joints.forEach(j => { if (j.p > sel) j.p--; }); sel = 0; };
    };
    const go = i => strip.scrollTo({ left: LS.utils.clamp(i, 0, items.length - 1) * strip.clientWidth, behavior: 'smooth' });
    strip.onscroll = () => { const i = Math.round(strip.scrollLeft / strip.clientWidth); if (i !== cur && items[i]) { cur = i; sel = 0; props(); } };
    cv.forEach((c, i) => { if (type !== 'creature') return;
      const at = e => { const r = c.getBoundingClientRect(), fit = Math.min(r.width / 280, r.height / 240), k = items[i].look, S = scale(k) * k.size;
        return { x: ((e.clientX - r.left - (r.width - 280 * fit) / 2) / fit - 140) / S, y: ((e.clientY - r.top - (r.height - 240 * fit) / 2) / fit - 215) / S }; };
      c.onpointerdown = e => { if (!show) return; const p = at(e), d = items[i].look.joints.map(j => Math.hypot(j.x - p.x, j.y - p.y)), m = Math.min(...d); if (m < 12) { sel = d.indexOf(m); drag = true; c.setPointerCapture(e.pointerId); } };
      c.onpointermove = e => { if (!drag) return; const p = at(e), j = items[i].look.joints[sel]; j.x = LS.utils.clamp(p.x, -90, 90); j.y = LS.utils.clamp(p.y, -120, 0); };
      c.onpointerup = c.onpointercancel = () => drag = false; });
    q('#mJoints').onchange = e => show = e.target.checked;
    q('#mPrev').onclick = () => go(cur - 1); q('#mNext').onclick = () => go(cur + 1);
    q('#mClose').onclick = () => el.classList.add('hidden');
    q('#mAdd').onclick = () => { el.classList.add('hidden'); const c = LS.camera.toWorld(LS.camera.W / 2, LS.camera.H * .3), p = LS.npc.add(c.x, Math.min(c.y, -150), items[cur].look); if (p) LS.selectPerson(p); };
    props(); paint();
  }
};
