(function () {
  const canvas = document.getElementById('world');
  LS.world.init(); LS.renderer.init(canvas); LS.input.init(canvas); LS.toolbar.init(); LS.ui.init();
  setTimeout(() => { const h = document.getElementById('hint'); if (h) h.remove(); }, 6000);
})();
