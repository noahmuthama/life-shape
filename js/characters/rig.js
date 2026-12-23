// Stick person pose: a solid body for physics, with a smooth drawn skeleton (big round head, thick rounded limbs, bending knees and elbows).
LS.rig = {
  dir: (a, f, len) => ({ x: Math.sin(a) * f * len, y: Math.cos(a) * len }),
  dims(k) { const L = 17 * k.legs, T = 17 * k.torso, A = 13 * k.arms, R = 7.5 * k.head; return { L, T, A, R, H: 2 * L + T + 2 * R - 1 }; },
  pose(n, b, t) {
    const f = n.facing, air = !n.ground, sp = Math.min(1, Math.abs(b.velocity.x) / 2.8), ph = n.phase, c = n.crouch ? 10 * n.look.legs : 0, D = this.dir, { L, T, A, R, H } = this.dims(n.look);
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
