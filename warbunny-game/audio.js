// War Bunny sound. Everything is made in code with the Web Audio API: no sound files.
// window.WBAudio = { wake, sfx(kind), mood(name), setMute(bool) }
;(() => {
  let ac, out, noiseBuf
  let mute = false
  let mood = 'off'
  let beat = 0
  let nextAt = 0
  let timer = 0

  const wake = () => {
    try {
      if (!ac) {
        ac = new AudioContext()
        const comp = ac.createDynamicsCompressor()
        out = ac.createGain()
        out.gain.value = mute ? 0 : 0.9
        out.connect(comp)
        comp.connect(ac.destination)
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
        const a = noiseBuf.getChannelData(0)
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
        timer = setInterval(tick, 60)
      }
      ac.resume()
    } catch {
      ac = null
    }
  }

  // one enveloped oscillator note
  function tone(type, f0, f1, at, len, vol) {
    const o = ac.createOscillator()
    const g = ac.createGain()
    o.type = type
    o.frequency.setValueAtTime(f0, at)
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + len)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(vol, at + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, at + len)
    o.connect(g)
    g.connect(out)
    o.start(at)
    o.stop(at + len + 0.02)
  }

  // a burst of filtered noise
  function hiss(kind, freq, at, len, vol, q = 0.8) {
    const s = ac.createBufferSource()
    const f = ac.createBiquadFilter()
    const g = ac.createGain()
    s.buffer = noiseBuf
    s.loop = true
    f.type = kind
    f.frequency.value = freq
    f.Q.value = q
    g.gain.setValueAtTime(vol, at)
    g.gain.exponentialRampToValueAtTime(0.0001, at + len)
    s.connect(f)
    f.connect(g)
    g.connect(out)
    s.start(at, Math.random() * 0.5)
    s.stop(at + len + 0.02)
  }

  const SFX = {
    shot: n => {
      hiss('lowpass', 2400, n, 0.28, 0.5)
      tone('square', 180, 50, n, 0.12, 0.2)
    },
    boar: n => {
      for (let i = 0; i < 6; i++) hiss('lowpass', 220, n + i * 0.16, 0.14, 0.8)
      tone('sawtooth', 95, 60, n, 0.9, 0.16)
    },
    wall: n => {
      hiss('lowpass', 600, n, 0.8, 0.9)
      tone('sine', 90, 30, n, 0.5, 0.5)
    },
    see: n => {
      tone('triangle', 520, 520, n, 0.09, 0.16)
      tone('triangle', 780, 780, n + 0.08, 0.16, 0.16)
    },
    step: n => hiss('bandpass', 900, n, 0.05, 0.07, 2),
    jump: n => tone('sine', 260, 520, n, 0.14, 0.1),
    land: n => {
      hiss('lowpass', 400, n, 0.1, 0.25)
      tone('sine', 110, 60, n, 0.1, 0.2)
    },
    stomp: n => {
      tone('sine', 160, 40, n, 0.22, 0.6)
      hiss('lowpass', 900, n, 0.12, 0.4)
    },
    hurt: n => {
      tone('sawtooth', 300, 90, n, 0.3, 0.22)
      hiss('highpass', 1800, n, 0.1, 0.2)
    },
    lamp: n => {
      hiss('highpass', 4000, n, 0.25, 0.3)
      tone('triangle', 1800, 600, n, 0.2, 0.08)
    },
    hide: n => tone('sine', 196, 147, n, 0.25, 0.07),
    score: n => {
      tone('triangle', 880, 880, n, 0.08, 0.08)
      tone('triangle', 1320, 1320, n + 0.07, 0.14, 0.08)
    },
    ui: n => tone('triangle', 660, 660, n, 0.05, 0.07),
    crow: n => {
      tone('sawtooth', 760, 520, n, 0.13, 0.12)
      tone('sawtooth', 720, 480, n + 0.17, 0.16, 0.12)
    },
    gate: n => {
      tone('square', 1400, 900, n, 0.05, 0.1)
      hiss('bandpass', 1800, n, 0.2, 0.3, 3)
      tone('sine', 140, 90, n + 0.05, 0.25, 0.25)
    },
    page: n => hiss('bandpass', 2600, n, 0.06, 0.06, 1.5),
    win: n =>
      [392, 494, 587, 784].forEach((f, i) => tone('triangle', f, f, n + i * 0.11, 0.3, 0.12)),
    fall: n => [330, 262, 196].forEach((f, i) => tone('triangle', f, f, n + i * 0.16, 0.35, 0.12)),
  }

  function sfx(kind) {
    if (mute || !ac || !SFX[kind]) return
    SFX[kind](ac.currentTime)
  }

  // ---------- music: a small plucked loop that changes with what is happening ----------
  const hz = n => 440 * 2 ** ((n - 69) / 12)
  // each mood: tempo, bass notes per bar, melody pool, and how busy it is
  const MOODS = {
    sneak: { bpm: 76, bass: [38, 38, 41, 36], pool: [62, 65, 67, 69, 72], busy: 0.3, tick: 0 },
    alert: { bpm: 132, bass: [38, 38, 39, 39], pool: [62, 63, 66, 69, 70], busy: 0.75, tick: 1 },
    ride: { bpm: 148, bass: [38, 41, 43, 36], pool: [62, 65, 67, 69, 72, 74], busy: 0.7, tick: 1 },
    home: { bpm: 68, bass: [43, 40, 36, 38], pool: [67, 71, 72, 74, 76], busy: 0.35, tick: 0 },
    talk: { bpm: 60, bass: [38, 36, 34, 36], pool: [62, 65, 69], busy: 0.15, tick: 0 },
  }
  let seed = 7
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff

  function tick() {
    if (!ac || mute || mood === 'off' || ac.state !== 'running') return
    const m = MOODS[mood]
    const stepLen = 60 / m.bpm / 2 // eighth notes
    if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.05
    while (nextAt < ac.currentTime + 0.2) {
      const i = beat % 8
      const bar = Math.floor(beat / 8) % 4
      if (i === 0 || i === 5) tone('triangle', hz(m.bass[bar]), hz(m.bass[bar]), nextAt, 0.5, 0.2)
      if (rnd() < m.busy && i !== 0) {
        const n = m.pool[Math.floor(rnd() * m.pool.length)]
        tone('sine', hz(n), hz(n), nextAt, 0.35, 0.07)
      }
      if (m.tick) hiss('highpass', 6000, nextAt, 0.03, i % 2 ? 0.03 : 0.06)
      beat++
      nextAt += stepLen
    }
  }

  window.WBAudio = {
    wake,
    sfx,
    mood(name) {
      if (name === mood) return
      mood = MOODS[name] ? name : 'off'
      beat = 0
    },
    setMute(v) {
      mute = v
      if (out) out.gain.value = v ? 0 : 0.9
    },
    get ready() {
      return !!ac
    },
    stop() {
      clearInterval(timer)
    },
  }
})()
