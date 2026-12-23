// IndexedDB with a localStorage backup, so work survives closing the page.
LS.store = {
  db: null,
  open() { return this.db || (this.db = new Promise(res => { try { const r = indexedDB.open('life-shape', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } })); },
  async get(k) {
    let a = null, b = null; try { a = JSON.parse(localStorage.getItem('kv:' + k)); } catch (e) {}
    const db = await this.open();
    if (db) b = await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); });
    return (a && b) ? (a.t >= b.t ? a : b) : (a || b);
  },
  async set(k, v) {
    try { localStorage.setItem('kv:' + k, JSON.stringify(v)); } catch (e) {}
    const db = await this.open(); if (db) db.transaction('kv', 'readwrite').objectStore('kv').put(v, k);
  }
};
