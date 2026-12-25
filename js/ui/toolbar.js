// Tools grouped in categories; tap a category to open/close its tools.
LS.toolbar = {
  cats: {
    select: { label: 'Select', icon: '<path d="M5 3l14 8-6 2-2 6z"/>', items: [['tool', 'select', 'Move shapes'], ['tool', 'hand', 'Pan world']] },
    shapes: { label: 'Shapes', icon: '<rect x="3" y="11" width="9" height="9"/><circle cx="16" cy="8" r="5"/>', items: [['add', 'circle', 'Circle'], ['add', 'rect', 'Rectangle'], ['add', 'triangle', 'Triangle'], ['add', 'pentagon', 'Polygon']] },
    edit: { label: 'Edit', icon: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>', items: [['act', 'points', 'Edit points'], ['act', 'props', 'Properties'], ['act', 'dup', 'Duplicate'], ['act', 'delete', 'Delete shape'], ['attach', 'front', 'Attach in front'], ['attach', 'behind', 'Attach behind'], ['attach', 'detach', 'Detach']] },
    people: { label: 'People', icon: '<circle cx="12" cy="5" r="3"/><path d="M12 8v8M6 11l6-2 6 2M9 22l3-6 3 6"/>', items: [['npc', 'person', 'Add person'], ['npc', 'creature', 'Add creature'], ['npc', 'edit', 'Edit person'], ['npc', 'del', 'Remove person']] },
    buildings: { label: 'Buildings', icon: '<path d="M4 21V9l8-6 8 6v12zM9 21v-6h6v6"/>', items: [] },
    vehicles: { label: 'Vehicles', icon: '<path d="M3 16v-4l3-5h9l3 5h3v4z"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>', items: Object.entries(LS.vehicles.types).map(([k, t]) => ['veh', k, t[0]]) },
    erase: { label: 'Eraser', icon: '<path d="M4 16l9-10 7 7-7 7H8zM9 11l7 7"/>', items: [] },
    matter: { label: 'Matter', icon: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>', items: [['cat', 'matter', 'Add matter'], ['clear', 'all', 'Clear all matter']] },
    camera: { label: 'Camera', icon: '<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13" r="3"/>', items: [['cam', 'frame', () => LS.recorder.showFrame ? 'Hide frame' : 'Show frame'], ['cam', 'ratio', () => 'Ratio ' + LS.recorder.ratio], ['cam', 'record', () => LS.recorder.active ? 'Stop recording' : 'Record']] },
    animate: { label: 'Animate', icon: '<circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z"/>', items: [['scene', 'save', 'Save start of scene'], ['scene', 'reset', 'Reset to start'], ['scene', 'speed', () => 'Speed x' + LS.scene.speed], ['cam', 'record', () => LS.recorder.active ? 'Stop recording' : 'Record']] }
  },
  open: null,
  init() {
    const rail = document.getElementById('rail'), fly = document.getElementById('fly');
    rail.innerHTML = Object.entries(this.cats).map(([k, c]) => `<button class="cat" data-cat="${k}" aria-pressed="false"><svg viewBox="0 0 24 24">${c.icon}</svg>${c.label}</button>`).join('');
    rail.onclick = e => { const b = e.target.closest('.cat'); if (!b) return; const k = b.dataset.cat; if (k === 'erase') { const on = LS.input.tool !== 'erase'; if (this.open) this.toggle(this.open); LS.input.tool = on ? 'erase' : 'select'; b.setAttribute('aria-pressed', on); document.getElementById('world').style.cursor = on ? 'crosshair' : ''; return; } if (LS.input.tool === 'erase') { LS.input.tool = 'select'; document.querySelector('[data-cat=erase]').setAttribute('aria-pressed', false); document.getElementById('world').style.cursor = ''; } if (k === 'shapes' || k === 'vehicles' || k === 'buildings') { if (this.open) this.toggle(this.open); LS.catalog.open(k); } else this.toggle(k); };
    fly.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const { t, v } = b.dataset, s = LS.selected;
      if (t === 'cat') { this.toggle(this.open); return LS.catalog.open(v); }
      if (t === 'act' && v === 'dup') return LS.duplicate();
      if (t === 'act' && v === 'flip') return s && s.veh ? LS.vehicles.flip(s) : alert('Select a vehicle first.');
      if (t === 'tool') { LS.input.tool = v === 'erase' && LS.input.tool === 'erase' ? 'select' : v; this.render(); document.getElementById('world').style.cursor = LS.input.tool === 'hand' ? 'grab' : LS.input.tool === 'erase' ? 'crosshair' : ''; }
      if (t === 'add') { const c = LS.camera.toWorld(LS.camera.W / 2, LS.camera.H * .3); LS.select(LS.shapes.add(v, c.x + (Math.random() - .5) * 60, Math.min(c.y, -120))); }
      if (t === 'npc') { const n = LS.npc.selected;
        if (v === 'person' || v === 'creature') { LS.maker.open(v); this.toggle(this.open); }
        else if (!n) alert('Tap a person first.'); else if (v === 'grab') LS.npc.hold(n); else if (v === 'lift') { if (n.holding) n.holding.high = !n.holding.high; else alert('Grab something first.'); }
        else if (v === 'edit') LS.panel.toggle(true); else LS.npc.remove(n); }
      if (t === 'attach') { if (v !== 'detach') { LS.joints.start(v === 'front'); this.toggle(this.open); } else if (!s) alert('Select a shape first.'); else LS.joints.detach(s); }
      if (t === 'scene') { if (v === 'save') { LS.scene.save(); alert('Start of scene saved.'); } if (v === 'reset') LS.scene.reset(); if (v === 'speed') LS.scene.cycle(); this.render(); }
      if (t === 'veh') LS.vehicles.add(v);
      if (t === 'clear') LS.particles.clear();
      if (t === 'emit') { const c = LS.camera.toWorld(LS.camera.W / 2, LS.camera.H * .3); LS.particles.burst(v, c.x, Math.min(c.y, -150)); }
      if (t === 'cam') { const R = LS.recorder; if (v === 'frame') R.showFrame = !R.showFrame; if (v === 'ratio' && !R.active) R.cycle(); if (v === 'record') R.active ? R.stop() : R.start(); this.render(); }
      if (t === 'act') { if (v === 'props') LS.panel.toggle(true); else if (!s) alert('Select a shape first.'); else if (v === 'points') LS.editor.start(s); else if (v === 'delete') LS.model.remove(s); }
    };
  },
  toggle(k) { this.open = this.open === k ? null : k; document.querySelectorAll('.cat').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === this.open)); this.render(); },
  render() {
    const fly = document.getElementById('fly'), c = this.cats[this.open];
    LS.joints.sync();
    if (!c) return fly.classList.add('hidden'); fly.classList.remove('hidden');
    fly.innerHTML = (c.soon ? '<p>Coming in the next update.</p>' : c.items.map(i => `<button data-t="${i[0]}" data-v="${i[1]}" aria-pressed="${i[0] === 'tool' && LS.input.tool === i[1]}">${typeof i[2] === 'function' ? i[2]() : i[2]}</button>`).join('')) ;
  }
};
