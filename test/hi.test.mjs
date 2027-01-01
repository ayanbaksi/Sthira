// Every line the coach can say must have a Hindi version.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { POSES, TEMPLATES, FOCUS, Session, buildRoutine } from '../coach.js'
import { FIGS } from '../figures.js'
import { hi } from '../hi.js'

test('every sentence written in coach.js has a Hindi version', () => {
  const missing = new Set(), src = readFileSync(new URL('../coach.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/ \/\/ .*$/gm, '')
  for (const m of src.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g)) {
    const t = (m[1] ?? m[2]).trim()
    if (/[a-z][.!?]$/.test(t) && !t.startsWith('./')) hi(t.startsWith('seconds left') ? '30 ' + t : t, missing)
  }
  assert.deepEqual([...missing], [])
})
test('names, focus areas, levels and views have a Hindi version', () => {
  const missing = new Set()
  for (const p of Object.values(POSES)) hi(p.name, missing)
  for (const t of TEMPLATES) { hi(t.name, missing); hi(t.level, missing); hi(t.desc, missing) }
  for (const f of FOCUS) hi(f, missing)
  for (const f of Object.values(FIGS)) hi(f.view, missing)
  assert.deepEqual([...missing], [])
})
test('whole sessions are spoken in Hindi, with no English left', () => {
  for (const t of TEMPLATES) {
    const r = buildRoutine(t), said = []; let now = 0
    const s = new Session(r, { say: x => said.push(x), blind: true, tr: x => hi(x) }); s.start(0)
    while (!s.done && now < 36e5) { now += 50; s.tick(now, null) }
    assert.ok(s.done)
    assert.deepEqual(said.filter(x => /[A-Za-z]/.test(x)), [], t.id)
  }
})
test('translating twice changes nothing, and unknown text is left alone', () => {
  const once = hi('5. Breathe in, belly down, look up.')
  assert.equal(hi(once), once)
  assert.equal(hi('Kuzi evening mix'), 'Kuzi evening mix')
  assert.equal(hi('7 min · 6 steps'), '7 मिनट · 6 चरण')
})
