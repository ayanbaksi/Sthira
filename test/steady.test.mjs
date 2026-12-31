// Simulated bodies: checks the steadiness measure and how a session uses it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Steadiness } from '../steady.js'
import { POSES, Session, buildRoutine, features } from '../coach.js'

// Repeatable noise, so the tests never flicker.
const noise = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2
const SCALE = 2 // metres per image unit
// sway: metres side to side, about once every 1.5 s. jitter: metres of tracker noise per frame.
function body(t, sway, jitter, rnd) {
  const dx = sway * Math.sin(t / 240) / SCALE, n = () => jitter * rnd() / SCALE
  return { scale: SCALE, pts: [[0.45, 0.3], [0.55, 0.3], [0.47, 0.55], [0.53, 0.55]].map(([x, y]) => [x + dx + n(), y + n(), 0.9]) }
}
function run(s, from, to, sway, jitter = 0.008, rnd = noise(7)) { for (let t = from; t < to; t += 50) s.push(t, body(t, sway, jitter, rnd)); return s.level }

test('a still body with tracker jitter reads as steady', () => assert.ok(run(new Steadiness(), 0, 5000, 0.004) > 0.8))
test('a wobbling body reads as unsteady', () => assert.ok(run(new Steadiness(), 0, 5000, 0.06) < 0.2))
test('more sway always means a lower level', () => {
  const l = [0.01, 0.025, 0.04].map(s => run(new Steadiness(), 0, 5000, s))
  assert.ok(l[0] > l[1] && l[1] > l[2], l.join())
})
test('distance from the camera does not change the level', () => {
  const near = new Steadiness(), far = new Steadiness()
  for (let t = 0; t < 5000; t += 50) {
    const b = body(t, 0.025, 0, () => 0); near.push(t, b)
    far.push(t, { scale: b.scale * 2, pts: b.pts.map(([x, y, v]) => [x / 2, y / 2, v]) })
  }
  assert.ok(Math.abs(near.level - far.level) < 0.01)
})
test('gives no answer until it has seen enough, or when the body is lost', () => {
  const s = new Steadiness()
  assert.equal(run(s, 0, 1000, 0), null)
  assert.notEqual(run(s, 1000, 3000, 0), null)
  assert.equal(s.push(3050, null), null)
})
test('a wobble ends the still stretch but the best one is kept', () => {
  const s = new Steadiness(); run(s, 0, 8000, 0.003); const best = s.best
  run(s, 8000, 12000, 0.06)
  assert.ok(best > 6 && best < 8, String(best)); assert.equal(s.run, 0); assert.ok(s.best >= best)
})

// A whole tree session, driven through features() from simulated landmarks.
function tree(t, sway, flip) {
  const w = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0 })), set = (i, x, y) => { w[i] = { x, y, z: 0 } }
  set(0, 0, -0.7); set(11, 0.18, -0.5); set(12, -0.18, -0.5); set(13, 0.2, -0.25); set(14, -0.2, -0.25); set(15, 0.2, 0); set(16, -0.2, 0)
  set(23, 0.1, 0); set(24, -0.1, 0); set(25, 0.1, 0.42); set(26, -0.1, 0.42); set(27, 0.1, 0.84); set(28, -0.1, 0.84)
  if (flip) { set(26, -0.45, 0.2); set(28, 0.05, 0.4) } else { set(25, 0.45, 0.2); set(27, -0.05, 0.4) }
  const dx = sway * Math.sin(t / 240)
  return features(w.map(p => ({ x: 0.5 + (p.x + dx) / 2.2, y: 0.45 + p.y / 2.2, visibility: 0.95 })), w, 1)
}
function session(sway, opts = {}, pose = 'tree') {
  const said = [], levels = [], s = new Session(buildRoutine({ id: 'x', name: 'x', items: [[pose, 20]] }), { say: t => said.push(t), explain: 'never', ...opts })
  s.start(0)
  for (let t = 50; t < 200000 && !s.done; t += 50) { s.tick(t, opts.blind ? null : tree(t, sway, s.i === 1)); if (s.view.level != null) levels.push(s.view.level) }
  return { s, said, levels }
}
test('a steady tree session reports its longest still stretch and explains the hum once', () => {
  const { s, said, levels } = session(0.003, { steadySound: true })
  assert.ok(s.done && levels.length > 100)
  assert.ok(s.stillest.secs > 15, String(s.stillest.secs)); assert.equal(s.stillest.name, 'Tree')
  assert.equal(said.filter(t => t.includes('Listen for the hum')).length, 1)
  assert.equal(s.view.level, null)
})
test('a wobbly tree session still finishes, with no still stretch', () => {
  const { s, levels } = session(0.06)
  assert.ok(s.done && levels.length > 100); assert.ok(!s.stillest, JSON.stringify(s.stillest))
})
test('voice only never measures', () => { const { s, levels } = session(0, { blind: true }); assert.ok(s.done); assert.equal(levels.length, 0); assert.equal(s.stillest, null) })
test('only the four chosen poses use it', () => assert.deepEqual(Object.keys(POSES).filter(k => POSES[k].steady).sort(), ['chair', 'plank', 'tree', 'warrior2']))
