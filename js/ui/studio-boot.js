(async function () {
  const canvas = document.getElementById('world');
  // keep the studio exactly as tall as the visible screen, so browser bars can't hide the toolbar
  const fit = () => { document.body.style.height = innerHeight + 'px'; };
  fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300)); addEventListener('pageshow', fit);
  try { LS.inspectorOpen = localStorage.getItem('ls-inspector') === '1'; } catch (e) {}
  LS.world.init(); LS.renderer.init(canvas); LS.input.init(canvas); LS.toolbar.init(); LS.ui.init();
  await LS.project.init();
  document.getElementById('props').classList.toggle('hidden', !LS.inspectorOpen); LS.panel.refresh();
})();
