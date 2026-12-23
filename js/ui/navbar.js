// The only chrome left in the studio: one small menu button.
LS.ui = {
  updateZoom() { document.getElementById('zoomLbl').textContent = Math.round(LS.camera.zoom * 100) + '%'; },
  toggleTools() { const h = document.getElementById('rail').classList.toggle('hidden'); if (h) { document.getElementById('fly').classList.add('hidden'); document.getElementById('props').classList.add('hidden'); } else { LS.toolbar.render(); document.getElementById('props').classList.toggle('hidden', !LS.inspectorOpen); } },
  init() {
    const $ = id => document.getElementById(id), menu = $('menu'), u = LS.session.get();
    if (u) $('userName').textContent = '(' + (u.name || u.email) + ')';
    $('menuBtn').onclick = () => { const o = menu.classList.toggle('hidden'); $('menuBtn').setAttribute('aria-expanded', !o); };
    menu.addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('.row') && !e.target.closest('[data-theme-toggle]')) menu.classList.add('hidden'); });
    $('mLib').onclick = () => LS.library.show(); $('mInspect').onclick = () => LS.panel.toggle(); $('mHide').onclick = () => this.toggleTools();
    $('mHome').onclick = () => LS.camera.home(); $('zoomIn').onclick = () => LS.camera.zoomAt(LS.camera.W / 2, LS.camera.H / 2, 1.25); $('zoomOut').onclick = () => LS.camera.zoomAt(LS.camera.W / 2, LS.camera.H / 2, .8);
    $('mExport').onclick = () => LS.project.exportFile(); $('mImport').onclick = () => $('importFile').click(); $('importFile').onchange = e => e.target.files[0] && LS.project.importFile(e.target.files[0]);
    $('logoutBtn').onclick = () => { LS.project.save(true); LS.session.clear(); location.href = 'index.html'; };
    $('pClose').onclick = () => LS.panel.toggle(false);
    setInterval(() => this.updateZoom(), 300);
    addEventListener('keydown', e => { if (/INPUT|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase();
      if (k === 'h') this.toggleTools(); if (k === 'i') LS.panel.toggle(); if (k === 'e' && LS.selected) LS.editor.start(LS.selected); if ((k === 'delete' || k === 'backspace') && LS.selected) LS.model.remove(LS.selected); if (k === 'escape') { LS.editor.stop(); LS.input.tool = 'select'; LS.toolbar.render(); document.getElementById('world').style.cursor = ''; } });
  }
};
