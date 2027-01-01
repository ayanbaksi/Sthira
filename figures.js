// Reference stick figures, one per pose id in coach.js, drawn in a 200 x 140 box (ground at y = 120).
// Each figure has a start pose `a` and the pose itself `b`; the page animates between them.
// Keys: h head, s shoulders, m mid-spine, p hips, e/w elbow and wrist, k/a knee and ankle.
// 1 is the near side, 2 the far side. s1/s2 and p1/p2 spread the shoulders and hips in front and top views.

const allFours = { h: [166, 66], s: [145, 70], p: [75, 70], k1: [75, 118], a1: [38, 118], e1: [147, 95], w1: [150, 118] }
const lying = { h: [28, 110], s: [48, 113], p: [100, 113], e1: [74, 116], w1: [98, 117] }
const kneesUp = { ...lying, k1: [128, 84], a1: [146, 118] }
const flat = { ...lying, k1: [136, 114], a1: [172, 116] }
const prone = { h: [172, 108], s: [152, 113], p: [100, 114], k1: [64, 115], a1: [28, 116], e1: [150, 104], w1: [146, 118] }
const above = { h: [100, 22], s: [100, 42], s1: [88, 42], s2: [112, 42], p: [100, 88], p1: [93, 88], p2: [107, 88], e1: [64, 44], w1: [40, 46], e2: [136, 44], w2: [160, 46] }
const twistMid = { ...above, k1: [93, 108], a1: [93, 128], k2: [107, 108], a2: [107, 128] }
const front = { h: [100, 20], s: [100, 38], s1: [86, 38], s2: [114, 38], p: [100, 76], p1: [92, 76], p2: [108, 76], k1: [92, 98], a1: [92, 120], k2: [108, 98], a2: [108, 120], e1: [82, 56], w1: [82, 74], e2: [118, 56], w2: [118, 74] }
const reach = { ...front, e1: [83, 22], w1: [86, 3], e2: [117, 22], w2: [114, 3] }
const sideStand = { h: [100, 20], s: [100, 38], p: [100, 76], k1: [100, 98], a1: [100, 120], e1: [101, 56], w1: [102, 74] }
const sitTall = { h: [60, 52], s: [60, 72], p: [60, 112], k1: [110, 114], a1: [160, 116], e1: [72, 92], w1: [90, 106] }
const crossLegs = { h: [100, 48], s: [100, 66], s1: [86, 66], s2: [114, 66], p: [100, 108], p1: [94, 108], p2: [106, 108], k1: [58, 106], a1: [96, 116], k2: [142, 106], a2: [104, 116] }

