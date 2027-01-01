// The recorded voice must cover every sentence the coach can say, in both languages.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { spoken } from '../tools/voice/lines.mjs'
import { VoicePack, split } from '../voice.js'
import { Session, TEMPLATES, buildRoutine } from '../coach.js'
import { hi } from '../hi.js'

const index = l => JSON.parse(readFileSync(new URL(`../voice/${l}.json`, import.meta.url)))
for (const lang of ['en', 'hi']) {
  test(`${lang}: every sentence has a clip inside the pack`, () => {
    const i = index(lang), size = statSync(new URL('../voice/' + i.file, import.meta.url)).size
    assert.deepEqual(spoken()[lang].filter(s => !i.clips[s]), [], 'run tools/voice/build.py')
    for (const [s, [at, n, ms]] of Object.entries(i.clips)) assert.ok(at + n <= size && n > 500 && ms > 150 && ms < 15000, s)
  })
  test(`${lang}: whole sessions are fully recorded, and no line cuts off the one before`, () => {
    const pack = new VoicePack(index(lang)), tr = lang === 'hi' ? t => hi(t) : t => t
    for (const t of TEMPLATES) {
      let now = 0, until = 0; const cut = []
      const s = new Session(buildRoutine(t), { blind: true, explain: 'always', tr, length: x => pack.length(x), say: x => { assert.ok(pack.has(x), `${t.id}: ${x}`); if (now < until - 50) cut.push(x); until = now + pack.length(x) } })
      s.start(0); while (!s.done && now < 36e5) { now += 50; s.tick(now, null) }
      assert.ok(s.done); assert.deepEqual(cut, [], t.id)
    }
  })
}
test('a line with an unknown sentence is not played from the pack', () => {
  const p = new VoicePack(index('en'))
  assert.equal(p.has('Breathe out. Kuzi.'), false); assert.equal(p.length('Kuzi.'), null)
  assert.deepEqual(split('5. साँस लें। रुकें।'), ['5.', 'साँस लें।', 'रुकें।'])
})
