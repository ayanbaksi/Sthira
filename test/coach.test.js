import { test } from 'node:test'
import assert from 'node:assert/strict'
import { POSES, TEMPLATES, FOCUS, Osc, Session, buildRoutine, deg } from '../coach.js'
import { FIGS } from '../figures.js'

// Runs a session on a fake clock and records what it says. feed(now, session) gives the features for each tick.
function run(items, { feed = () => null, frame = false, until = 300000, stop = () => false, ...opts } = {}) {
  const said = [], routine = buildRoutine({ id: 't', name: 'Test', items })
  if (!frame) delete routine.frame // skip the camera check
  let now = 0
  const s = new Session(routine, { say: t => said.push(t), ...opts })
  s.start(0)
  for (; now < until && !s.done && !stop(s); now += 100) s.tick(now, feed(now, s))
  return { s, said, now }
}
const standing = { seen: true, legs: true, feet: true, full: true, size: 0.8, spanX: 0.3, spanY: 0.8, tilt: 5, hip: 175, knee: 175, kneeL: 175, kneeR: 175, wristUp: -0.4 }

test('every pose has a figure and usable settings', () => {
  for (const [id, p] of Object.entries(POSES)) {
    assert.ok(FIGS[id], `${id} has no figure`)
    assert.ok(['hold', 'reps'].includes(p.kind) && ['floor', 'stand'].includes(p.pos) && p.def > 0 && p.how, id)
    for (const f of p.focus) assert.ok(FOCUS.includes(f), `${id}: unknown focus ${f}`)
    if (p.kind === 'reps') assert.ok(p.pace && p.cueA && p.cueB, `${id} cannot be paced`)
    if (p.ready && p.kind === 'hold') assert.ok(p.inPose && p.fix, `${id} cannot be tracked`)
  }
})

test('every template uses known poses and finishes in voice-only mode', () => {
  for (const t of TEMPLATES) {
    for (const [id] of t.items) assert.ok(POSES[id], `${t.id}: unknown pose ${id}`)
    assert.ok(run(t.items, { blind: true, until: 3600000 }).s.done, `${t.id} never finished`)
  }
})

test('deg measures the angle at the middle point', () => {
  assert.ok(Math.abs(deg({ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }) - 90) < 1e-6)
})

test('Osc counts full swings and ignores small wobbles', () => {
  const count = size => {
    const o = new Osc(35); let n = 0
    for (let i = 0; i <= 500; i++) if (o.push(size * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / 100))) === 'down') n++
    return n
  }
  assert.equal(count(80), 5)
  assert.equal(count(10), 0)
})

test('squats are counted from the camera', () => {
  let from = null
  const { s } = run([['squat', 5]], {
    feed: (now, s) => {
      if (s.state === 'active') from ??= now
      return { ...standing, knee: from == null ? 175 : 175 - 40 * (1 - Math.cos(2 * Math.PI * (now - from) / 4000)) }
    }
  })
  assert.ok(s.done)
  assert.equal(s.count, 5)
  assert.equal(s.blind, false)
})

test('the other side of a pose gives its own instructions', () => {
  const { how, how2 } = POSES.lunge
  assert.deepEqual(buildRoutine({ items: [['lunge', 20]] }).steps.map(s => s.how), [how, how2])
  for (const explain of ['always', 'first', 'never']) {
    const { said } = run([['lunge', 10]], { blind: true, explain })
    const second = said.find(t => t.startsWith('Next, '))
    assert.ok(second.includes(how2) && !second.includes(how), `${explain}: ${second}`)
  }
})

// Out of the pose for 8 s, then out of view for `away` ms, then back but still not in the pose.
function stepAway(pose, away) {
  let from = null
  return run([[pose, 20]], {
    stop: s => s.blind || (from != null && s.last > from + 8000 + away + 10000),
    feed: (now, s) => {
      if (s.state === 'active') from ??= now
      const t = from == null ? 0 : now - from
      return t > 8000 && t < 8000 + away ? null : standing
    }
  })
}
test('time out of view does not count as time out of the pose', () => {
  assert.equal(stepAway('reach', 23000).s.blind, false)
})
test('staying out of view for long switches to timing', () => {
  assert.equal(stepAway('reach', 30000).s.blind, true)
})
