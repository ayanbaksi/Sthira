// Pose maths, the routines and the session engine. No DOM in here, so it also runs under node for tests.
// Landmarks are MediaPipe Pose: 0 nose, 11/12 shoulders, 13/14 elbows, 15/16 wrists, 23/24 hips, 25/26 knees, 27/28 ankles (left is odd).

const sub = (a, b) => [a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0)]
const len = v => Math.hypot(v[0], v[1], v[2])
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: ((a.z || 0) + (b.z || 0)) / 2 })

// Angle at b, in degrees.
export function deg(a, b, c) {
  const u = sub(a, b), v = sub(c, b), m = len(u) * len(v)
  if (!m) return 180
  return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / m))) * 180 / Math.PI
}

// lm: image landmarks (for visibility). w: world landmarks in metres, y pointing down.
// aspect: frame width / height.
export function features(lm, w, aspect = 1) {
  if (!lm || !w || lm.length < 29 || w.length < 29) return null
  const v = i => lm[i].visibility ?? 1
  const pair = (a, b, c) => {
    const wl = Math.min(v(a), v(b), v(c)), wr = Math.min(v(a + 1), v(b + 1), v(c + 1))
    const l = deg(w[a], w[b], w[c]), r = deg(w[a + 1], w[b + 1], w[c + 1])
    return { l, r, m: wl + wr > 0.2 ? (l * wl + r * wr) / (wl + wr) : NaN }
  }
  const sh = mid(w[11], w[12]), hip = mid(w[23], w[24]), knee = mid(w[25], w[26])
  const t = sub(hip, sh)
  const ax = sub(w[12], w[11]), k = sub(knee, hip)
  const pts = [0, 11, 12, 23, 24, 25, 26, 27, 28].filter(i => v(i) > 0.5).map(i => lm[i])
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y)
  const box = pts.length ? [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] : [0, 0, 0, 0]
  const hipA = pair(11, 23, 25), kneeA = pair(23, 25, 27), elbowA = pair(11, 13, 15)
  return {
    seen: (v(11) + v(12) + v(23) + v(24)) / 4 > 0.5,
    legs: Math.max(v(25), v(26)) > 0.4,
    feet: Math.max(v(27), v(28)) > 0.4,
    tilt: Math.atan2(Math.hypot(t[0], t[2]), Math.abs(t[1])) * 180 / Math.PI, // 0 upright, 90 lying
    hip: hipA.m, hipL: hipA.l, hipR: hipA.r,
    knee: kneeA.m, kneeL: kneeA.l, kneeR: kneeA.r,
    elbow: elbowA.m,
    headLift: sh.y - w[0].y, // metres the nose is above the shoulders
    lateral: (k[0] * ax[0] + k[1] * ax[1] + k[2] * ax[2]) / (len(ax) || 1), // knees shifted along the shoulder line
    wristUp: Math.min(w[11].y - w[15].y, w[12].y - w[16].y), // metres both wrists are above the shoulders
    armDrop: Math.max(Math.abs(w[15].y - w[11].y), Math.abs(w[16].y - w[12].y)),
    stance: len(sub(w[27], w[28])),
    // framing: is the whole body inside the picture, and how much of it does it fill
    full: v(0) > 0.5 && Math.max(v(27), v(28)) > 0.5 && box[0] > 0.03 && box[1] < 0.97 && box[2] > 0.03 && box[3] < 0.97,
    spanX: (box[1] - box[0]) * aspect, spanY: box[3] - box[2], size: Math.max(box[1] - box[0], box[3] - box[2])
  }
}
const NUM = ['tilt', 'hip', 'hipL', 'hipR', 'knee', 'kneeL', 'kneeR', 'elbow', 'headLift', 'lateral', 'wristUp', 'armDrop', 'stance']

// Counts swings of a signal without fixed thresholds: it learns the low and high from what it sees.
export class Osc {
  constructor(min) { this.min = min; this.lo = this.hi = null; this.high = false }
  push(s) {
    if (!isFinite(s)) return null
    if (this.lo == null) { this.lo = this.hi = s; return null }
    this.lo = Math.min(this.lo, s) + 0.002 * Math.max(0, s - this.lo)
    this.hi = Math.max(this.hi, s) - 0.002 * Math.max(0, this.hi - s)
    const r = this.hi - this.lo
    if (r < this.min) return null
    if (!this.high && s > this.lo + 0.65 * r) { this.high = true; return 'up' }
    if (this.high && s < this.lo + 0.35 * r) { this.high = false; return 'down' }
    return null
  }
}

