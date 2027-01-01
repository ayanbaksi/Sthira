// Recorded coach voice: one short clip per sentence, packed in one file per language (made by tools/voice).
// A line is played by stringing its sentences together. If any sentence has no clip, the caller uses the device voice instead.
export const split = t => (String(t).match(/[^.!?।]+[.!?।]*/g) || []).map(s => s.trim()).filter(Boolean)
const GAP = 260 // ms of silence between sentences
const SPEED = { slow: [0.93, 1.9], normal: [1, 1], fast: [1.08, 0.5] } // playback rate, gap multiplier

// index: { file, clips: { sentence: [offset, bytes, ms] } }
export class VoicePack {
  constructor(index, base = './voice/') { this.index = index; this.base = base; this.cache = new Map(); this.live = []; this.token = 0; this.bytes = null }
  has(text) { const s = split(text); return s.length > 0 && s.every(x => this.index.clips[x]) }
  // How long a line takes to say, in ms, or null if it cannot be said in full.
  length(text, speed = 'normal') {
    if (!this.has(text)) return null
    const [rate, gap] = SPEED[speed], s = split(text)
    return s.reduce((a, x) => a + this.index.clips[x][2] / rate, 0) + (s.length - 1) * GAP * gap
  }
  load() {
    return this.loading ||= fetch(this.base + this.index.file).then(r => { if (!r.ok) throw new Error('voice ' + r.status); return r.arrayBuffer() }).then(b => { this.bytes = b }).catch(e => { this.loading = null; throw e })
  }
  clip(ac, s) {
    if (!this.cache.has(s)) {
      const [at, n] = this.index.clips[s], part = this.bytes.slice(at, at + n)
      // the callback form also works in older Safari
      const p = new Promise((ok, no) => ac.decodeAudioData(part, ok, no)); p.catch(() => this.cache.delete(s)); this.cache.set(s, p)
      if (this.cache.size > 60) this.cache.delete(this.cache.keys().next().value)
    }
    return this.cache.get(s)
  }
  stop() { this.token++; for (const n of this.live) try { n.stop() } catch {} this.live = [] }
  // Resolves to true once the line is scheduled, or false if something newer replaced it.
  async play(ac, text, speed = 'normal') {
    this.stop(); const my = this.token, [rate, gap] = SPEED[speed]
    const bufs = await Promise.all(split(text).map(s => this.clip(ac, s)))
    if (my !== this.token) return false
    let t = ac.currentTime + 0.03
    for (const b of bufs) {
      const n = ac.createBufferSource(); n.buffer = b; n.playbackRate.value = rate; n.connect(ac.destination); n.start(t); this.live.push(n)
      t += b.duration / rate + GAP * gap / 1000
    }
    return true
  }
}
