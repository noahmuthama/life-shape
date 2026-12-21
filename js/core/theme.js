(function () {
  const root = document.documentElement;
  function set(t) { root.dataset.theme = t; try { localStorage.setItem('ls-theme', t); } catch (e) {} const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#0b1838' : '#1f5bff'; }
  document.addEventListener('click', e => { if (e.target.closest('[data-theme-toggle]')) set(root.dataset.theme === 'dark' ? 'light' : 'dark'); });
})();