const floor = f => f.tilt > 45
const stand = f => f.tilt < 28 && f.feet
const twisted = f => floor(f) && f.knee < 150 && Math.abs(f.lateral) > 0.07
const warrior = f => {
  const b = Math.min(f.kneeL, f.kneeR), s = Math.max(f.kneeL, f.kneeR)
  return f.feet && f.stance > 0.55 && b < 150 && b > 90 && s > 150 && f.armDrop < 0.18
}
const warriorFix = f => {
  const b = Math.min(f.kneeL, f.kneeR), s = Math.max(f.kneeL, f.kneeR)
  return !(f.stance > 0.55) ? 'Step your feet wider apart.'
    : b >= 150 ? 'Bend your front knee.'
    : b <= 90 ? 'Not so deep. Ease out of the bend.'
    : s <= 150 ? 'Straighten your back leg.'
    : 'Lift your arms to shoulder height.'
}

export const ROUTINES = [
  {
    id: 'floor', name: 'Floor starter', mins: 10, frame: 'lying',
    setup: 'Lay your mat with its long side facing the phone. Put the phone low, two to three metres away, turned sideways. Then lie down on the mat.',
    steps: [
      {
        name: 'Cat-cow', sk: 'Marjaryasana-Bitilasana', kind: 'reps', target: 8,
        how: 'Come onto your hands and knees, side-on to the camera. Breathe in, drop your belly and look up. Breathe out, round your back and tuck your chin.',
        ready: f => floor(f) && f.knee < 135, setupCue: 'Come onto your hands and knees, side-on to the camera.',
        signal: f => f.headLift, minRange: 0.06, pace: 8000,
        cueA: 'Breathe in, belly down, look up.', cueB: 'Breathe out, round your back.',
        review: r => r.dur < 1500 ? 'Slow down and move with your breath.' : null,
        nudge: 'Look up as you breathe in, then tuck your chin as you breathe out.'
      },
      {
        name: 'Bridge', sk: 'Setu Bandhasana', kind: 'reps', target: 8,
        how: 'Lie on your back, knees bent, feet flat and hip-width apart. Press through your feet, lift your hips, hold for two breaths, then lower.',
        ready: f => floor(f) && f.legs && f.knee < 135 && f.hip > 95, setupCue: 'Lie on your back with your knees bent and feet flat.',
        signal: f => f.hip, minRange: 18, pace: 12000,
        cueA: 'Press through your feet and lift your hips.', cueB: 'Slowly lower down.',
        review: r => r.peak < 150 ? 'Next time, lift your hips a little higher.' : r.dur < 3000 ? 'Hold at the top for two slow breaths.' : null,
        nudge: 'Press through your feet and lift your hips.'
      },
      {
        name: 'Knees to chest', sk: 'Pawanmuktasana', kind: 'hold', target: 25,
        how: 'Stay on your back. Hug both knees in to your chest and keep your head down. Breathe slowly.',
        ready: floor, setupCue: 'Lie on your back.',
        inPose: f => floor(f) && f.hip < 80, fix: () => 'Hug your knees closer to your chest.'
      },
      {
        name: 'Lying twist', sk: 'Supta Matsyendrasana', kind: 'hold', target: 25,
        how: 'Stay on your back with your arms out wide. Drop both bent knees to one side and look the other way.',
        ready: floor, setupCue: 'Lie on your back with your knees bent.',
        inPose: (f, m) => { const ok = twisted(f); if (ok) m.twist = Math.sign(f.lateral); return ok },
        fix: () => 'Let both knees drop to one side.'
      },
      {
        name: 'Lying twist, other side', sk: 'Supta Matsyendrasana', kind: 'hold', target: 25,
        how: 'Bring your knees back to the middle, then drop them to the other side. Look the opposite way.',
        ready: floor, setupCue: 'Lie on your back with your knees bent.',
        inPose: (f, m) => twisted(f) && (!m.twist || Math.sign(f.lateral) !== m.twist),
        fix: f => twisted(f) ? 'Bring your knees across to the other side.' : 'Let both knees drop to the side.'
      },
      {
        name: 'Rest', sk: 'Shavasana', kind: 'hold', target: 120, breath: true,
        how: 'Lie flat on your back, arms relaxed, eyes closed. Breathe slowly. I will tell you when the time is up.'
      }
    ]
  },
  {
    id: 'stand', name: 'Standing starter', mins: 5, frame: 'standing',
    setup: 'Lay your mat with its long side facing the phone. Prop the phone upright at waist height, two to three metres away. Then stand in the middle of the mat, facing it.',
    steps: [
      {
        name: 'Mountain reach', sk: 'Urdhva Hastasana', kind: 'hold', target: 20,
        how: 'Stand tall, feet hip-width apart. Breathe in and reach both arms straight up. Keep your shoulders relaxed.',
        ready: stand, setupCue: 'Stand facing the camera so I can see you from head to feet.',
        inPose: f => stand(f) && f.wristUp > 0.15 && f.knee > 155,
        fix: f => !(f.wristUp > 0.15) ? 'Reach both arms straight up.' : 'Straighten your legs.'
      },
      {
        name: 'Chair', sk: 'Utkatasana', kind: 'hold', target: 20,
        how: 'Feet hip-width apart. Bend your knees and sit back as if into a chair. Keep your chest lifted and your weight in your heels.',
        ready: f => f.tilt < 50 && f.feet, setupCue: 'Stand facing the camera so I can see you from head to feet.',
        inPose: f => f.tilt < 55 && f.feet && f.knee > 95 && f.knee < 150,
        fix: f => f.knee >= 150 ? 'Bend your knees a little more, as if sitting back.' : f.knee <= 95 ? 'Not so deep. Come up a little.' : 'Lift your chest.'
      },
      {
        name: 'Warrior two', sk: 'Virabhadrasana II', kind: 'hold', target: 20,
        how: 'Step your feet wide apart. Turn one foot out and bend that knee. Stretch your arms out level with your shoulders and look over your front hand.',
        ready: f => f.tilt < 35 && f.feet, setupCue: 'Stand facing the camera so I can see you from head to feet.',
        inPose: (f, m) => { const ok = warrior(f); if (ok) m.front = f.kneeL < f.kneeR ? 'l' : 'r'; return ok },
        fix: warriorFix
      },
      {
        name: 'Warrior two, other side', sk: 'Virabhadrasana II', kind: 'hold', target: 20,
        how: 'Straighten up, turn the other foot out and bend that knee. Arms level, look over your front hand.',
        ready: f => f.tilt < 35 && f.feet, setupCue: 'Stand facing the camera so I can see you from head to feet.',
        inPose: (f, m) => warrior(f) && (!m.front || (f.kneeL < f.kneeR ? 'l' : 'r') !== m.front),
        fix: f => warrior(f) ? 'Turn and bend the other knee.' : warriorFix(f)
      },
      {
        name: 'Standing breath', sk: 'Tadasana', kind: 'hold', target: 30, breath: true,
        how: 'Stand tall, arms by your sides. Breathe in for four counts and out for six.'
      }
    ]
  }
]

