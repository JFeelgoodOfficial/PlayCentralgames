// War Bunny sound. Everything is made in code with the Web Audio API: no sound files.
// window.WBAudio = { wake, sfx(kind), mood(name), setMute(bool), setMusic(bool) }
;(() => {
  let ac, out, mus, noiseBuf
  let mute = false
  let quiet = false // music off, sounds still on
  let mood = 'off'
  let beat = 0
  let nextAt = 0
  let timer = 0
  const LEVEL = 0.8

  const wake = () => {
    try {
      if (!ac) {
        ac = new AudioContext()
        const comp = ac.createDynamicsCompressor()
        out = ac.createGain()
        out.gain.value = mute ? 0 : 0.9
        out.connect(comp)
        comp.connect(ac.destination)
        // the music has its own volume, and an echo to give it a room
        mus = ac.createGain()
        mus.gain.value = quiet ? 0 : LEVEL
        mus.connect(out)
        const echo = ac.createDelay(1),
          back = ac.createGain(),
          wet = ac.createGain()
        echo.delayTime.value = 0.31
        back.gain.value = 0.28
        wet.gain.value = 0.22
        mus.connect(echo)
        echo.connect(back)
        back.connect(echo)
        echo.connect(wet)
        wet.connect(out)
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
  function tone(type, f0, f1, at, len, vol, to = out) {
    const o = ac.createOscillator()
    const g = ac.createGain()
    o.type = type
    o.frequency.setValueAtTime(f0, at)
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + len)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(vol, at + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, at + len)
    o.connect(g)
    g.connect(to)
    o.start(at)
    o.stop(at + len + 0.02)
  }

  // a burst of filtered noise
  function hiss(kind, freq, at, len, vol, q = 0.8, to = out) {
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
    g.connect(to)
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

  // ---------- music: a written score, played by instruments made in code ----------
  // One theme, a waltz in D minor, and settings of it for each part of the game.
  // A chord is [bass note, the three notes above it]. Notes are MIDI numbers.
  const hz = n => 440 * 2 ** ((n - 69) / 12)
  const CH = {
    Dm: [38, [62, 65, 69]],
    Gm: [43, [62, 67, 70]],
    A: [45, [61, 64, 69]],
    Bb: [46, [62, 65, 70]],
    F: [41, [60, 65, 69]],
    C: [36, [60, 64, 67]],
    Eb: [39, [63, 67, 70]],
  }
  // The theme, eight bars of three beats. Each note is [step in the bar, note, length in steps].
  const THEME = [
    [
      [0, 69, 4],
      [4, 74, 2],
    ],
    [
      [0, 77, 4],
      [4, 76, 2],
    ],
    [
      [0, 74, 2],
      [2, 70, 2],
      [4, 67, 2],
    ],
    [
      [0, 69, 4],
      [4, 73, 2],
    ],
    [
      [0, 74, 4],
      [4, 77, 2],
    ],
    [
      [0, 77, 4],
      [4, 74, 2],
    ],
    [
      [0, 76, 2],
      [2, 74, 2],
      [4, 73, 2],
    ],
    [[0, 74, 6]],
  ]
  const WALTZ = ['Dm', 'Dm', 'Gm', 'A', 'Dm', 'Bb', 'A', 'Dm']
  // each setting: speed, beats in a bar, steps in a beat, chords, who plays the tune, and the backing
  const MOODS = {
    // the first screen and the film
    theme: {
      bpm: 104,
      beats: 3,
      div: 2,
      chords: WALTZ,
      tune: THEME,
      lead: 'box',
      comp: 'waltz',
      pad: 0.05,
    },
    // a conversation: the theme, slower, over held chords
    talk: {
      bpm: 80,
      beats: 3,
      div: 2,
      chords: WALTZ,
      tune: THEME,
      lead: 'box',
      comp: 'hush',
      pad: 0.06,
      soft: 0.6,
    },
    // the masked ball: the theme as a dance
    ball: {
      bpm: 138,
      beats: 3,
      div: 2,
      chords: WALTZ,
      tune: THEME,
      lead: 'reed',
      comp: 'waltz',
      pad: 0.04,
    },
    // creeping: plucked bass, and pieces of the theme
    sneak: {
      bpm: 84,
      beats: 4,
      div: 2,
      chords: ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Dm', 'Gm', 'A'],
      tune: [
        [],
        [],
        [
          [0, 74, 2],
          [2, 70, 2],
          [4, 65, 4],
        ],
        [
          [0, 69, 3],
          [4, 73, 4],
        ],
        [],
        [
          [4, 69, 2],
          [6, 74, 2],
        ],
        [
          [0, 77, 2],
          [2, 74, 2],
          [4, 70, 4],
        ],
        [
          [0, 76, 2],
          [2, 73, 2],
          [4, 69, 4],
        ],
      ],
      lead: 'box',
      comp: 'creep',
      pad: 0.035,
      soft: 0.7,
    },
    // seen: fast, with drums
    alert: {
      bpm: 146,
      beats: 4,
      div: 2,
      chords: ['Dm', 'Dm', 'Eb', 'A'],
      tune: [
        [
          [0, 74, 1],
          [1, 77, 1],
          [2, 81, 2],
          [5, 80, 1],
          [6, 81, 2],
        ],
        [
          [0, 74, 1],
          [1, 77, 1],
          [2, 81, 2],
          [5, 79, 1],
          [6, 77, 2],
        ],
        [
          [0, 75, 1],
          [1, 79, 1],
          [2, 82, 2],
          [6, 79, 2],
        ],
        [
          [0, 76, 2],
          [2, 73, 2],
          [4, 69, 2],
          [6, 73, 2],
        ],
      ],
      lead: 'reed',
      comp: 'chase',
    },
    // riding the boar: a gallop, and the theme turned brave
    ride: {
      bpm: 116,
      beats: 4,
      div: 4,
      chords: ['Dm', 'F', 'C', 'A'],
      tune: [
        [
          [0, 74, 6],
          [6, 77, 2],
          [8, 81, 8],
        ],
        [
          [0, 81, 4],
          [4, 79, 4],
          [8, 77, 8],
        ],
        [
          [0, 76, 6],
          [6, 79, 2],
          [8, 84, 8],
        ],
        [
          [0, 85, 4],
          [4, 81, 4],
          [8, 76, 8],
        ],
      ],
      lead: 'reed',
      comp: 'gallop',
      pad: 0.04,
    },
    // the house: the theme in a major key, as a lullaby
    home: {
      bpm: 92,
      beats: 3,
      div: 2,
      chords: ['F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'C', 'F'],
      tune: [
        [
          [0, 72, 4],
          [4, 77, 2],
        ],
        [
          [0, 81, 4],
          [4, 79, 2],
        ],
        [
          [0, 77, 2],
          [2, 74, 2],
          [4, 70, 2],
        ],
        [
          [0, 72, 4],
          [4, 76, 2],
        ],
        [
          [0, 77, 4],
          [4, 81, 2],
        ],
        [
          [0, 81, 4],
          [4, 77, 2],
        ],
        [
          [0, 79, 2],
          [2, 77, 2],
          [4, 76, 2],
        ],
        [[0, 77, 6]],
      ],
      lead: 'box',
      comp: 'waltz',
      pad: 0.045,
      soft: 0.8,
    },
  }

  // a music box: a pure note with two faint overtones, ringing out
  function box(n, at, len, v) {
    const f = hz(n),
      ring = Math.min(1.6, len + 0.7)
    tone('sine', f, f, at, ring, v, mus)
    tone('sine', f * 2, f * 2, at, ring * 0.6, v * 0.3, mus)
    tone('sine', f * 3, f * 3, at, ring * 0.3, v * 0.12, mus)
  }
  // a reed: a square wave with the edge taken off, held for the length of the note
  function reed(n, at, len, v) {
    const o = ac.createOscillator(),
      f = ac.createBiquadFilter(),
      g = ac.createGain()
    o.type = 'square'
    o.frequency.value = hz(n)
    f.type = 'lowpass'
    f.frequency.value = 1700
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(v * 0.5, at + 0.02)
    g.gain.setValueAtTime(v * 0.5, at + Math.max(0.03, len - 0.05))
    g.gain.exponentialRampToValueAtTime(0.0001, at + len + 0.08)
    o.connect(f)
    f.connect(g)
    g.connect(mus)
    o.start(at)
    o.stop(at + len + 0.12)
  }
  // strings held under a bar: two saw waves a little apart on each note, well filtered
  function pad(notes, at, len, v) {
    const f = ac.createBiquadFilter(),
      g = ac.createGain()
    f.type = 'lowpass'
    f.frequency.value = 850
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(v, at + Math.min(0.4, len * 0.4))
    g.gain.setValueAtTime(v, at + len * 0.8)
    g.gain.linearRampToValueAtTime(0.0001, at + len + 0.3)
    f.connect(g)
    g.connect(mus)
    for (const n of notes)
      for (const d of [-5, 5]) {
        const o = ac.createOscillator()
        o.type = 'sawtooth'
        o.frequency.value = hz(n)
        o.detune.value = d
        o.connect(f)
        o.start(at)
        o.stop(at + len + 0.35)
      }
  }
  const pluck = (n, at, v, len = 0.3) => tone('triangle', hz(n), hz(n), at, len, v, mus)
  const low = (n, at, len, v) => {
    tone('sine', hz(n), hz(n), at, len, v, mus)
    tone('triangle', hz(n + 12), hz(n + 12), at, len * 0.6, v * 0.35, mus)
  }
  const kick = (at, v) => tone('sine', 130, 42, at, 0.16, v, mus)
  const snare = (at, v) => {
    hiss('bandpass', 1900, at, 0.11, v, 0.7, mus)
    tone('triangle', 190, 150, at, 0.07, v * 0.5, mus)
  }
  const hat = (at, v) => hiss('highpass', 7000, at, 0.03, v, 0.8, mus)
  const LEAD = { box, reed }
  // The backing. i: step in the bar. r: bass note. c: chord notes. n: one step, in seconds.
  const COMP = {
    // bass on one, the chord on two and three
    waltz(m, i, r, c, at, n) {
      if (i === 0) low(r, at, n * m.div * 2, 0.2)
      else if (i % m.div === 0) for (const k of c) pluck(k, at, 0.035)
    },
    hush(m, i, r, c, at, n) {
      if (i === 0) low(r, at, n * m.div * 3, 0.12)
    },
    creep(m, i, r, c, at) {
      const k = { 0: 0, 3: 0, 4: 7, 6: 12 }[i]
      if (k !== undefined) pluck(r + 12 + k, at, 0.13, 0.22)
      if (i === 0) low(r, at, 0.5, 0.12)
      if (i === 2 || i === 6) hat(at, 0.025)
    },
    chase(m, i, r, c, at, n) {
      low(r + (i % 2 ? 12 : 0), at, n * 0.9, 0.17)
      if (i % 4 === 0) kick(at, 0.5)
      if (i % 4 === 2) snare(at, 0.2)
      hat(at, i % 2 ? 0.03 : 0.05)
      if (i === 0 || i === 3 || i === 6) for (const k of c) pluck(k + 12, at, 0.04, 0.16)
    },
    gallop(m, i, r, c, at, n) {
      const q = i % 4
      if (q !== 1) {
        kick(at, q ? 0.26 : 0.46)
        low(r + (q === 3 ? 7 : 0), at, n * 0.9, q ? 0.1 : 0.17)
      }
      if (i === 4 || i === 12) snare(at, 0.16)
      if (i % 8 === 0) for (const k of c) pluck(k + 12, at, 0.04, 0.3)
    },
  }

  function tick() {
    if (!ac || mute || quiet || mood === 'off' || ac.state !== 'running') return
    const m = MOODS[mood],
      n = 60 / m.bpm / m.div,
      per = m.beats * m.div
    if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.05
    while (nextAt < ac.currentTime + 0.2) {
      const i = beat % per,
        bar = Math.floor(beat / per),
        [r, c] = CH[m.chords[bar % m.chords.length]]
      COMP[m.comp](m, i, r, c, nextAt, n)
      if (i === 0 && m.pad) pad(c, nextAt, n * per, m.pad)
      for (const [at, note, len] of m.tune[bar % m.tune.length])
        if (at === i) LEAD[m.lead](note, nextAt, len * n, 0.13 * (m.soft || 1))
      beat++
      nextAt += n
    }
  }

  window.WBAudio = {
    wake,
    sfx,
    mood(name) {
      if (name === mood) return
      mood = MOODS[name] ? name : 'off'
      beat = 0
      // dip for a moment so one piece does not run into the next
      if (ac && !quiet) {
        const n = ac.currentTime
        mus.gain.cancelScheduledValues(n)
        mus.gain.setValueAtTime(mus.gain.value, n)
        mus.gain.linearRampToValueAtTime(LEVEL * 0.15, n + 0.12)
        mus.gain.linearRampToValueAtTime(LEVEL, n + 0.7)
        nextAt = n + 0.22
      }
    },
    setMute(v) {
      mute = v
      if (out) out.gain.value = v ? 0 : 0.9
    },
    setMusic(on) {
      quiet = !on
      if (!ac) return
      mus.gain.cancelScheduledValues(ac.currentTime)
      mus.gain.value = on ? LEVEL : 0
    },
    // the piece playing now, and how many steps of it have been played
    get now() {
      return mood
    },
    // 'running' once the browser has let sound start, 'none' before the first tap
    get state() {
      return ac ? ac.state : 'none'
    },
    get steps() {
      return beat
    },
    get ready() {
      return !!ac
    },
    stop() {
      clearInterval(timer)
    },
  }
})()
