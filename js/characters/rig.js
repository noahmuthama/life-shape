// Stick person pose: a solid body for physics, with a smooth drawn skeleton (big round head, thick rounded limbs, bending knees and elbows).
LS.rig = {
  dir: (a, f, len) => ({ x: Math.sin(a) * f * len, y: Math.cos(a) * len }),
  dims(k) { const L = 17 * k.legs, T = 17 * k.torso, A = 13 * k.arms, R = 7.5 * k.head; return { L, T, A, R, H: 2 * L + T + 2 * R - 1 }; },
  // Held poses for a default body: x is forward, y is height above the ground. Hip and feet scale with leg length, the upper body with torso length.
  //        hip        chest (from hip)  neck       head        feet / knees                    hands (from neck)
  held: {
    crouch: { hip: [-8, 15], chest: [3, 9], neck: [9, 15], head: [5, 7], legs: [[-3, 0, 1], [8, 0, 1]], hands: [[21, -13], [24, -9]] },
    bend:   { hip: [-6, 32], chest: [5, 10], neck: [15, 12], head: [8, 2], legs: [[-4, 0, 1], [5, 0, 1]], hands: [[-3, -27], [2, -27]] },
    kneel:  { hip: [-3, 18], chest: [1, 9], neck: [1, 17], head: [2, 8], knees: [[[-4, 2], [-20, 2]], [[13, 19], [14, 0]]], hands: [[-3, -25], [15, -17]] },
    sit:    { hip: [-7, 3], chest: [-2, 9], neck: [-2, 17], head: [1, 8], knees: [[[7, 17], [17, 0]], [[11, 15], [22, 0]]], hands: [[-9, -18], [14, -8]] },
    lie:    { hip: [2, 4], chest: [-9, 0], neck: [-17, 0], head: [-9, 3], knees: [[[14, 14], [23, 2]], [[19, 3], [35, 2]]], hands: [[25, -2], [26, -1]] }
  },
  still(n) {
    const f = n.facing, { L, T, A, R, H } = this.dims(n.look), g = H / 2, l = L / 17, u = T / 17, p = this.held[n.stance];
    const low = ([x, y]) => ({ x: x * l * f, y: g - y * l }), hip = low(p.hip), up = ([x, y]) => ({ x: hip.x + x * u * f, y: hip.y - y * u });
    const walking = n.stance === 'crouch' && n.body && Math.abs(n.body.velocity.x) > .3, q = (n.phase || 0) * 1.6;
    const feet = walking ? [0, Math.PI].map(o => [2 + 10 * Math.cos(q + o) * f * Math.sign(n.body.velocity.x), 6 * Math.max(0, -Math.sin(q + o)), 1]) : p.legs;
    const chest = up(p.chest), neck = up(p.neck), head = { x: neck.x + p.head[0] * f * R / 7.5, y: neck.y - p.head[1] * R / 7.5 };
    const joint = (a, b, len, side) => { let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d > 2 * len) { b = { x: a.x + dx * 2 * len / d, y: a.y + dy * 2 * len / d }; dx = b.x - a.x; dy = b.y - a.y; d = 2 * len; }
      const k = Math.sqrt(Math.max(0, len * len - d * d / 4)) * side * f / d; return [a, { x: a.x + dx / 2 + dy * k, y: a.y + dy / 2 - dx * k }, b]; };
    const legs = p.knees ? p.knees.map(([k, o]) => [hip, low(k), low(o)]) : feet.map(([x, y, s]) => joint(hip, low([x, y]), L, s));
    const sh = { x: neck.x, y: neck.y + 2 }, arm = ([x, y]) => joint(sh, { x: neck.x + x * f * A / 13, y: Math.min(g - 1, neck.y - y * A / 13) }, A, -1);
    return { head, R, L, neck, hip, chest, limbs: [arm(p.hands[0]), legs[0], legs[1], arm(p.hands[1])] };
  },
  pose(n, b, t) {
    if (n.climb) { const { L, T, A, R, H } = this.dims(n.look), f = n.facing, k = Math.sin(n.phase || 0) * 5, hip = { x: -7 * f, y: H / 2 - 2 * L + 6 }, neck = { x: -5 * f, y: hip.y - T }, sh = { x: neck.x, y: neck.y + 2 };
      const arm = s => [sh, { x: sh.x + 7 * f, y: sh.y + 2 + s * k }, { x: 4 * f, y: sh.y - A + 2 + s * k }], leg = s => [hip, { x: hip.x + 12 * f, y: hip.y + 4 - s * k }, { x: 2 * f, y: hip.y + L + 2 - s * k }];
      return { head: { x: neck.x, y: neck.y - R }, R, L, neck, hip, limbs: [arm(1), leg(-1), leg(1), arm(-1)] }; }
    if (n.stance && n.stance !== 'stand') return this.still(n);
    const f = n.facing, air = !n.ground, sp = Math.min(1, Math.abs(b.velocity.x) / 2.8), ph = n.phase, c = 0, D = this.dir, { L, T, A, R, H } = this.dims(n.look);
    const hy = H / 2 - 2 * L, lean = f * sp * 4 + (air ? f * 2 : 0), hip = { x: 0, y: hy + c }, neck = { x: lean, y: hy - T + c * .9 }, head = { x: lean + f * 2, y: neck.y - R }, sh = { x: neck.x, y: neck.y + 3 };
    const add = (p, v) => ({ x: p.x + v.x, y: p.y + v.y });
    const leg = o => { let a, bend; if (n.crouch) { a = 1; bend = 1.9; } else if (air) { a = o ? .7 : -.3; bend = o ? 1 : .8; } else { a = Math.sin(ph + o * Math.PI) * .85 * sp + (o ? .17 : -.17) * (1 - sp); bend = .12 + .95 * Math.max(0, Math.cos(ph + o * Math.PI)) * sp; }
      if (n.swim) { a = Math.sin(t * .012 + o * Math.PI) * .5; bend = .3; }
      const k = add(hip, D(a, f, L)); return [hip, k, add(k, D(a - bend, f, L))]; };
    const arm = o => { let a, bend; if (air) { a = o ? -2.5 : -2; bend = .3; } else { a = -Math.sin(ph + o * Math.PI) * .8 * sp + (o ? .12 : -.12) + Math.sin(t * .003 + o) * .03; bend = .5 + .9 * sp; }
      if (n.swim) { a = sp > .2 ? t * .008 + o * Math.PI : (o ? 1.5 : -1.5) + Math.sin(t * .006) * .4; bend = .3; }
      const e = add(sh, D(a, f, A)); return [sh, e, add(e, D(a + bend, f, A))]; };
    return { head, R, L, neck, hip, limbs: [arm(1), leg(0), leg(1), arm(0)] };   // arms/legs drawn in this order so the far side sits behind
  }
};
