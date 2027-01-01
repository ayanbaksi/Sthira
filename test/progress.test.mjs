import test from 'node:test'
import assert from 'node:assert/strict'
import { Session, buildRoutine, TEMPLATES } from '../coach.js'
import { cleanData, merge, toCSV, summary, balance, trends, say, suggest, weekLine, weekStart } from '../progress.js'
import { hi } from '../hi.js'

const DAY = 86400000, NOW = new Date(2026, 11, 30, 12).getTime() // a Wednesday
const seen = o => ({ seen: true, legs: true, feet: true, full: true, spanX: 0.9, spanY: 0.2, size: 0.7, tilt: 85, hip: 125, hipL: 125, hipR: 125, knee: 90, kneeL: 90, kneeR: 90, elbow: 170, headLift: 0, lateral: 0, wristUp: -0.4, armDrop: 0.5, stance: 0.2, body: null, ...o })
function play(items, body) {
  let now = 0; const s = new Session(buildRoutine({ id: 'x', name: 'x', items }), { say: () => {}, blind: !body, explain: 'never' }); s.start(0)
  while (!s.done && now < 36e5) { now += 50; s.tick(now, body ? body(now / 1000, s) : null) }
  return s.results
}
const entry = (ago, s, o = {}) => ({ t: NOW - ago * DAY, id: 'floor', n: 'Gentle floor starter', m: 7, p: [...new Set(s.map(x => x.p))], s, ...o })

