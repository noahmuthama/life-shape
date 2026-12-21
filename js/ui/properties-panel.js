LS.panel = {
  show(o) {
    const el = document.getElementById('propsBody');
    if (!o) { el.innerHTML = '<p class="empty">Select a shape to change its weight, state and colour.</p>'; return; }
    el.innerHTML = `<label>Weight: <span id="wv">${o.weight}</span></label><input type="range" id="pW" min="1" max="100" value="${Math.min(100, o.weight)}">
      <label for="pS">State of matter</label><select id="pS">${Object.entries(LS.states.list).map(([k, v]) => `<option value="${k}" ${k === o.state ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <label>Colour</label>${LS.colorPicker.html(o.color)}
      <button class="btn ghost" id="pDel" style="margin-top:1.2rem;width:100%;color:var(--danger);border-color:var(--danger)">Delete shape</button>`;
    el.querySelector('#pW').oninput = e => { LS.model.setWeight(o, +e.target.value); el.querySelector('#wv').textContent = e.target.value; };
    el.querySelector('#pS').onchange = e => LS.model.setState(o, e.target.value);
    el.querySelector('#pColor').oninput = e => o.color = e.target.value;
    el.querySelectorAll('.swatches button').forEach(b => b.onclick = () => { o.color = b.dataset.c; el.querySelector('#pColor').value = b.dataset.c; });
    el.querySelector('#pDel').onclick = () => { LS.model.remove(o); LS.select(null); };
  }
};
