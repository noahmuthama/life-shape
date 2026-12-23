// Stays logged in for 30 days (refreshed each visit).
LS.session = {
  DAYS: 30,
  get() { try { const u = JSON.parse(localStorage.getItem('ls-user')); if (!u) return null; if (u.exp && u.exp < Date.now()) { this.clear(); return null; } this.set(u); return u; } catch (e) { return null; } },
  set(u) { try { localStorage.setItem('ls-user', JSON.stringify({ name: u.name, email: u.email, exp: Date.now() + this.DAYS * 864e5 })); } catch (e) {} },
  clear() { try { localStorage.removeItem('ls-user'); } catch (e) {} }
};
