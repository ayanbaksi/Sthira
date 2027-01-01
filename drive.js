// Backup to the person's own Google Drive, straight from the browser: no Sthira server is involved.
// The drive.file permission only lets the app see files it made itself. The file is a normal, visible file in their Drive.
const SCOPE = 'https://www.googleapis.com/auth/drive.file', NAME = 'Sthira practice data.json'
const API = 'https://www.googleapis.com/drive/v3/files', UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'

export class Drive {
  constructor(clientId, redirect) { this.id = clientId; this.redirect = redirect; this.token = null; this.until = 0 }
  get ready() { return !!this.token && Date.now() < this.until }
  // Leaves the page for Google's sign-in. Google sends the person back to this page with a one-hour token.
  connect(go = u => { location.href = u }) {
    const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
    sessionStorage.setItem('yc.oauth', state)
    go('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: this.id, redirect_uri: this.redirect, response_type: 'token', scope: SCOPE, state, include_granted_scopes: 'false' }))
  }
  // Called on load. Returns null if this is not a return from Google, else 'ok', 'denied' or 'bad'.
  back(hash) {
    const q = new URLSearchParams(hash.replace(/^#/, '')); if (!q.has('state') || !(q.has('access_token') || q.has('error'))) return null
    const want = sessionStorage.getItem('yc.oauth'); sessionStorage.removeItem('yc.oauth')
    if (!want || q.get('state') !== want) return 'bad'
    if (!q.get('access_token') || !(q.get('scope') || '').split(' ').includes(SCOPE)) return 'denied'
    this.token = q.get('access_token'); this.until = Date.now() + ((+q.get('expires_in') || 3600) - 60) * 1000
    return 'ok'
  }
  async call(url, opts = {}) {
    const r = await fetch(url, { ...opts, headers: { ...opts.headers, Authorization: 'Bearer ' + this.token } })
    if (r.status === 401) this.token = null
    if (!r.ok) throw new Error('drive ' + r.status)
    return r
  }
  async find() {
    const q = new URLSearchParams({ q: `name = '${NAME}' and trashed = false`, orderBy: 'createdTime', fields: 'files(id)', pageSize: '1' })
    return (await (await this.call(API + '?' + q)).json()).files?.[0]?.id || null
  }
  // Reads the copy in Drive, lets combine() merge it with this device, and writes the result back.
  async sync(combine) {
    const id = await this.find(); let remote = null
    if (id) { const text = await (await this.call(`${API}/${id}?alt=media`)).text(); try { remote = JSON.parse(text) } catch { throw new Error('unreadable') } }
    const body = JSON.stringify(combine(remote))
    if (id) await this.call(`${UPLOAD}/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body })
    else {
      const b = 'sthira' + Date.now(), part = (t, x) => `--${b}\r\nContent-Type: ${t}\r\n\r\n${x}\r\n`
      await this.call(UPLOAD + '?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: part('application/json; charset=UTF-8', JSON.stringify({ name: NAME, mimeType: 'application/json' })) + part('application/json', body) + `--${b}--` })
    }
  }
  async disconnect() {
    const t = this.token; this.token = null
    if (t) await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'token=' + encodeURIComponent(t) }).catch(() => {})
  }
}
