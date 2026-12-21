LS.toolbar = {
  init() {
    const tools = document.getElementById('tools');
    tools.addEventListener('click', e => {
      const t = e.target.closest('.tool'); if (!t) return;
      if (t.dataset.tool) { LS.input.tool = t.dataset.tool; tools.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', b === t)); document.getElementById('world').style.cursor = t.dataset.tool === 'select' ? '' : 'grab'; }
      if (t.dataset.add) { const c = LS.camera.toWorld(LS.camera.W / 2, LS.camera.H * .25); LS.select(LS.shapes.add(t.dataset.add, c.x + (Math.random() - .5) * 60, Math.min(c.y, -120))); }
    });
  }
};
