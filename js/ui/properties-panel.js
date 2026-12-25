// Inspector: closed until you open it (menu, Edit > Properties, or the I key). Remembers open/closed.
LS.panel = {
  fields: [['mass', 'Mass', 'kg', .1], ['gravityScale', 'Gravity scale', '×', .1], ['friction', 'Friction', '', .05], ['restitution', 'Bounciness', '', .05], ['frictionAir', 'Air drag', '', .005], ['temperature', 'Temperature', '°C', 1], ['hardness', 'Hardness', 'impact', 5]],
  toggle(open) {
    LS.inspectorOpen = open === undefined ? !LS.inspectorOpen : open;
    document.getElementById('props').classList.toggle('hidden', !LS.inspectorOpen);
    try { localStorage.setItem('ls-inspector', LS.inspectorOpen ? '1' : '0'); } catch (e) {}
    if (LS.inspectorOpen) this.refresh();
  },
  num(id, label, unit, val, step) { return `<div class="field"><label for="${id}">${label} <small>${unit}</small></label><input type="number" id="${id}" step="${step}" value="${val}"></div>`; },
  person(el, n) {
    if (n.look.kind === 'creature') { el.innerHTML = `<h4>Creature</h4><div class="field"><label for="cS">Size</label><input type="range" id="cS" min="0.5" max="2.5" step="0.05" value="${n.look.size}"></div><button class="btn" id="cE">Edit parts</button><div class="field"><label for="cC">Colour</label><input type="color" id="cC" value="${n.look.col.body}"></div>`;
      el.querySelector('#cE').onclick = () => LS.maker.open('creature', n); el.querySelector('#cS').oninput = e => { n.look.size = +e.target.value; LS.npc.reshape(n); }; el.querySelector('#cC').oninput = e => n.look.col.body = e.target.value; return; }
    const k = n.look, sliders = [['size', 'Overall size', 2.5], ['head', 'Head size', 2], ['torso', 'Body length', 2], ['arms', 'Arm length', 2], ['legs', 'Leg length', 2]], names = { head: 'Head and hair', body: 'Body', arms: 'Arms', legs: 'Legs' };
    const colour = (id, label, v) => `<div class="field"><label for="${id}">${label}</label><input type="color" id="${id}" value="${v}"></div>`;
    el.innerHTML = `<h4>Person</h4><div class="field"><label for="nSex">Look</label><select id="nSex"><option value="male">Male</option><option value="female">Female</option></select></div>`
      + sliders.map(([id, label, hi]) => `<div class="field"><label for="n_${id}">${label}</label><input type="range" id="n_${id}" min="0.5" max="${hi}" step="0.05" value="${k[id]}"></div>`).join('')
      + `<h4>Colour</h4>${colour('nAll', 'Whole person', k.col.body)}${LS.npc.parts.map(p => colour('c_' + p, names[p], k.col[p])).join('')}`;
    const q = id => el.querySelector('#' + id); q('nSex').value = k.sex; q('nSex').onchange = e => k.sex = e.target.value;
    sliders.forEach(([id]) => q('n_' + id).oninput = e => { k[id] = +e.target.value; LS.npc.reshape(n); });
    LS.npc.parts.forEach(p => q('c_' + p).oninput = e => k.col[p] = e.target.value);
    q('nAll').oninput = e => LS.npc.parts.forEach(p => k.col[p] = q('c_' + p).value = e.target.value);
  },
  refresh() {
    if (!LS.inspectorOpen) return;
    const el = document.getElementById('propsBody'), o = LS.selected, g = LS.world.settings;
    const n = LS.npc.selected; if (n) return this.person(el, n);
    let h = `<h4>World</h4>${this.num('gx', 'Gravity X', 'm/s²', g.x, .1)}${this.num('gy', 'Gravity Y', 'm/s²', g.y, .1)}<h4>Shape</h4>`;
    if (!o) h += '<p class="empty">Select a shape to edit its values.</p>';
    else h += `<div class="field"><label for="pS">State of matter</label><select id="pS">${Object.entries(LS.states.list).map(([k, v]) => `<option value="${k}" ${k === o.state ? 'selected' : ''}>${v}</option>`).join('')}</select></div>`
      + this.fields.map(f => this.num('f_' + f[0], f[1], f[2], o.props[f[0]], f[3])).join('')
      + `<label class="chk"><input type="checkbox" id="pStatic" ${o.props.isStatic ? 'checked' : ''}> Fixed in place</label><label class="chk"><input type="checkbox" id="pCol" ${o.props.collides === false ? '' : 'checked'}> Collides with other things</label><label class="chk"><input type="checkbox" id="pVis" ${o.hidden ? '' : 'checked'}> Visible</label>`
      + (o.veh ? `<h4>Vehicle</h4><div class="field"><label for="vF">Power</label><select id="vF"><option value="petrol">Petrol / diesel</option><option value="electric">Electric</option></select></div>${this.num('vC', 'Seats', '', LS.vehicles.cap(o), 1)}${o.veh === 'picker' ? this.num('vR', 'Arm segment', 'px', o.ex.reach || 110, 5) : ''}<button class="btn" id="vX">Repair vehicle</button>` : '')
      + `<h4>Colour</h4>${LS.colorPicker.html(o.color)}`;
    el.innerHTML = h;
    const gi = (id, k) => el.querySelector('#' + id).onchange = e => { g[k] = +e.target.value || 0; LS.world.applySettings(); };
    gi('gx', 'x'); gi('gy', 'y'); if (!o) return;
    el.querySelector('#pS').onchange = e => { LS.model.setState(o, e.target.value); this.refresh(); };
    this.fields.forEach(f => el.querySelector('#f_' + f[0]).onchange = e => { o.props[f[0]] = +e.target.value; LS.model.applyProps(o); });
    el.querySelector('#pStatic').onchange = e => { o.props.isStatic = e.target.checked; LS.model.applyProps(o); };
    el.querySelector('#pCol').onchange = e => { o.props.collides = e.target.checked; LS.model.applyProps(o); };
    el.querySelector('#pVis').onchange = e => { o.hidden = !e.target.checked; };
    if (o.veh) { const q = id => el.querySelector('#' + id); q('vF').value = o.ex.fuel || 'petrol'; q('vF').onchange = e => o.ex.fuel = e.target.value; q('vC').onchange = e => o.ex.cap = LS.utils.clamp(+e.target.value || 0, 0, 6); if (q('vR')) q('vR').onchange = e => o.ex.reach = LS.utils.clamp(+e.target.value || 110, 60, 220); q('vX').onclick = () => { o.ex.broken = false; o.ex.dmg = 0; } }
    el.querySelector('#pColor').oninput = e => o.color = e.target.value;
    el.querySelectorAll('.swatches button').forEach(b => b.onclick = () => { o.color = b.dataset.c; el.querySelector('#pColor').value = b.dataset.c; });
  }
};