export const FIGS = {
  'frame:lying': { up: true, a: flat, b: flat, view: 'Lie or sit side-on like this' },
  'frame:standing': { a: front, b: front, view: 'Stand like this, facing the phone' },
  catcow: { a: { ...allFours, h: [164, 90], m: [110, 44] }, b: { ...allFours, h: [170, 54], m: [110, 92] }, view: 'Side view' },
  bridge: { up: true, a: kneesUp, b: { ...lying, s: [50, 112], p: [102, 84], k1: [134, 80], a1: [146, 118] }, view: 'Side view' },
  kneeschest: { up: true, a: kneesUp, b: { ...lying, k1: [80, 80], a1: [114, 86], e1: [60, 94], w1: [82, 82] }, view: 'Side view' },
  twist: { a: twistMid, b: { ...above, k1: [124, 100], a1: [118, 124], k2: [134, 92], a2: [130, 116] }, view: 'From above', top: true },
  child: { a: allFours, b: { h: [140, 110], s: [122, 104], p: [62, 98], k1: [80, 118], a1: [40, 118], e1: [146, 112], w1: [170, 118] }, view: 'Side view' },
  downdog: { a: allFours, b: { h: [138, 96], s: [130, 78], p: [94, 38], k1: [74, 80], a1: [56, 118], e1: [146, 98], w1: [162, 118] }, view: 'Side view' },
  cobra: { a: prone, b: { ...prone, h: [156, 62], s: [144, 82], e1: [152, 100], w1: [146, 118] }, view: 'Side view' },
  plank: { a: allFours, b: { h: [162, 78], s: [142, 84], p: [92, 96], k1: [60, 104], a1: [28, 114], e1: [143, 101], w1: [144, 118] }, view: 'Side view' },
  seatedfold: { a: sitTall, b: { ...sitTall, h: [124, 96], s: [104, 92], e1: [124, 102], w1: [152, 110] }, view: 'Side view' },
  butterfly: { a: { ...crossLegs, e1: [80, 86], w1: [96, 112], e2: [120, 86], w2: [104, 112] }, b: { ...crossLegs, k1: [56, 112], k2: [144, 112], e1: [80, 86], w1: [96, 112], e2: [120, 86], w2: [104, 112] }, view: 'Front view' },
  lunge: { a: allFours, b: { h: [110, 36], s: [106, 56], p: [102, 96], k1: [140, 92], a1: [140, 120], k2: [68, 118], a2: [32, 118], e1: [112, 34], w1: [118, 14] }, view: 'Side view' },
  pigeon: { a: allFours, b: { h: [102, 44], s: [100, 62], p: [96, 104], k1: [128, 112], a1: [104, 116], k2: [60, 113], a2: [26, 116], e1: [112, 86], w1: [120, 112] }, view: 'Side view' },
  threadneedle: { a: allFours, b: { h: [158, 110], s: [140, 102], p: [75, 70], k1: [75, 118], a1: [38, 118], e1: [146, 114], w1: [118, 116], e2: [150, 96], w2: [162, 118] }, view: 'Side view' },
  locust: { a: { ...prone, e1: [128, 114], w1: [104, 115] }, b: { h: [168, 86], s: [150, 98], p: [100, 112], k1: [64, 106], a1: [30, 94], e1: [128, 102], w1: [106, 98] }, view: 'Side view' },
  boat: { a: sitTall, b: { h: [54, 54], s: [62, 72], p: [92, 110], k1: [122, 86], a1: [152, 60], e1: [88, 80], w1: [114, 80] }, view: 'Side view' },
  rest: { up: true, a: flat, b: flat, view: 'Side view' },
  seatedbreath: { a: { ...crossLegs, e1: [74, 88], w1: [62, 102], e2: [126, 88], w2: [138, 102] }, b: { ...crossLegs, e1: [74, 88], w1: [62, 102], e2: [126, 88], w2: [138, 102] }, view: 'Front view' },
  reach: { a: front, b: reach, view: 'Front view' },
  fold: { a: sideStand, b: { h: [114, 110], s: [112, 96], p: [96, 68], k1: [99, 96], a1: [100, 120], e1: [120, 106], w1: [118, 118] }, view: 'Side view' },
  chair: { a: sideStand, b: { h: [103, 36], s: [98, 52], p: [82, 86], k1: [112, 96], a1: [100, 120], e1: [118, 42], w1: [134, 28] }, view: 'Side view' },
  squat: { a: sideStand, b: { h: [100, 46], s: [94, 62], p: [76, 96], k1: [112, 98], a1: [100, 120], e1: [116, 64], w1: [138, 64] }, view: 'Side view' },
  warrior2: { a: front, b: { h: [100, 30], s: [100, 48], s1: [86, 48], s2: [114, 48], p: [100, 84], p1: [92, 84], p2: [108, 84], k1: [72, 102], a1: [50, 120], k2: [148, 94], a2: [150, 120], e1: [64, 48], w1: [42, 48], e2: [136, 48], w2: [158, 48] }, view: 'Front view' },
  tree: { a: front, b: { ...front, k1: [70, 90], a1: [100, 98], e1: [86, 22], w1: [98, 4], e2: [114, 22], w2: [102, 4] }, view: 'Front view' },
  triangle: { a: front, b: { h: [146, 58], s: [128, 64], s1: [124, 54], s2: [132, 74], p: [100, 80], p1: [92, 80], p2: [108, 80], k1: [72, 100], a1: [54, 120], k2: [126, 100], a2: [146, 120], e1: [124, 36], w1: [124, 18], e2: [136, 90], w2: [140, 106] }, view: 'Front view' },
  garland: { a: front, b: { h: [100, 48], s: [100, 66], s1: [88, 66], s2: [112, 66], p: [100, 104], p1: [92, 104], p2: [108, 104], k1: [62, 92], a1: [80, 120], k2: [138, 92], a2: [120, 120], e1: [78, 84], w1: [98, 80], e2: [122, 84], w2: [102, 80] }, view: 'Front view' },
  sidestretch: { a: reach, b: { ...front, h: [116, 24], s: [108, 40], s1: [95, 36], s2: [121, 45], e1: [106, 16], w1: [128, 6], e2: [138, 30], w2: [132, 8] }, view: 'Front view' },
  shoulderrolls: { a: front, b: { ...front, s1: [86, 31], s2: [114, 31], e1: [80, 50], w1: [81, 68], e2: [120, 50], w2: [119, 68] }, view: 'Front view' },
  breath: { a: front, b: front, view: 'Front view' }
}

