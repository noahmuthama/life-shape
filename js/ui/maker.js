// Choose and customise a person or creature before adding it. Joints show here only, never in the world.
LS.maker = {
  open(type, edit) {
    const J = a => a.map(([x, y, p, r, t]) => ({ x, y, p, r: r || 0, t })), C = (move, a) => ({ kind: 'creature', move, joints: J(a) });
    const list = type === 'person' ? [['Male', { sex: 'male' }], ['Female', { sex: 'female' }]] : [
      ['Four legs', C('walk', [[14,-28,-1,9,'body'],[-16,-28,0,9,'body'],[28,-46,0,13,'head'],[22,-66,2,8,'ear'],[35,-66,2,8,'ear'],[32,-50,2,5,'eye'],[-30,-36,1,4,'tail'],[-38,-50,6,3,'tail'],
        [11,-15,0,4,'leg'],[14,-4,8,4,'foot'],[22,-15,0,4,'leg'],[28,-4,10,4,'foot'],[-23,-15,1,4,'leg'],[-21,-4,12,4,'foot'],[-10,-15,1,4,'leg'],[-6,-4,14,4,'foot']])],
      ['Two legs', C('walk', [[0,-34,-1,13,'body'],[10,-52,0,3,'neck'],[18,-68,1,12,'head'],[12,-87,2,8,'ear'],[25,-87,2,8,'ear'],[22,-72,2,5,'eye'],[-20,-42,0,3.5,'tail'],
        [-6,-18,0,3.5,'leg'],[-12,-4,7,4,'foot'],[6,-18,0,3.5,'leg'],[12,-4,9,4,'foot']])],
      ['Swimmer', C('swim', [[18, -18, -1, 11], [0, -18, 0, 7], [-18, -18, 1], [-32, -30, 2], [-32, -6, 2], [0, -34, 1]])],
      ['Slitherer', C('slither', [[36, -8, -1, 7], [24, -6, 0], [12, -6, 1], [0, -6, 2], [-12, -6, 3], [-24, -6, 4], [-36, -5, 5]])]];
    const items = edit ? [{ name: 'Edit creature', look: LS.npc.clean(edit.look) }] : list.map(([name, k]) => ({ name, look: LS.npc.clean(k) }));
    const el = document.getElementById('maker'), q = s => el.querySelector(s); let cur = 0, sel = 0, show = type === 'creature', add = '', drag = false;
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
          + field('mAddT', 'Add part', '<select id="mAddT"><option value="">Off (drag to move)</option>' + ['body', 'neck', 'leg', 'foot', 'tail', 'head', 'ear', 'eye'].map(t => `<option>${t}</option>`).join('') + '</select>') + field('mThick', 'Selected part size', '<input type="range" id="mThick" min="2" max="20" step="0.5">') + '<p>Choose a part, then tap the picture where you want it. It joins the nearest dot.</p><button class="btn ghost" id="mCut">Remove part</button>' : '');
      sl.forEach(([id]) => q('#m_' + id).oninput = e => k[id] = +e.target.value);
      q('#mCol').oninput = e => Object.keys(k.col).forEach(p => k.col[p] = e.target.value);
      if (!k.kind) return;
      q('#mMove').value = k.move; q('#mMove').onchange = e => k.move = e.target.value;
      q('#mJoints').checked = show; q('#mAddT').value = add; q('#mAddT').onchange = e => add = e.target.value;
      q('#mThick').value = k.joints[sel].r; q('#mThick').oninput = e => k.joints[sel].r = +e.target.value;
      q('#mCut').onclick = () => { if (!sel) return alert('Select a part other than the first.'); const gone = new Set([sel]); k.joints.forEach((j, i) => { if (gone.has(j.p)) gone.add(i); });
        const map = {}; let n = 0; k.joints.forEach((j, i) => { if (!gone.has(i)) map[i] = n++; }); k.joints = k.joints.filter((j, i) => !gone.has(i)).map(j => Object.assign(j, { p: j.p < 0 ? -1 : map[j.p] })); sel = 0; };
    };
    const go = i => strip.scrollTo({ left: LS.utils.clamp(i, 0, items.length - 1) * strip.clientWidth, behavior: 'smooth' });
    strip.onscroll = () => { const i = Math.round(strip.scrollLeft / strip.clientWidth); if (i !== cur && items[i]) { cur = i; sel = 0; props(); } };
    cv.forEach((c, i) => { if (type !== 'creature') return;
      const at = e => { const r = c.getBoundingClientRect(), fit = Math.min(r.width / 280, r.height / 240), k = items[i].look, S = scale(k) * k.size;
        return { x: ((e.clientX - r.left - (r.width - 280 * fit) / 2) / fit - 140) / S, y: ((e.clientY - r.top - (r.height - 240 * fit) / 2) / fit - 215) / S }; };
      c.onpointerdown = e => { const p = at(e), k = items[i].look, d = k.joints.map(j => Math.hypot(j.x - p.x, j.y - p.y)), m = Math.min(...d), near = d.indexOf(m);
        if (add && m > 3 && k.joints.length < 60) { k.joints.push({ x: LS.utils.clamp(p.x, -90, 90), y: LS.utils.clamp(p.y, -120, 0), p: near, r: { head: 11, ear: 8, eye: 5, body: 8 }[add] || 4, t: add }); sel = k.joints.length - 1; }
        else if (m < 12) sel = near; else return;
        drag = true; c.setPointerCapture(e.pointerId); const t = q('#mThick'); if (t) t.value = k.joints[sel].r; };
      c.onpointermove = e => { if (!drag) return; const p = at(e), j = items[i].look.joints[sel]; j.x = LS.utils.clamp(p.x, -90, 90); j.y = LS.utils.clamp(p.y, -120, 0); };
      c.onpointerup = c.onpointercancel = () => drag = false; });
    q('#mJoints').onchange = e => show = e.target.checked;
    q('#mPrev').onclick = () => go(cur - 1); q('#mNext').onclick = () => go(cur + 1);
    q('#mClose').onclick = () => el.classList.add('hidden');
    if (edit) q('#mAdd').textContent = 'Save changes';
    q('#mAdd').onclick = () => { el.classList.add('hidden'); if (edit) { edit.look = LS.npc.clean(items[0].look); return LS.npc.reshape(edit); } const c = LS.camera.toWorld(LS.camera.W / 2, LS.camera.H * .3), p = LS.npc.add(c.x, Math.min(c.y, -150), items[cur].look); if (p) LS.selectPerson(p); };
    props(); paint();
  }
};
