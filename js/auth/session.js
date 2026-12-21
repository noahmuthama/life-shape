LS.session = {
  get() { try { return JSON.parse(localStorage.getItem('ls-user')); } catch (e) { return null; } },
  set(u) { localStorage.setItem('ls-user', JSON.stringify(u)); },
  clear() { localStorage.removeItem('ls-user'); }
};