function fill(o, flip) {
  const f = {}
  for (const k in o) f[k] = flip ? [200 - o[k][0], o[k][1]] : o[k]
  f.s1 ??= f.s; f.s2 ??= f.s; f.p1 ??= f.p; f.p2 ??= f.p
  f.m ??= [(f.s[0] + f.p[0]) / 2, (f.s[1] + f.p[1]) / 2]
  f.e2 ??= f.e1; f.w2 ??= f.w1; f.k2 ??= f.k1; f.a2 ??= f.a1
  return f
}
const n1 = v => v.toFixed(1)
const line = (...ps) => 'M' + ps.map(p => n1(p[0]) + ' ' + n1(p[1])).join('L')
// Where the toes go: along the floor when standing on the foot, up when lying face up, else in line with the shin.
function toes(k, a, face, up, front, side) {
  const dx = a[0] - k[0], dy = a[1] - k[1], d = Math.hypot(dx, dy) || 1
  if (front) return [a[0] + side * 7, a[1] + 1]
  if (Math.abs(dy) > Math.abs(dx) && dy > 0) return [a[0] + face * 11, a[1] + 1]
  if (up) return [a[0] + dx / d * 2, a[1] - 10]
  return [a[0] + dx / d * 9, a[1] + dy / d * 9 + 1]
}
// The body at t between 0 (start) and 1 (the pose). parts are [path, width, far side?], drawn in order. flip mirrors it for the other side.
export function figureAt(fig, t, flip) {
  const A = fill(fig.a, flip), B = fill(fig.b, flip), q = {}
  for (const k in A) q[k] = [A[k][0] + (B[k][0] - A[k][0]) * t, A[k][1] + (B[k][1] - A[k][1]) * t]
  const side = !fig.a.s2, face = (fig.face || 1) * (flip ? -1 : 1), out = flip ? -1 : 1
  const limb = (n, far) => {
    const p = q['p' + n], k = q['k' + n], a = q['a' + n], s = q['s' + n], e = q['e' + n], w = q['w' + n], o = n === 1 ? -out : out
    return [[line(p, k), 11, far], [line(k, a), 8, far], [line(a, toes(k, a, face, fig.up, !side && !fig.top, o)), 6, far], [line(s, e), 7.5, far], [line(e, w), 6, far]]
  }
  const torso = `M${n1(q.s[0])} ${n1(q.s[1])}Q${n1(q.m[0])} ${n1(q.m[1])} ${n1(q.p[0])} ${n1(q.p[1])}`
  const body = side ? [[torso, 15]] : [[line(q.s1, q.s2, q.p2, q.p1, q.s1) + 'Z', 9, false, true]]
  const neck = [line(q.h, q.s), 7]
  return { parts: [...limb(2, side), ...(side ? [neck, ...body, ...limb(1)] : [...body, neck, ...limb(1)])], head: q.h }
}
export const PARTS = 12 // limbs 5 + 5, neck, torso
const matRect = fig => fig.top ? '<rect x="62" y="6" width="76" height="128" rx="8" opacity=".45"/>' : '<rect x="12" y="122" width="176" height="5" rx="2"/>'
export const partAttrs = ([d, w, far, solid]) => ({ d, 'stroke-width': w, class: (far ? 'far' : '') + (solid ? ' solid' : '') })
// A still picture of the pose, as SVG markup, for lists and cards.
export function figureSVG(id, flip) {
  const fig = FIGS[id]; if (!fig) return ''
  const f = figureAt(fig, 1, flip)
  return `<svg class="fig" viewBox="0 -8 200 142" aria-hidden="true">${matRect(fig)}${f.parts.map(p => { const a = partAttrs(p); return `<path d="${a.d}" stroke-width="${a['stroke-width']}" class="${a.class}"/>` }).join('')}<circle cx="${n1(f.head[0])}" cy="${n1(f.head[1])}" r="10"/></svg>`
}
