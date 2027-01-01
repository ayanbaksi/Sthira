// The session engine, run with a simulated clock and simulated bodies.
import test from 'node:test'
import assert from 'node:assert/strict'
import { POSES, TEMPLATES, FOCUS, Session, buildRoutine, Osc } from '../coach.js'
import { FIGS } from '../figures.js'

// A body the camera sees clearly; tests override the numbers that matter.
const seen = o => ({ seen: true, legs: true, feet: true, full: true, spanX: 0.9, spanY: 0.2, size: 0.7, tilt: 85, hip: 125, hipL: 125, hipR: 125, knee: 90, kneeL: 90, kneeR: 90, elbow: 170, headLift: 0, lateral: 0, wristUp: -0.4, armDrop: 0.5, stance: 0.2, ...o })
// Runs a session to the end. body(seconds, session) returns features, or null for voice only.
function play(routine, { body = null, opts = {}, maxMin = 60 } = {}) {
  const said = []; let now = 0
  const s = new Session(routine, { say: t => said.push(t), blind: !body, ...opts })
  s.start(0)
  while (!s.done && now < maxMin * 60000) { now += 50; s.tick(now, body ? body(now / 1000, s) : null) }
  return { s, said, mins: now / 60000 }
}

test('every pose has a reference figure and a known focus', () => {
  for (const [id, p] of Object.entries(POSES)) {
    assert.ok(FIGS[id], `no figure for ${id}`)
    assert.ok(p.focus.length && p.focus.every(f => FOCUS.includes(f)), `bad focus on ${id}`)
    assert.ok(['hold', 'reps'].includes(p.kind) && p.def > 0 && p.how, `incomplete pose ${id}`)
  }
})

test('every template uses known poses and runs to the end in voice-only mode', () => {
  for (const t of TEMPLATES) {
    for (const [id] of t.items) assert.ok(POSES[id], `${t.id} uses unknown pose ${id}`)
    const r = buildRoutine(t), { s, said, mins } = play(r)
    assert.ok(s.done, `${t.id} did not finish`)
    assert.ok(!said.some(x => /undefined|NaN|null/.test(x)), `${t.id} said something broken`)
    assert.ok(Math.abs(mins - r.mins) <= Math.max(1.5, r.mins * 0.35), `${t.id}: estimated ${r.mins} min, took ${mins.toFixed(1)}`)
  }
})

test('with a camera but nobody doing the poses, a session still finishes', () => {
  const { s } = play(buildRoutine(TEMPLATES.find(t => t.id === 'core')), { body: () => seen({ tilt: 5, hip: 175, knee: 175, kneeL: 175, kneeR: 175 }) })
  assert.ok(s.done)
})

test('length scaling changes targets and keeps them sensible', () => {
  const def = { id: 'x', name: 'x', items: [['tree', 20], ['catcow', 8]] }
  const short = buildRoutine(def, 0.7), long = buildRoutine(def, 1.4)
  assert.deepEqual(short.steps.map(s => s.target), [15, 15, 6])
  assert.deepEqual(long.steps.map(s => s.target), [30, 30, 11])
  assert.equal(long.steps[1].name, 'Tree, other side')
})

test('the swing counter counts full swings and ignores jitter', () => {
  const o = new Osc(10); let n = 0
  for (let t = 0; t < 600; t++) if (o.push(50 + 30 * Math.sin(t / 15)) === 'down') n++
  assert.ok(n >= 5 && n <= 7, `counted ${n}`)
  const j = new Osc(10); let m = 0
  for (let t = 0; t < 600; t++) if (j.push(50 + 2 * Math.sin(t / 3))) m++
  assert.equal(m, 0)
})

test('bridge reps are counted from the hip angle', () => {
  const r = buildRoutine({ id: 'b', name: 'b', items: [['bridge', 5]] })
  const { s, said } = play(r, { body: (t, s) => seen({ tilt: 70, hip: s.state === 'active' ? 150 + 28 * Math.sin(t * 2 * Math.PI / 8) : 125 }), opts: { explain: 'never' } })
  assert.ok(s.done)
  assert.ok(said.some(x => x.startsWith('5.')), 'never reached the fifth rep')
  assert.ok(!said.some(x => /I will count for you/.test(x)), 'fell back to timing')
})

test('a sided pose asks for the other side the second time', () => {
  const r = buildRoutine({ id: 't', name: 't', items: [['tree', 10]] })
  const left = { tilt: 5, kneeL: 100, kneeR: 175, knee: 140 }
  const stuck = play(r, { body: () => seen(left), opts: { explain: 'never' } })
  assert.ok(stuck.said.includes('Switch to the other leg.'), 'did not ask to switch')
  const good = play(r, { body: (t, s) => seen(s.i === 0 ? left : { tilt: 5, kneeL: 175, kneeR: 100, knee: 140 }), opts: { explain: 'never' } })
  assert.ok(good.s.done && !good.said.includes('Switch to the other leg.'))
})

test('poses are explained once by default, and the explanation can be skipped', () => {
  const r = buildRoutine({ id: 'p', name: 'p', items: [['plank', 10], ['child', 10], ['plank', 10]] })
  const said = []; const s = new Session(r, { say: t => said.push(t), blind: true })
  s.start(0); s.tick(50, null)
  assert.ok(s.view.introUntil > 5000 && s.state === 'setup')
  s.skipIntro(1000); s.tick(1050, null); s.tick(1100, null)
  assert.equal(s.state, 'active')
  let now = 1100; while (!s.done && now < 600000) { now += 50; s.tick(now, null) }
  assert.equal(said.filter(x => x.includes(POSES.plank.how)).length, 1, 'plank explained more than once')
})

test('a flow moves from cue to cue without explanations or praise', () => {
  const r = buildRoutine(TEMPLATES.find(t => t.id === 'sunflow'))
  assert.ok(r.flow && r.steps.length === 21)
  const { s, said, mins } = play(r)
  assert.ok(s.done && mins < 6, `took ${mins.toFixed(1)} min`)
  assert.ok(!said.some(x => /Well done\.$|Nicely done|Good work|Next,|I will time/.test(x) && !/That is your session/.test(x)), 'flow was interrupted')
  assert.equal(said.filter(x => x.includes('Breathe in, reach up.')).length, 2)
  // with a camera and nobody moving, each position is given a few seconds and then the flow carries on
  const still = play(r, { body: () => seen({ tilt: 5, hip: 175, knee: 175, kneeL: 175, kneeR: 175 }) })
  assert.ok(still.s.done && still.mins < 9, `took ${still.mins.toFixed(1)} min`)
})
