LS.utils = {
  uid: () => Math.random().toString(36).slice(2, 10),
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  isEmail: s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
};
