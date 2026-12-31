// Reference stick figures for each step, drawn in a 200 x 140 box (ground at y = 120).
// Each figure has a start pose `a` and the pose itself `b`; the page animates between them.
// Keys: h head, s shoulders, m mid-spine, p hips, e/w elbow and wrist, k/a knee and ankle.
// 1 is the near side, 2 the far side. s1/s2 and p1/p2 spread the shoulders and hips in front and top views.

const allFours = { s: [145, 70], p: [75, 70], k1: [75, 118], a1: [38, 118], e1: [147, 95], w1: [150, 118] }
const lying = { h: [28, 110], s: [48, 113], p: [100, 113], e1: [74, 116], w1: [98, 117] }
const kneesUp = { ...lying, k1: [128, 84], a1: [146, 118] }
const flat = { ...lying, k1: [136, 114], a1: [172, 116] }
const above = { h: [100, 22], s: [100, 42], s1: [88, 42], s2: [112, 42], p: [100, 88], p1: [93, 88], p2: [107, 88], e1: [64, 44], w1: [40, 46], e2: [136, 44], w2: [160, 46] }
const twistMid = { ...above, k1: [93, 108], a1: [93, 128], k2: [107, 108], a2: [107, 128] }
const twistSide = { ...above, k1: [124, 100], a1: [118, 124], k2: [134, 92], a2: [130, 116] }
const front = { h: [100, 20], s: [100, 38], s1: [86, 38], s2: [114, 38], p: [100, 76], p1: [92, 76], p2: [108, 76], k1: [92, 98], a1: [92, 120], k2: [108, 98], a2: [108, 120], e1: [82, 56], w1: [82, 74], e2: [118, 56], w2: [118, 74] }
const reach = { ...front, e1: [83, 22], w1: [86, 3], e2: [117, 22], w2: [114, 3] }
const warrior = { h: [100, 30], s: [100, 48], s1: [86, 48], s2: [114, 48], p: [100, 84], p1: [92, 84], p2: [108, 84], k1: [72, 102], a1: [50, 120], k2: [148, 94], a2: [150, 120], e1: [64, 48], w1: [42, 48], e2: [136, 48], w2: [158, 48] }
const sideStand = { h: [100, 20], s: [100, 38], p: [100, 76], k1: [100, 98], a1: [100, 120], e1: [101, 56], w1: [102, 74] }
const chair = { h: [103, 36], s: [98, 52], p: [82, 86], k1: [112, 96], a1: [100, 120], e1: [118, 42], w1: [134, 28] }
const flip = o => Object.fromEntries(Object.entries(o).map(([k, [x, y]]) => [k, [200 - x, y]]))

export const FIGS = {
  'frame:lying': { a: flat, b: flat, view: 'Lie like this, side-on' },
  'frame:standing': { a: front, b: front, view: 'Stand like this, facing the phone' },
  'Cat-cow': { a: { ...allFours, h: [164, 90], m: [110, 44] }, b: { ...allFours, h: [170, 54], m: [110, 92] }, view: 'Side view' },
  'Bridge': { a: kneesUp, b: { ...lying, s: [50, 112], p: [102, 84], k1: [134, 80], a1: [146, 118] }, view: 'Side view' },
  'Knees to chest': { a: kneesUp, b: { ...lying, k1: [80, 80], a1: [114, 86], e1: [60, 94], w1: [82, 82] }, view: 'Side view' },
  'Lying twist': { a: twistMid, b: twistSide, view: 'From above', top: true },
  'Lying twist, other side': { a: twistMid, b: flip(twistSide), view: 'From above', top: true },
  'Rest': { a: flat, b: flat, view: 'Side view' },
  'Mountain reach': { a: front, b: reach, view: 'Front view' },
  'Chair': { a: sideStand, b: chair, view: 'Side view' },
  'Warrior two': { a: front, b: warrior, view: 'Front view' },
  'Warrior two, other side': { a: front, b: flip(warrior), view: 'Front view' },
  'Standing breath': { a: front, b: front, view: 'Front view' }
}

function fill(o) {
  const f = { ...o }
  f.s1 ??= f.s; f.s2 ??= f.s; f.p1 ??= f.p; f.p2 ??= f.p
  f.m ??= [(f.s[0] + f.p[0]) / 2, (f.s[1] + f.p[1]) / 2]
  f.e2 ??= f.e1; f.w2 ??= f.w1; f.k2 ??= f.k1; f.a2 ??= f.a1
  return f
}
// The figure at t between 0 (start) and 1 (the pose), as SVG path strings.
export function figureAt(fig, t) {
  const A = fill(fig.a), B = fill(fig.b), q = {}
  for (const k in A) q[k] = [A[k][0] + (B[k][0] - A[k][0]) * t, A[k][1] + (B[k][1] - A[k][1]) * t]
  const line = (...ks) => 'M' + ks.map(k => q[k][0].toFixed(1) + ' ' + q[k][1].toFixed(1)).join('L')
  return {
    far: line('s2', 'e2', 'w2') + line('p2', 'k2', 'a2'),
    near: line('s1', 'e1', 'w1') + line('p1', 'k1', 'a1') + line('s1', 's2') + line('p1', 'p2'),
    side: !fig.a.s2,
    spine: line('h', 's') + `M${q.s[0].toFixed(1)} ${q.s[1].toFixed(1)}Q${q.m[0].toFixed(1)} ${q.m[1].toFixed(1)} ${q.p[0].toFixed(1)} ${q.p[1].toFixed(1)}`,
    head: q.h
  }
}
