// Elements + reaction registry. Add a new element or reaction here (or from a future editor) and it works everywhere.
LS.elements = {
  water: { kind: 'liquid', color: '#2f7bff', visc: .05, T0: 20, above: [100, 'steam'], label: 'Water' },
  oil:   { kind: 'liquid', color: '#8a6a1a', visc: .4,  T0: 20, above: [250, 'smoke'], label: 'Oil' },
  lava:  { kind: 'liquid', color: '#ff5a1f', visc: .85, T0: 1200, label: 'Lava' },
  steam: { kind: 'gas', color: '#d5deec', rise: .12, T0: 110, below: [95, 'water'], label: 'Steam' },
  smoke: { kind: 'gas', color: '#444', rise: .08, T0: 200, life: 4000, label: 'Smoke' }
};
LS.reactions = {
  list: [{ a: 'water', b: 'lava', chance: .25, run(p, q) { p.T = 130; q.T -= 40; } }], // water touching lava flashes to steam
  add(r) { this.list.push(r); },
  try(p, q) { for (const r of this.list) { if (((p.k === r.a && q.k === r.b) || (p.k === r.b && q.k === r.a)) && Math.random() < r.chance) { const [x, y] = p.k === r.a ? [p, q] : [q, p]; r.run(x, y); return; } }
}
};
