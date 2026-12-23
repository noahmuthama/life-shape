(async function () {
  const canvas = document.getElementById('world');
  try { LS.inspectorOpen = localStorage.getItem('ls-inspector') === '1'; } catch (e) {}
  LS.world.init(); LS.renderer.init(canvas); LS.input.init(canvas); LS.toolbar.init(); LS.ui.init();
  await LS.project.init();
  document.getElementById('props').classList.toggle('hidden', !LS.inspectorOpen); LS.panel.refresh();
})();