test('a session records what happened in each step', () => {
  const r = play([['seatedfold', 20], ['tree', 10], ['bridge', 4]], (t, s) => s.e?.id === 'seatedfold' ? seen({ knee: 170, hip: 60 }) : s.e?.id === 'tree' ? seen({ tilt: 5, kneeL: s.i === 1 ? 100 : 175, kneeR: s.i === 1 ? 175 : 100, knee: 140 }) : seen({ tilt: 70, hip: s.state === 'active' ? 150 + 20 * Math.sin(t * 2 * Math.PI / 8) : 125 }))
  assert.deepEqual(r.map(x => [x.p, x.d, x.x, !!x.b]), [['seatedfold', 20, 1, false], ['tree', 10, 1, false], ['tree', 10, 1, true], ['bridge', 4, 1, false]])
  assert.equal(r[0].v, 120); assert.ok(r[0].f > 95 && r[0].c === 0); assert.ok(r[3].v > 160 && r[3].v <= 170)
})
test('falling out of a pose lowers the time in it and counts corrections', () => {
  const [r] = play([['seatedfold', 30]], t => seen({ knee: 170, hip: t % 20 < 10 ? 60 : 120 }))
  assert.ok(r.f > 35 && r.f < 75, String(r.f)); assert.ok(r.c >= 1)
})
test('timed steps are recorded without measurements, and a skipped step keeps only what was done', () => {
  assert.deepEqual(play([['rest', 20]]), [{ p: 'rest', g: 20, d: 20 }])
  const s = new Session(buildRoutine({ id: 'x', name: 'x', items: [['rest', 60], ['child', 10]] }), { say: () => {}, blind: true, explain: 'never' }); s.start(0)
  s.skip(50); assert.deepEqual(s.results, [], 'a step that never began is not recorded')
})
test('trends need six sessions and a change bigger than camera error', () => {
  const log = v => v.map((x, i) => entry(20 - i, [{ p: 'seatedfold', g: 30, d: 30, x: 1, v: x, f: 90, c: 0 }]))
  const t = v => trends(log(v))[0].list.find(x => x.k === 'v')
  assert.equal(say(t([90, 95, 100, 105, 110])), '5 of 6 tracked sessions needed to show a trend.')
  assert.equal(say(t([90, 90, 90, 104, 104, 104])), 'Fold depth up 14° since you started.')
  assert.equal(say(t([90, 92, 91, 93, 92, 94])), 'Fold depth: no real change yet.')
  assert.equal(t([104, 104, 104, 90, 90, 90]).change, -1)
})
test('fewer corrections is an improvement', () => {
  const x = trends([3, 3, 3, 1, 1, 1].map((c, i) => entry(9 - i, [{ p: 'plank', g: 20, d: 20, x: 1, c }])))[0].list[0]
  assert.equal(x.change, 1); assert.equal(say(x), 'Corrections down from 3.0 to 1.0 a session.')
})
test('weeks start on Monday and compare with the week before', () => {
  assert.equal(new Date(weekStart(NOW)).getDay(), 1)
  const s = summary([entry(0, []), entry(2, []), entry(3, []), entry(60, [])], NOW)
  assert.deepEqual([s.min, s.last, s.days, s.total, s.weeks.length], [14, 7, 2, 28, 8]); assert.equal(weekLine(s), '7 minutes more than last week.')
  assert.equal(s.week.findIndex(d => d.today), 2)
})
test('suggestions follow the log and always name a real session', () => {
  assert.equal(suggest([], NOW).def.id, 'floor')
  const hard = suggest([entry(1, [], { h: 3 })], NOW); assert.equal(hard.def.level, 'Beginner'); assert.notEqual(hard.def.id, 'floor')
  for (let n = 1; n < 12; n++) for (const t of TEMPLATES) { const s = suggest(Array.from({ length: n }, (_, i) => entry(n - i, [], { id: t.id, p: t.items.map(x => x[0]), s: undefined })), NOW); assert.ok(s.def?.id && s.def.id !== t.id) }
  assert.ok(Math.abs(balance([entry(1, [{ p: 'plank', g: 20, d: 20 }])], NOW).reduce((a, b) => a + b.share, 0) - 1) < 1e-9)
})
test('merging keeps everything from both copies, in any order, and respects deletions', () => {
  const base = { app: 'sthira', v: 1, days: [], n: 0, custom: [], gone: [] }
  const a = { ...base, log: [entry(3, []), entry(1, [], { h: 2 })], days: ['2026-12-27'], n: 9, custom: [{ id: 'c-1', name: 'A', items: [['tree', 10]] }] }
  const b = { ...base, log: [entry(1, []), entry(2, [])], days: ['2026-12-28'], n: 3, custom: [{ id: 'c-2', name: 'B', items: [['boat', 10]] }], gone: ['c-1'] }
  for (const m of [merge(a, b), merge(b, a)]) { assert.equal(m.log.length, 3); assert.equal(m.log.at(-1).h, 2); assert.equal(m.n, 9); assert.deepEqual(m.custom.map(c => c.id), ['c-2']); assert.deepEqual(m.days, ['2026-12-27', '2026-12-28']) }
  assert.deepEqual(merge(merge(a, b), b), merge(a, b))
})
test('data from outside is checked before use', () => {
  assert.equal(cleanData({ log: [] }), null); assert.equal(cleanData('x'), null)
  const d = cleanData({ app: 'sthira', log: [{ t: 5, m: 1e9, n: '<img>'.repeat(50), p: ['tree', 'nope', '__proto__'], h: 7, s: [{ p: 'nope' }, { p: 'tree', g: 20, d: 'x', v: 999 }] }, null, { t: 'x' }], days: ['bad', '2026-01-01'], custom: 'no' })
  assert.equal(d.log.length, 1); assert.deepEqual([d.log[0].m, d.log[0].p, d.log[0].h, d.log[0].s], [600, ['tree'], undefined, [{ p: 'tree', g: 20, d: 0, v: 180 }]]); assert.deepEqual(d.days, ['2026-01-01'])
})
test('the spreadsheet export is safe to open', () => {
  const csv = toCSV([entry(1, [{ p: 'bridge', g: 8, d: 8, r: 1, x: 1, v: 160 }], { n: '=HYPERLINK("x"),a' })]).split('\r\n')
  assert.ok(csv[1].includes(`"'=HYPERLINK(""x""),a"`)); assert.ok(csv[1].includes('Bridge') && csv[1].includes('Hip lift,160'))
})
test('every progress sentence has a Hindi version', () => {
  const missing = new Set(), ks = { v: [90, 110], s: [3, 9], f: [50, 90], c: [3, 1] }
  for (const id of ['bridge', 'squat', 'fold', 'cobra', 'chair']) for (const k in ks) for (const [a, b] of [ks[k], [...ks[k]].reverse(), [ks[k][0], ks[k][0]]]) for (const n of [3, 1]) hi(say(trends([...Array(n).fill(a), ...Array(n).fill(b)].map((v, i) => entry(9 - i, [{ p: id, g: 9, d: 9, x: 1, [k]: v }])))[0].list[0]), missing)
  for (const [min, last] of [[0, 0], [5, 0], [5, 5], [5, 9], [9, 5]]) hi(weekLine({ min, last }), missing)
  for (let n = 0; n < 9; n++) for (const t of TEMPLATES) for (const h of [2, 3]) for (const hr of [9, 21]) hi(suggest(Array.from({ length: n }, (_, i) => entry(n - i, [], { id: t.id, p: t.items.map(x => x[0]), s: undefined, h })), new Date(NOW).setHours(hr)).why, missing)
  assert.deepEqual([...missing], [])
})
