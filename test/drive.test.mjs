// Google Drive sync against a pretend Drive.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Drive } from '../drive.js'
const mem = {}; globalThis.sessionStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v }, removeItem: k => { delete mem[k] } }
const S = 'https://www.googleapis.com/auth/drive.file'
function signIn(d) { let url; d.connect(u => { url = new URL(u) }); return url }
test('signing in asks only for its own files, and a forged return is refused', () => {
  const d = new Drive('id.apps', 'https://x.test/'), u = signIn(d)
  assert.equal(u.origin, 'https://accounts.google.com'); assert.equal(u.searchParams.get('scope'), S); assert.equal(u.searchParams.get('redirect_uri'), 'https://x.test/')
  assert.equal(d.back('#s=abc'), null)
  assert.equal(d.back(`#access_token=T&scope=${S}&expires_in=3600&state=wrong`), 'bad'); assert.equal(d.ready, false)
  let st = signIn(d).searchParams.get('state'); assert.equal(d.back(`#error=access_denied&state=${st}`), 'denied')
  st = signIn(d).searchParams.get('state'); assert.equal(d.back(`#access_token=T&scope=${encodeURIComponent(S)}&expires_in=3600&state=${st}`), 'ok'); assert.equal(d.ready, true)
  assert.equal(d.back(`#access_token=T2&scope=${S}&state=${st}`), 'bad', 'a return link works once')
})
test('the first sync creates the file, later ones merge and update it', async () => {
  let file = null; const calls = []
  globalThis.fetch = async (url, o = {}) => {
    calls.push((o.method || 'GET') + ' ' + new URL(url).pathname); assert.equal(o.headers.Authorization, 'Bearer T')
    if (o.method === 'POST') { file = o.body.split('\r\n\r\n')[2].split('\r\n--')[0]; return new Response('{}') }
    if (o.method === 'PATCH') { file = o.body; return new Response('{}') }
    return new Response(url.includes('alt=media') ? file : JSON.stringify({ files: file ? [{ id: 'F1' }] : [] }))
  }
  const d = new Drive('i', 'r'); d.token = 'T'; d.until = Date.now() + 1e6
  await d.sync(r => { assert.equal(r, null); return { a: 1 } }); assert.deepEqual(JSON.parse(file), { a: 1 })
  await d.sync(r => ({ ...r, b: 2 })); assert.deepEqual(JSON.parse(file), { a: 1, b: 2 })
  assert.deepEqual(calls.filter(c => !c.startsWith('GET')), ['POST /upload/drive/v3/files', 'PATCH /upload/drive/v3/files/F1'])
  file = 'not json'; await assert.rejects(d.sync(r => r), /unreadable/); assert.equal(file, 'not json', 'an unreadable file is never overwritten')
  globalThis.fetch = async () => new Response('', { status: 401 }); await assert.rejects(d.sync(r => r)); assert.equal(d.ready, false)
})