const PRAISE = ['Well done.', 'Nicely done.', 'Good work.']

// Runs one routine. tick(now, f) is called with a clock in ms and the latest features (or null).
// blind: no camera, so every step is paced by the clock instead of by what is seen.
export class Session {
  constructor(routine, { say, blind = false }) {
    this.steps = routine.steps; this.frame = routine.frame; this.setup = routine.setup; this.say = say; this.blindAll = blind
    this.mem = {}; this.sm = {}; this.quiet = 0; this.done = false; this.i = -1; this.ok = false
  }
  speak(text, now) { this.cue = text; this.say(text); this.quiet = now + 600 + text.split(/\s+/).length * 400 }
  start(now) {
    const lead = 'Move gently, and stop if anything hurts or you feel dizzy. '
    if (this.blindAll || !this.frame) return this.goto(0, now, lead)
    this.state = 'frame'; this.last = now; this.cueAt = 0; this.seenSince = 0
    this.speak(lead + "First, let's set up the camera. " + this.setup, now); this.frameBy = this.quiet + 40000
  }
  // Camera check before the first step: can it see the whole body, the right way round?
  checkFrame(now, f) {
    if (now < this.quiet) return
    const lying = this.frame === 'lying'
    const msg = !(f && f.seen) ? (lying ? 'Lie down on your mat so I can find you.' : 'Step in front of the camera.')
      : lying && !(f.tilt > 45) ? 'Lie down along your mat.'
      : !lying && !(f.tilt < 28) ? 'Stand up tall.'
      : !f.full ? 'I cannot see all of you. Move the phone further back, or tilt it, until you fit from head to feet.'
      : lying && f.spanX < f.spanY * 1.2 ? 'Turn your mat so its long side faces the camera.'
      : f.size < 0.3 ? 'You are far away. Bring the phone a little closer.' : null
    this.ok = !msg
    if (!msg) {
      this.seenSince ||= now
      if (now - this.seenSince > 1500) this.goto(0, now, 'Good. I can see all of you. Keep the mat and phone right there. ')
    } else {
      this.seenSince = 0
      if (now > this.frameBy) this.goto(0, now, "Let's begin anyway. ")
      else if (now - this.cueAt > 8000) { this.cueAt = now; this.speak(msg, now) }
    }
  }
  goto(i, now, lead = '') {
    if (i >= this.steps.length) {
      this.done = true; this.state = 'done'
      this.speak('That is your session. Well done. Take a moment before you get up.', now); return
    }
    const e = this.e = this.steps[i]
    Object.assign(this, {
      i, state: 'setup', blind: this.blindAll || !e.ready, count: 0, held: 0, osc: new Osc(e.minRange || 1),
      peak: -Infinity, upAt: 0, cueAt: 0, seenSince: 0, lostSince: 0, badSince: 0, lastOk: 0, moveAt: 0,
      said: {}, last: now, phase: -1, ok: false
    })
    this.speak(lead + (i ? 'Next, ' : 'First, ') + e.name + '. ' + e.how, now)
    this.introUntil = this.quiet // while the pose is being explained
    this.setupBy = this.quiet + 20000
  }
  skip(now) { if (!this.done) this.goto(this.i + 1, now) }
  // Cut the explanation short and go straight to the pose.
  skipIntro(now) { if (this.state === 'setup' && now < this.introUntil) { this.quiet = this.introUntil = now; this.setupBy = now + 20000 } }
  smooth(f) {
    if (!f) return null
    const o = { ...f }
    for (const k of NUM) {
      let v = f[k]; const p = this.sm[k]
      if (!isFinite(v)) v = p
      o[k] = this.sm[k] = isFinite(p) && isFinite(v) ? p + 0.4 * (v - p) : v
    }
    return o
  }
  goBlind(now, why) { this.blind = true; this.ok = false; this.speak(why, now); this.paceStart = this.quiet - this.count * (this.e.pace || 0); this.phase = this.count * 2 - 1 }
  begin(now) {
    this.state = 'active'; this.moveAt = now; this.lastOk = 0; this.badSince = 0
    if (!this.blind) this.speak(this.e.kind === 'reps' ? 'I can see you. Begin.' : 'I can see you. Move into the pose.', now)
    this.paceStart = this.quiet; this.phase = -1
  }
  finish(now, lead = '') {
    this.state = 'rest'; this.ok = false
    this.speak(lead + PRAISE[this.i % PRAISE.length], now); this.nextAt = this.quiet + 1000
  }
  tick(now, raw) {
    if (this.done || !this.state) return
    const dt = Math.max(0, Math.min(now - this.last, 500)); this.last = now
    const f = this.smooth(raw), e = this.e, seen = !!(f && f.seen)
    if (this.state === 'frame') return this.checkFrame(now, f)
    if (this.state === 'rest') { if (now >= this.nextAt) this.goto(this.i + 1, now); return }
    if (this.state === 'setup') {
      if (now < this.quiet) return
      if (this.blind) return this.begin(now)
      if (seen && e.ready(f)) {
        this.seenSince ||= now
        if (now - this.seenSince > 800) this.begin(now)
      } else {
        this.seenSince = 0
        if (now > this.setupBy) this.goBlind(now, "I can't see that position clearly, so I will time this one for you.")
        else if (now - Math.max(this.cueAt, this.quiet) > 7000) { this.cueAt = now; this.speak(seen ? e.setupCue : 'Move back until I can see your whole body.', now) }
      }
      return
    }
    // active
    if (!this.blind && !seen) {
      this.ok = false; this.lostSince ||= now
      if (now - this.lostSince > 25000) this.goBlind(now, 'I still cannot see you, so I will time this one for you.')
      else if (now - this.lostSince > 4000 && now > this.quiet && now - this.cueAt > 10000) { this.cueAt = now; this.speak('I have lost sight of you. Move back into view.', now) }
      return
    }
    this.lostSince = 0
    if (e.kind === 'reps') {
      if (this.blind) {
        if (now < this.paceStart) return
        const k = Math.floor((now - this.paceStart) / (e.pace / 2))
        if (k <= this.phase) return
        this.phase = k
        if (k % 2) return this.speak(e.cueB, now)
        this.count = k / 2
        if (this.count >= e.target) return this.finish(now, this.count + '. ')
        this.speak((this.count ? this.count + '. ' : '') + e.cueA, now)
        return
      }
      this.ok = true
      const s = e.signal(f), ev = this.osc.push(s)
      if (this.osc.high) this.peak = Math.max(this.peak, s)
      if (ev === 'up') { this.upAt = now; this.peak = s; this.moveAt = now }
      if (ev === 'down') {
        this.count++; this.moveAt = now
        if (this.count >= e.target) return this.finish(now, this.count + '. ')
        const tip = e.review && e.review({ peak: this.peak, dur: now - this.upAt })
        const use = tip && (this.said[tip] = (this.said[tip] || 0) + 1) <= 2
        this.speak(this.count + '.' + (use ? ' ' + tip : ''), now)
      }
      if (now - this.moveAt > 45000) this.goBlind(now, 'I will count for you. Follow my pace.')
      else if (now - this.moveAt > 18000 && now > this.quiet && now - this.cueAt > 18000) { this.cueAt = now; this.speak(e.nudge, now) }
      return
    }
    // hold
    let run = this.blind
    if (!this.blind) {
      const ok = !!e.inPose(f, this.mem)
      if (ok) { this.lastOk = now; this.badSince = 0 } else this.badSince ||= now
      run = ok || (this.lastOk && now - this.lastOk < 700)
      this.ok = run
      if (ok && !this.said.good && now > this.quiet) { this.said.good = 1; this.speak('Good. Hold it there and breathe.', now) }
      if (!ok && now - this.badSince > 30000) return this.goBlind(now, 'I will time this one for you. Do what feels comfortable.')
      if (!run && now > this.quiet + 1200 && now - this.cueAt > 7000) { this.cueAt = now; this.speak(e.fix(f), now) }
    } else if (now < this.quiet && !this.held) return
    if (!run) return
    const before = this.held; this.held += dt / 1000
    if (this.held >= e.target) return this.finish(now)
    const half = e.target / 2
    if (e.breath) {
      if (Math.floor(this.held / 30) > Math.floor(before / 30)) this.speak(Math.round(e.target - this.held) + ' seconds left. Breathe in slowly, and out.', now)
    } else if (e.target >= 20 && before < half && this.held >= half && now > this.quiet) this.speak('Halfway.', now)
  }
  get view() {
    const e = this.e || { name: 'Camera check', kind: 'frame' }
    return {
      i: this.i, n: this.steps.length, name: e.name, sk: e.sk, kind: e.kind, target: e.target,
      count: this.count, held: this.held, state: this.state, introUntil: this.introUntil || 0, how: e.how || '', blind: this.blind, ok: this.ok, cue: this.cue,
      frac: this.done ? 1 : e.kind === 'frame' ? 0 : e.kind === 'reps' ? this.count / e.target : this.held / e.target
    }
  }
}
