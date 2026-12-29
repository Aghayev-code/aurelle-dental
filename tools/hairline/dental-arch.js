/**
 * Dental arch: fourteen teeth standing on a horseshoe plinth, molars broad,
 * incisors thin. The tooth nearest the pointer rises out of the arch and its
 * neighbours follow less and less, as an examiner lifts one out of the row.
 * At rest the front six stand a little proud: the curve a smile shows.
 * The slider is how far a neighbour still feels the pull, in teeth.
 *
 * The pattern: a field along a curve. One spring per tooth, a falloff by
 * position in the row, and a hit test against each tooth's own rest top.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, proj, ringAt, rrect, run, unproj,
  seg, spring, stepS, flatDot, mk, place, pointer, put, register, disposer, solid,
} = HL;

const LIFT = 27, A = 47, B = 66, PB = 7;
// [width along the arch, depth across it, rest height] from the midline back
const TEETH = [[13, 8, 21], [10, 7.6, 19], [11, 10, 23], [10.5, 12.5, 16], [10.5, 12.5, 14.5], [16, 15.5, 12.5], [15, 15, 11]];
const NAMES = ["central incisor", "lateral incisor", "canine", "first premolar", "second premolar", "first molar", "second molar"];

/** A point on the arch, s units from the midline, with the angle of its outward normal. */
function onArch(s) {
  let t = 0, d = 0;
  while (d < Math.abs(s)) { d += Math.hypot(A * Math.cos(t), B * Math.sin(t)) * 0.004; t += 0.004; }
  t *= Math.sign(s);
  return [A * Math.sin(t), B * Math.cos(t), Math.atan2(Math.sin(t) / A, Math.cos(t) / B)];
}
/** A rounded footprint, turned by a and moved to x, y. The arch opens towards the viewer. */
function footprint(w, d, r, x, y, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return rrect(-w / 2, -d / 2, w / 2, d / 2, r, 5).map((q) => ({
    u: x + q.u * c + q.v * s, v: -(y - q.u * s + q.v * c),
    nu: q.nu * c + q.nv * s, nv: -(-q.nu * s + q.nv * c),
  }));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(10, 0.6, 2.28);
  const teeth = [];
  let at = 0;
  TEETH.forEach(([w, d, h], i) => {
    for (const side of [1, -1]) {
      const [x, y, a] = onArch(side * (at + w / 2));
      const f = (kw, kd, r) => footprint((w - 1) * kw, d * kd, r, x, y, a);
      const K = i === 2 ? 0.34 : i < 2 ? 0.98 : 0.74;       // the edge: a blade, a point, or a table
      teeth.push({
        i, side, x, y: -y, h, neck: f(0.66, 0.72, 2.6), belly: f(1, 1, i < 3 ? 2.4 : 4.6),
        top: f(K, i < 3 ? 0.3 : 0.72, i < 3 ? 1.1 : 3.4), inner: f(K * 0.8, i < 3 ? 0.12 : 0.52, i < 3 ? 0.4 : 2.4), a,
      });
    }
    at += w;
  });
  // The row position runs from the right second molar round to the left one.
  teeth.forEach((q) => { q.n = q.side > 0 ? q.i : -1 - q.i; q.rest = q.i < 3 ? 5 : 0; q.sp = spring(q.rest); });
  fit(C, teeth.flatMap((q) => [[q.x, q.y, -PB], [q.x, q.y, q.h + LIFT * 0.7]]), 200, 166);
  const P = proj(C), front = facing(C);
  let reach = value, chosen = null;

  const g = mk("g", {}, svg);
  // The plinth is one horseshoe: an outer curve and an inner one, joined at the heels.
  const band = (off, n = 72) => Array.from({ length: n + 1 }, (_, k) => { const [x, y, a] = onArch((k / n * 2 - 1) * (at + 2)); return [x + Math.sin(a) * off, -(y + Math.cos(a) * off)]; });
  // The heels are rounded, so the plinth has no corner to draw.
  const cap = (dir, o, n = 12) => Array.from({ length: n - 1 }, (_, k) => {
    const [x, y, a] = onArch(dir * (at + 2)), t = ((k + 1) / n) * Math.PI;
    const p = o * Math.cos(t), e = o * Math.sin(t);
    return [x + Math.sin(a) * p + dir * Math.cos(a) * e, -(y + Math.cos(a) * p - dir * Math.sin(a) * e)];
  });
  const base = (o) => [...band(o), ...cap(1, o), ...band(-o).reverse(), ...cap(-1, o).reverse()];
  const flat = (pts, z) => pts.map(([x, y]) => P(x, y, z)), rim = base(12);
  mk("path", { class: "sil", d: poly(flat(rim, -PB)) }, g);
  // The wall between the two outlines: one plate per step, then the outer edge of each heel.
  mk("path", { class: "fo", d: rim.map((p, k) => { const q = rim[(k + 1) % rim.length]; return poly([P(...p, -PB), P(...q, -PB), P(...q, 0), P(...p, 0)]); }).join("") }, g);
  for (const half of [rim.filter((p) => p[0] < 0), rim.filter((p) => p[0] >= 0)]) {
    const xs = half.map((p) => P(...p, 0)[0]), l = half[xs.indexOf(Math.min(...xs))], rr = half[xs.indexOf(Math.max(...xs))];
    const outer = half[0][0] < 0 ? l : rr;
    mk("path", { class: "sil", d: seg(P(...outer, -PB), P(...outer, 0)) }, g);
  }
  mk("path", { class: "sil", d: poly(flat(rim, 0)) }, g);
  mk("path", { class: "nf lo", d: poly(flat(base(10), 0)) }, g);

  teeth.sort((a, b) => P(a.x, a.y, 0)[1] - P(b.x, b.y, 0)[1]);
  teeth.forEach((q) => { q.el = solid(g); });
  const lead = teeth.find((q) => q.n === 0), dot = flatDot(g, C, 0.95, "dot");

  // A back tooth carries its groove: one line across the table, the feature that tells it from a block.
  const fissure = (q, h) => {
    const w = TEETH[q.i][0] * 0.24, c = Math.cos(q.a), k = Math.sin(q.a);
    return seg(P(q.x - w * c, q.y - w * k, h), P(q.x + w * c, q.y + w * k, h));
  };
  function draw(q) {
    if (q.sp.x === q.drawn) return;
    q.drawn = q.sp.x;
    const z = q.sp.x, h = q.h + z;
    put(q.el, { sil: poly(hull(ringAt(P, q.neck, z).concat(ringAt(P, q.belly, z + q.h * (q.i < 2 ? 0.7 : 0.6)), ringAt(P, q.top, h)))), crease: q.i > 2 ? open(ringAt(P, run(q.inner, front), h)) + fissure(q, h) : open(ringAt(P, run(q.inner, front), h)) });
  }
  function drawDot() { const q = chosen ?? lead; place(dot, P(q.x, q.y, q.h + q.sp.x)); if (dot.previousSibling !== q.el.g) q.el.g.after(dot); }

  const loop = register(stage, (dt) => {
    let moving = false;
    for (const q of teeth) { if (stepS(q.sp, dt)) moving = true; draw(q); }
    drawDot();
    return moving;
  });
  bag.add(loop.unregister);

  function retarget() {
    for (const q of teeth) {
      const d = chosen ? Math.abs(q.n - chosen.n) : 0;
      q.sp.t = chosen ? LIFT * clamp(Math.exp(-(d * d) / (reach * reach)), 0, 1) : q.rest;
      q.el.sil.classList.toggle("hi", q === (chosen ?? lead));
    }
    read.textContent = chosen ? `${chosen.side > 0 ? "left" : "right"} ${NAMES[chosen.i]}` : "rest";
    loop.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      let best = null, near = 26;
      for (const q of teeth) { const [x, y] = unproj(C, sx, sy, q.h * 0.6 + q.rest), d = Math.hypot(x - q.x, y - q.y); if (d < near) { near = d; best = q; } }
      if (best !== chosen) { chosen = best; retarget(); }
    },
    leave: () => { chosen = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (chosen) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "dental-arch",
  means: "One tooth rises out of the arch under the pointer and its neighbours follow.",
  rules: [1, 3, 5, 9],
  range: [0.7, 1.35, 2.4],
  tour: [[200, 92], [120, 170], [292, 150], null],
  mount,
});
