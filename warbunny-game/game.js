/* global LEVELS, RIDE, TALKS, FLOW */
// War Bunny. Plain canvas, no libraries. Levels and story live in levels.js.
;(() => {
  // ---------- art: pieces cut from the original drawings; [x,y] is where each sat in its source image ----------
  const AT = {
    ear1: [120, 15],
    ear2: [165, 40],
    head: [95, 174],
    torso: [60, 244],
    gun: [95, 440],
    gears: [157, 5],
    ghead: [220, 174],
    gtorso: [152, 240],
    rifle: [242, 322],
    boar: [87.5, 263.5, 0.5],
    bl1: [495.5, 616.0, 0.5],
    bl2: [423.5, 600.0, 0.5],
    bl3: [251.5, 632.0, 0.5],
    bl4: [174.0, 600.0, 0.5],
    lady: [0, 0],
    fox: [0, 0],
    wheat: [0, 0],
    hob: [0, 0],
    diane: [0, 0],
    lovers: [0, 0],
  }
  const IMGDIR = 'images/warbunny/'
  const IMG = {}
  const $ = i => document.getElementById(i)
  const cv = $('c'),
    g = cv.getContext('2d'),
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  const put = k => {
    const i = IMG[k],
      [x, y, s = 1] = AT[k]
    g.drawImage(i, x, y, i.width * s, i.height * s)
  }
  const spin = (x, y, a, f) => {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.translate(-x, -y)
    f()
    g.restore()
  }
  const COL = ['#b03fb0', '#f3a6c4', '#3f9fe6', '#f0dc3c']
  // A seeded random, so a run can be replayed exactly from its inputs. Each level restarts it.
  let rseed = 1
  const rand = () => (rseed = (rseed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff
  const A = window.WBAudio

  // ---------- level ----------
  // The levels, conversations and chapter order live in levels.js. load() makes one of them current.
  let LV,
    END,
    ZONES,
    TIPS,
    CHECK,
    flow = -1,
    TK = null,
    R = null
  function load(l) {
    LV = l
    END = l.end
    ZONES = l.zones
    TIPS = l.tips
    CHECK = l.checks
  }
  const open = k => LV.unlock && LV.unlock[k] !== undefined && P.far >= LV.unlock[k]
  // Points: sneaking and dodging pay more than killing
  // A guard is worth 350 either way: slip past (200) or dodge twice (2 x 100), then stomp (150).
  // The two 1,000 bonuses can't both be earned, so a ghost run and a daring run tie at 3,100.
  const PTS = {
    past: 200,
    dodge: 100,
    stomp: 150,
    shot: 50,
    boar: 25,
    wheat: 500,
    ghost: 1000,
    daring: 1000,
    ammo: 50,
    fall: -250,
    gate: 300,
    lamp: 50,
    smash: 50,
    out: 500,
  }
  const JUMP = 760,
    GRAV = 1900,
    CLEAR = 92
  let pops = [],
    tally = {}
  function score(k, label, x, y = -250, n = 1) {
    if (!n) return
    tally[k] = (tally[k] || 0) + n
    $('score').textContent = total()
    if (label) pops.push({ x, y, s: `${label} ${PTS[k] > 0 ? '+' : ''}${PTS[k]}`, t: 0 })
  }
  const total = () =>
    Math.max(
      0,
      Object.entries(tally).reduce((a, [k, n]) => a + PTS[k] * n, 0)
    )
  let P,
    G,
    B,
    shots,
    splats,
    bits,
    wall,
    cam = 0,
    t = 0,
    flash = 0,
    shake = 0,
    mode = 'start',
    stats,
    check = 0
  const guard = (a, b, x = a) => ({
    a,
    b,
    x,
    dir: 1,
    ph: 0,
    v: 0,
    aware: 0,
    st: 'patrol',
    wait: 0,
    cool: 0,
    lost: 0,
    aim: 0,
    dead: 0,
    ear: 0,
    ev: 0,
    seek: 0,
  })
  function reset(full) {
    if (full) {
      rseed = 1
      check = 0
      tally = {}
      pops = []
      $('score').textContent = 0
      stats = { time: 0, hits: 0, shots: 0, seen: 0, falls: 0 }
      wall = { x: LV.wall || -1e6, w: 56, up: !!LV.wall }
      G = (LV.guards || []).map(q => guard(...q))
      LV.out = []
    } else for (const e of G) if (!e.dead) Object.assign(e, guard(e.a, e.b, e.b))
    P = {
      x: CHECK[check],
      dir: 1,
      v: 0,
      ph: 0,
      hp: 3,
      ammo: 4,
      aim: 0,
      ear: 0,
      ev: 0,
      lit: 0,
      hurt: 0,
      dead: 0,
      boar: 1,
      still: 0,
      h: 0,
      vy: 0,
      far: CHECK[check],
    }
    B = null
    shots = []
    splats = []
    bits = []
    hud()
  }
  const lit = i => !!LV.lamps && LV.lamps.includes(i) && !LV.out.includes(i)
  const zoneAt = x => ZONES.find((z, i) => x > z[0] + 14 && x < z[1] - 14 && !lit(i))
  const painted = x => splats.some(s => Math.abs(s.x - x) < 48 && s.life > 2.5)
  const hidden = () => P.h < 1 && !!zoneAt(P.x) && !painted(P.x) && P.lit <= 0
  const blocked = (a, b) => wall.up && (a - wall.x) * (b - wall.x) < 0

  // ---------- sound: made in audio.js ----------
  let mute = false
  const snd = kind => A.sfx(kind)
  // the music follows what is happening on screen
  function tune() {
    A.mood(
      mode === 'play'
        ? G.some(e => !e.dead && e.st === 'alert')
          ? 'alert'
          : 'sneak'
        : mode === 'ride'
          ? 'ride'
          : mode === 'home'
            ? 'home'
            : 'talk'
    )
  }

  // ---------- small effects: dust, a short freeze on a big hit, and the iris between scenes ----------
  let dust = [],
    freeze = 0,
    iris = 0,
    wasHidden = false
  function puff(x, y, n, sp) {
    if (calm) return
    for (let i = 0; i < n; i++)
      dust.push({
        x: x + (rand() - 0.5) * 30,
        y: y - rand() * 6,
        vx: (rand() - 0.5) * sp,
        vy: -rand() * sp * 0.45,
        r: 3 + rand() * 6,
        t: 0,
      })
  }
  function dusty(dt) {
    for (const d of dust) {
      d.t += dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.vx *= 1 - dt * 3
      d.vy *= 1 - dt * 3
    }
    dust = dust.filter(d => d.t < 0.55)
  }

  // ---------- rules ----------
  const key = { left: 0, right: 0 }
  function shoot() {
    if (mode !== 'play' || !open('shoot') || P.dead || P.ammo < 1 || P.aim > 0.35) return
    P.ammo--
    stats.shots++
    P.aim = 0.6
    P.lit = 1.4
    flash = 0.07
    shake = 5
    snd('shot')
    shots.push({ x: P.x + P.dir * 62, y: -117 - P.h, v: P.dir * 1150, mine: true })
    for (const e of G)
      if (!e.dead && Math.abs(e.x - P.x) < 720 && !blocked(e.x, P.x) && e.st === 'patrol') {
        e.st = 'search'
        e.seek = P.x
        e.lost = 0
        e.wait = 0.35
      }
    hud()
  }
  function jump() {
    if (mode === 'home') return upstairs()
    if (((mode === 'play' && open('jump')) || mode === 'ride') && !P.dead && P.h <= 0) {
      P.vy = JUMP
      snd('jump')
      puff(P.x, 0, 4, 120)
    }
  }
  function boar() {
    if (mode === 'ride' && !P.dead && R.cool <= 0) {
      R.charge = 0.75
      R.cool = 1.25
      snd('boar')
      return
    }
    if (mode !== 'play' || !LV.boar || P.dead || P.boar < 1) return
    P.boar = 0
    B = { x: P.x - P.dir * 360, dir: P.dir, go: 0, last: P.x - P.dir * 360 }
    snd('boar')
    hud()
  }
  function splat(x) {
    const y = -20 - rand() * 170,
      r = 26 + rand() * 34,
      c = COL[(rand() * 4) | 0],
      d = []
    for (let i = 0; i < 7; i++) {
      const a = rand() * 6.3,
        l = r * (0.7 + rand() * 0.9)
      d.push([Math.cos(a) * l, Math.sin(a) * l, r * (0.12 + rand() * 0.3)])
    }
    splats.push({
      x,
      y,
      r,
      c,
      d,
      life: 15 + rand() * 3,
      age: 0,
      drip: 20 + rand() * 50,
    })
  }
  function drop(e, d) {
    e.dead = 0.001
    e.fall = d
    e.aim = 0
  }
  function hurt() {
    if (P.dead || P.hurt > 0) return
    P.hp--
    P.hurt = 0.8
    stats.hits++
    shake = 8
    freeze = 0.09
    snd(P.hp < 1 ? 'fall' : 'hurt')
    if (P.hp < 1) {
      drop(P, -P.dir)
      P.fell = 1
      stats.falls++
      score('fall', 'Down', P.x)
    }
    hud()
  }
  function ears(o, dt) {
    const want = -o.v * o.dir * 0.0016 - (o.vy || 0) * 0.0007
    o.ev += ((want - o.ear) * 160 - o.ev * 11) * dt
    o.ear += o.ev * dt
  }
  function step(dt) {
    t += dt
    flash = Math.max(0, flash - dt)
    shake = Math.max(0, shake - dt * 22)
    if (mode === 'home') return homeStep(dt)
    if (mode === 'ride') return rideStep(dt)
    if (mode !== 'play') {
      P.v = 0
      if (TK) {
        for (const p of pops) p.t += dt
        if (pet) pet.hop = Math.max(0, (pet.hop || 0) - dt)
      }
      ears(P, dt)
      return
    }
    stats.time += dt
    dusty(dt)
    if (P.h > 0 || P.vy > 0) {
      P.h += P.vy * dt
      P.vy -= GRAV * dt
      if (P.h <= 0) {
        P.h = P.vy = 0
        snd('land')
        puff(P.x, 0, 7, 190)
      }
    }
    // player
    if (P.dead) {
      P.dead += dt
      if (P.dead > 1.7) reset(false)
    } else {
      const w = (key.right ? 1 : 0) - (key.left ? 1 : 0)
      P.v += (w * 185 - P.v) * Math.min(1, dt * 12)
      if (w) P.dir = w
      let nx = P.x + P.v * dt
      if (wall.up && nx > wall.x - 52 && P.x < wall.x) nx = wall.x - 52
      for (const f of LV.fences || [])
        if (P.h < 42) {
          if (P.x <= f - 24 && nx > f - 24) nx = f - 24
          if (P.x >= f + 24 && nx < f + 24) nx = f + 24
        }
      P.x = Math.max(40, Math.min(END, nx))
      const foot = Math.floor(P.ph / Math.PI)
      P.ph += Math.abs(P.v) * dt * 0.034
      if (Math.floor(P.ph / Math.PI) !== foot && P.h <= 0) {
        snd('step')
        puff(P.x - P.dir * 12, 0, 1, 60)
      }
      P.still = Math.abs(P.v) < 14 && P.h <= 0 ? P.still + dt : 0
      const hid = hidden() && P.still > 0.12
      if (hid && !wasHidden) snd('hide')
      wasHidden = hid
      P.aim = Math.max(0, P.aim - dt)
      P.lit = Math.max(0, P.lit - dt)
      P.hurt = Math.max(0, P.hurt - dt)
      if (P.boar < 1 && !B) {
        P.boar = Math.min(1, P.boar + dt / 12)
        $('boar').style.setProperty('--c', P.boar * 100 + '%')
      }
      CHECK.forEach((c, i) => {
        if (i > check && P.x > c) check = i
      })
      if (P.x > P.far) P.far = P.x
      pad()
      if (P.x > LV.goal.x - 25) finish()
    }
    ears(P, dt)
    // guards
    for (const e of G) {
      if (e.dead) {
        e.dead += dt
        continue
      }
      const d = P.x - e.x,
        ad = Math.abs(d),
        front = d * e.dir > 0
      if (P.vy < 0 && ad < 46 && P.h > 70 && P.h < 165 && !P.dead) {
        drop(e, P.dir)
        P.vy = 520
        score('stomp', 'Stomped', e.x)
        snd('stomp')
        puff(e.x, -150, 10, 260)
        freeze = 0.07
        shake = 6
        continue
      }
      if (!e.past && !P.dead && d > 70 && e.st === 'patrol' && !e.spotted && !(e.aware > 0.5)) {
        e.past = 1
        score('past', 'Slipped past', P.x)
        snd('score')
      }
      const cover = hidden() && (P.still > 0.12 || ad > 100)
      const sees = !P.dead && front && ad < 350 && !blocked(e.x, P.x) && !cover
      if (sees) {
        e.aware = Math.min(1, e.aware + dt / (0.3 + (ad / 350) * 0.8))
        e.lost = 0
        e.seek = P.x
      } else {
        e.aware = Math.max(0, e.aware - dt * 0.45)
        e.lost += dt
      }
      if (sees && e.aware >= 1 && e.st !== 'alert') {
        e.st = 'alert'
        e.cool = 0.65
        e.spotted = 1
        stats.seen++
        snd('see')
      }
      let v = 0
      if (e.st === 'alert') {
        if (sees) e.dir = Math.sign(d) || 1
        e.aim = Math.min(1, e.aim + dt * 5)
        e.cool -= dt
        if (sees && e.cool <= 0) {
          e.cool = 0.85
          shots.push({ x: e.x + e.dir * 58, y: -112, v: e.dir * 820, by: e })
          snd('shot')
          shake = 3
          e.kick = 0.08
        }
        if (!sees && ad < 350 && !front && !cover && !P.dead) e.dir = Math.sign(d)
        if (e.lost > 1.3) {
          e.st = 'search'
          e.wait = 0.5
        }
      } else {
        e.aim = Math.max(0, e.aim - dt * 4)
        if (e.wait > 0) {
          e.wait -= dt
          if (e.wait <= 0 && e.st === 'patrol') e.dir = e.x > (e.a + e.b) / 2 ? -1 : 1
        } else if (e.st === 'search') {
          const k = e.seek - e.x
          if (Math.abs(k) > 70 && !(wall.up && Math.abs(e.x + Math.sign(k) * 40 - wall.x) < 20)) {
            e.dir = Math.sign(k)
            v = e.dir * 105
          } else if (e.lost > 4) {
            e.st = 'patrol'
          }
        } else if ((e.dir > 0 && e.x >= e.b) || (e.dir < 0 && e.x <= e.a)) e.wait = 1.5
        else v = e.dir * 72
      }
      e.v += (v - e.v) * Math.min(1, dt * 10)
      e.x += e.v * dt
      e.ph += Math.abs(e.v) * dt * 0.036
      ears(e, dt)
    }
    // bullets
    for (const s of shots) {
      const o = s.x
      s.x += s.v * dt
      const hit = x => (o - x) * (s.x - x) <= 0 || Math.abs(s.x - x) < 14
      if (s.mine && LV.lamps)
        for (const i of LV.lamps)
          if (lit(i) && s.y < -88 && s.y > -185) {
            const x = (ZONES[i][0] + ZONES[i][1]) / 2
            if (hit(x)) {
              LV.out.push(i)
              s.off = 1
              score('lamp', 'Light out', x)
              snd('lamp')
              for (let q = 0; q < 8; q++)
                bits.push({
                  x,
                  y: -128,
                  vx: rand() * 300 - 150,
                  vy: -rand() * 200,
                  r: 4 + rand() * 4,
                  a: 0,
                  s: 9,
                })
            }
          }
      if (wall.up && hit(wall.x)) s.off = 1
      else if (s.mine) {
        for (const e of G)
          if (!s.off && !e.dead && s.y > -205 && hit(e.x)) {
            s.off = 1
            drop(e, Math.sign(s.v))
            score('shot', 'Shot', e.x)
          }
      } else if (!P.dead && !s.gone && hit(P.x)) {
        if (P.h > CLEAR) {
          s.gone = 1
          s.by.paid = (s.by.paid || 0) + 1
          if (s.by.paid < 3 && !s.by.past) {
            score('dodge', 'Dodged', P.x, -250 - P.h)
            snd('score')
          }
        } else {
          s.off = 1
          hurt()
        }
      }
      if (Math.abs(s.x - P.x) > 1300) s.off = 1
    }
    shots = shots.filter(s => !s.off)
    // boar
    if (B) {
      B.go += dt
      B.x += B.dir * 640 * dt
      while (Math.abs(B.x - B.last) > 30) {
        B.last += B.dir * 30
        splat(B.last - B.dir * 110)
      }
      for (const e of G)
        if (!e.dead && Math.abs(e.x - B.x) < 75) {
          drop(e, B.dir)
          score('boar', 'Flattened', e.x)
        }
      if (wall.up && Math.abs(B.x + B.dir * 70 - wall.x) < 40) {
        wall.up = false
        B.broke = 1
        shake = 14
        snd('wall')
        for (let i = 0; i < 34; i++)
          bits.push({
            x: wall.x + rand() * wall.w - 28,
            y: -rand() * 250,
            vx: B.dir * (80 + rand() * 420),
            vy: -rand() * 380,
            r: 7 + rand() * 17,
            a: rand() * 6,
            s: rand() * 10 - 5,
          })
      }
      if (!wall.up && B.broke && Math.abs(B.x - wall.x) > 190) {
        for (let i = 0; i < 9; i++) splat(B.x + (rand() - 0.5) * 150)
        B = null
      } else if (Math.abs(B.x - P.x) > 1050) B = null
    }
    for (const s of splats) {
      s.age += dt
      s.life -= dt
    }
    splats = splats.filter(s => s.life > 0)
    for (const b of bits) {
      if (b.y < -b.r * 0.4 || b.vy < 0) {
        b.vy += 1300 * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.a += b.s * dt
      } else b.y = -b.r * 0.4
    }
    for (const p of pops) p.t += dt
    pops = pops.filter(p => p.t < 1.3)
    const tip = TIPS.filter(z => P.x >= z[0]).pop()[1]
    if ($('tip').textContent !== tip) $('tip').textContent = tip
  }
  let shown = ''
  function pad() {
    // buttons appear when the level teaches them
    const a = {
        jump: mode === 'ride' || mode === 'home' || open('jump'),
        shoot: open('shoot'),
        boar: mode === 'ride' || LV.boar,
      },
      k = JSON.stringify(a)
    if (k === shown) return
    const was = shown ? JSON.parse(shown) : {}
    shown = k
    for (const b in a) {
      $(b).hidden = !a[b]
      $(b).classList.toggle('new', !!a[b] && was[b] === false)
    }
  }
  function hud() {
    $('hp').innerHTML = [0, 1, 2].map(i => `<i class="${i < P.hp ? '' : 'off'}"></i>`).join('')
    $('ammo').textContent = P.ammo
    $('boar').style.setProperty('--c', P.boar * 100 + '%')
  }
  function finish() {
    const ride = mode === 'ride',
      kind = ride ? 'out' : LV.goal.kind
    mode = 'end'
    snd('win')
    key.left = key.right = 0
    $('tip').textContent = ''
    document.body.classList.remove('ride')
    const ghost = !ride && !stats.seen,
      dare = !ride && !ghost && !stats.hits && G.every(e => e.paid > 1)
    $('et').textContent = ride
      ? 'You both made it out'
      : ghost
        ? 'Nobody saw you'
        : dare
          ? 'Nobody could touch you'
          : kind === 'gate'
            ? 'You are in'
            : 'You reached the wheat'
    score(kind === 'gate' ? 'gate' : kind === 'out' ? 'out' : 'wheat')
    if (ghost) score('ghost')
    if (dare) score('daring')
    if (!ride) score('ammo', '', 0, 0, open('shoot') ? P.ammo : 0)
    const NAME = {
      gate: 'Inside the estate',
      wheat: 'Wheat reached',
      out: 'Escaped together',
      ghost: 'Never seen',
      daring: 'Untouchable',
      past: 'Guards slipped past',
      dodge: 'Bullets dodged',
      stomp: 'Guards stomped',
      shot: 'Guards shot',
      lamp: 'Lamps shot out',
      smash: 'Walls smashed',
      boar: 'Guards flattened',
      ammo: 'Bullets saved',
      fall: 'Times downed',
    }
    const pts = total(),
      pay = Math.floor(pts / 50),
      job = flow < 0
    home.wheat += pay
    save()
    let line = ''
    if (job)
      try {
        const best = +localStorage.getItem('warbunny-best') || 0
        if (pts > best) {
          localStorage.setItem('warbunny-best', pts)
          line = 'Your best yet. '
        } else line = `Your best is ${best}. `
      } catch {}
    const can = SHOP.filter(
      i => !home.own.includes(i[0]) && i[4] < home.floors && i[3] <= home.wheat
    )
      .sort((a, b) => b[3] - a[3])
      .slice(0, 2)
      .map(i => i[1].toLowerCase())
    $('es').innerHTML =
      '<table>' +
      Object.keys(NAME)
        .filter(k => tally[k])
        .map(
          k =>
            `<tr><td>${NAME[k]}${tally[k] > 1 ? ' x ' + tally[k] : ''}</td><td>${PTS[k] * tally[k]}</td></tr>`
        )
        .join('') +
      `<tr><td>Points</td><td>${pts}</td></tr></table><p>${line}${pts} points buys ${pay} wheat. You have ${home.wheat} to spend on your house${can.length ? ', enough for the ' + can.join(' or the ') : ''}.</p>`
    $('again').textContent = job ? 'Play again' : 'Continue'
    $('house2').textContent = job ? 'Go home' : 'Play it again'
    $('end').hidden = false
    $('again').focus()
  }

  // ---------- the boar ride ----------
  function startRide(at = 0, full = true) {
    const L = RIDE
    if (!L.zones) {
      L.zones = []
      for (let x = 420, i = 0; x < L.end - 800; x += 390, i++)
        if (!L.things.some(q => Math.abs(q[1] - x - 60) < 300))
          L.zones.push([x, x + 120, i % 2 ? 'hedge' : 'cyp'])
    }
    load(L)
    if (full) {
      rseed = 1
      check = 0
      tally = {}
      pops = []
      $('score').textContent = 0
      stats = { time: 0, hits: 0, shots: 0, seen: 1, falls: 0 }
    }
    wall = { x: -1e6, w: 56, up: false }
    G = []
    B = null
    shots = []
    splats = []
    bits = []
    P = {
      x: at,
      dir: 1,
      v: 300,
      ph: 0,
      hp: 3,
      ammo: 0,
      aim: 0,
      ear: 0,
      ev: 0,
      lit: 0,
      hurt: 0,
      dead: 0,
      boar: 1,
      still: 0,
      h: 0,
      vy: 0,
      far: at,
      sit: 1,
    }
    R = {
      go: 0,
      charge: 0,
      cool: 0,
      last: at,
      things: L.things
        .filter(q => q[1] > at + 500)
        .map(([k, x]) => ({
          k,
          x,
          e: k === 'guard' ? Object.assign(guard(x, x), { dir: -1 }) : null,
        })),
      mob: [0, 1, 2].map(i => Object.assign(guard(0, 0), { gap: 205 + i * 95, ph: i * 2, v: 300 })),
    }
    cam = at - 120
    hud()
    pad()
  }
  function smash(q, n, h) {
    for (let i = 0; i < n; i++)
      bits.push({
        x: q.x + rand() * 50 - 25,
        y: -rand() * h,
        vx: 150 + rand() * 520,
        vy: -rand() * 420,
        r: 6 + rand() * (h > 100 ? 17 : 7),
        a: rand() * 6,
        s: rand() * 10 - 5,
      })
  }
  function rideStep(dt) {
    stats.time += dt
    dusty(dt)
    const sp = P.dead ? 0 : R.charge > 0 ? 590 : RIDE.speed
    if (P.h > 0 || P.vy > 0) {
      P.h += P.vy * dt
      P.vy -= GRAV * dt
      if (P.h <= 0) {
        P.h = P.vy = 0
        snd('land')
        puff(P.x, 0, 8, 240)
      }
    }
    R.go += dt * (R.charge > 0 ? 1.4 : 1)
    R.charge = Math.max(0, R.charge - dt)
    R.cool = Math.max(0, R.cool - dt)
    P.hurt = Math.max(0, P.hurt - dt)
    P.boar = 1 - R.cool / 1.25
    $('boar').style.setProperty('--c', P.boar * 100 + '%')
    if (P.dead) {
      P.dead += dt
      if (P.dead > 1.5) return startRide(CHECK.filter(c => c <= P.x).pop(), false)
    }
    P.x += sp * dt
    P.v = 300
    ears(P, dt)
    while (P.x - R.last > 38) {
      R.last += 38
      splat(R.last - 120)
      splats[splats.length - 1].life = 4
    }
    for (const m of R.mob) {
      m.x = P.x - m.gap + Math.sin(t * 1.3 + m.gap) * 18
      m.ph += dt * 11
      m.v = 300
      ears(m, dt)
    }
    for (const q of R.things) {
      if (q.off) {
        if (q.e && q.e.dead) q.e.dead += dt
        continue
      }
      const d = q.x - P.x
      if (d < -300) {
        q.off = 1
        continue
      }
      if (P.dead) continue
      if (q.k === 'rail' && Math.abs(d) < 58 && P.h < 44) {
        q.off = 1
        smash(q, 9, 50)
        hurt()
      }
      if (q.k === 'wall' && d < 120) {
        q.off = 1
        smash(q, 34, 250)
        snd('wall')
        shake = 14
        if (R.charge > 0) score('smash', 'Smashed', q.x)
        else hurt()
      }
      if (q.k === 'guard') {
        const e = q.e
        e.aware = Math.min(1, Math.max(0, (980 - d) / 300))
        if (d < 980) e.st = 'alert'
        e.aim = Math.min(1, Math.max(0, (900 - d) / 120))
        e.cool = d < 760 ? 0.1 : 1
        if (d < 620 && !q.shot) {
          q.shot = 1
          shots.push({ x: q.x - 58, y: -62, v: -680, by: e })
          e.kick = 0.08
          snd('shot')
        }
        if (d < 95 && P.h < 118) {
          q.off = 1
          drop(e, 1)
          score('boar', 'Flattened', q.x)
        }
      }
    }
    for (const s of shots) {
      const o = s.x
      s.x += s.v * dt
      if (!s.gone && !P.dead && (o - P.x - 40) * (s.x - P.x - 40) <= 0) {
        s.gone = 1
        if (P.h > 62) score('dodge', 'Dodged', P.x + 60, -250 - P.h)
        else {
          s.off = 1
          hurt()
        }
      }
      if (s.x < P.x - 700) s.off = 1
    }
    shots = shots.filter(s => !s.off)
    for (const s of splats) {
      s.age += dt
      s.life -= dt
    }
    splats = splats.filter(s => s.life > 0)
    for (const b of bits) {
      if (b.y < -b.r * 0.4 || b.vy < 0) {
        b.vy += 1300 * dt
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.a += b.s * dt
      } else b.y = -b.r * 0.4
    }
    bits = bits.filter(b => b.x > P.x - 600)
    for (const p of pops) p.t += dt
    pops = pops.filter(p => p.t < 1.3)
    const tip = TIPS.filter(z => P.x >= z[0]).pop()[1]
    if ($('tip').textContent !== tip) $('tip').textContent = tip
    if (P.x > END - 450) finish()
  }

  // ---------- the story ----------
  function clear() {
    iris = 1
    dust = []
    wasHidden = false
    for (const i of ['start', 'end', 'name', 'store', 'talk']) $(i).hidden = true
    document.body.classList.remove('home', 'ride', 'talk')
    key.left = key.right = 0
    document.activeElement?.blur()
  }
  function go(i) {
    // run one step of the chapter
    TK = null
    clear()
    size()
    flow = i
    home.ch = i
    save()
    const f = FLOW[i]
    if (f.kind === 'talk') return talk(f)
    if (f.kind === 'ride') {
      mode = 'ride'
      document.body.classList.add('ride')
      return startRide()
    }
    load(LEVELS[f.id])
    mode = 'play'
    reset(true)
    cam = 0
    pad()
  }
  function talk(f) {
    const id = f.id
    TK = { id, i: 0, lines: TALKS[id] }
    if (f.at === 'home') {
      goHome(true)
      P.x = 150
      pet = { x: 300, f: 0, dir: -1, go: 0, v: 0, st: 'idle', t: 3, climb: null, plan: [] }
    } else if (f.at === 'ride') {
      startRide(RIDE.end - 450)
      R.things = []
      mode = 'talk'
    } else {
      load(LEVELS[f.at])
      reset(true)
      mode = 'talk'
      if (id === 'found') P.x = P.far = LV.goal.x - 25
      else P.x = 135
    }
    cam = Math.max(0, P.x - 90)
    document.body.classList.add('talk')
    $('talk').hidden = false
    say()
    $('next').focus()
  }
  // Who is speaking: a portrait cut from that character's drawing. [image, x, y, width, height]
  const FACE = {
    Hob: ['hob', 165, 0, 190, 270],
    Diane: ['diane', 0, 0, 143, 230],
    Wrena: ['lady', 70, 40, 130, 150],
    Florian: ['lovers', 130, 0, 150, 270],
    Maren: ['lovers', 262, 130, 190, 200],
  }
  const SIZES = [21, 25, 30]
  function face(who) {
    const c = $('face'),
      x = c.getContext('2d')
    c.hidden = !who || who === '>'
    if (c.hidden) return
    x.setTransform(1, 0, 0, 1, 0, 0)
    x.fillStyle = '#fff'
    x.fillRect(0, 0, c.width, c.height)
    if (who === 'Joey') {
      // Joey is a puppet, so his portrait is put together from his head and ears
      const k = Math.min(c.width / 160, c.height / 175)
      x.setTransform(k, 0, 0, k, (c.width - 160 * k) / 2 - 85 * k, -110 * k)
      for (const part of ['ear2', 'ear1', 'head']) x.drawImage(IMG[part], AT[part][0], AT[part][1])
      return
    }
    const f = FACE[who]
    if (!f) return (c.hidden = true)
    const k = Math.min(c.width / f[3], c.height / f[4])
    x.drawImage(
      IMG[f[0]],
      f[1],
      f[2],
      f[3],
      f[4],
      (c.width - f[3] * k) / 2,
      c.height - f[4] * k,
      f[3] * k,
      f[4] * k
    )
  }
  function textSize() {
    $('say').style.fontSize = SIZES[home.text || 0] + 'px'
  }
  // One line at a time. A line is [speaker, text]. No speaker: the story describes what happens.
  // Speaker '>': the player's next goal.
  function say() {
    const l = TK.lines[TK.i],
      goal = l[0] === '>'
    $('who').textContent = goal ? 'Your goal' : l[0]
    $('who').hidden = !l[0]
    $('say').textContent = l[1]
    $('say').className = goal ? 'goal' : l[0] ? '' : 'act'
    $('count').textContent = `${TK.i + 1} of ${TK.lines.length}`
    $('back').disabled = TK.i === 0
    $('next').textContent = TK.i === TK.lines.length - 1 ? (goal ? 'Go' : 'Continue') : 'Next'
    face(l[0])
    textSize()
    if (l[2] === 'free' && !TK.free) {
      snd('wall')
      TK.free = 1
      if (pet) pet.hop = 0.4
    }
  }
  function nextLine() {
    if (!TK) return
    snd('page')
    if (++TK.i < TK.lines.length) return say()
    endTalk()
  }
  function prevLine() {
    if (!TK || TK.i < 1) return
    TK.i--
    say()
  }
  function biggerText() {
    home.text = ((home.text || 0) + 1) % SIZES.length
    save()
    textSize()
  }
  function endTalk() {
    const id = TK.id
    TK = null
    $('talk').hidden = true
    document.body.classList.remove('talk')
    if (id === 'home') {
      $('name').hidden = false
      $('pet').focus()
      $('pet').select()
    } else go(flow + 1)
  }
  function named() {
    home.boar = ($('pet').value.trim() || 'Biscuit').slice(0, 14)
    home.done = 1
    home.ch = 0
    save()
    flow = -1
    goHome()
    $('tip').textContent = `${home.boar} is home. Spend your wheat in the shop.`
    shelf()
    $('store').hidden = false
  }
  function job() {
    TK = null
    clear()
    size()
    flow = -1
    load(LEVELS.job)
    mode = 'play'
    reset(true)
    cam = 0
    pad()
  }
  function menu() {
    const d = home.done
    $('go').textContent = d ? 'Tonight\'s job' : home.ch ? 'Continue Chapter 1' : 'Start Chapter 1'
    $('house1').hidden = !(d || home.own.length || home.floors > 1)
    $('redo').hidden = !(d || home.ch)
    $('redo').textContent = d ? 'Replay Chapter 1' : 'Start over'
  }

  // ---------- puppets ----------
  function limb(x, y, a, b, l1, l2, w1, w2, end) {
    const kx = x + Math.sin(a) * l1,
      ky = y + Math.cos(a) * l1,
      fx = kx + Math.sin(b) * l2,
      fy = ky + Math.cos(b) * l2
    g.lineCap = g.lineJoin = 'round'
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(kx, ky)
    g.lineWidth = w1
    g.stroke()
    g.beginPath()
    g.moveTo(kx, ky)
    g.lineTo(fx, fy)
    g.lineWidth = w2
    g.stroke()
    if (end === 'shoe')
      spin(fx, fy, Math.max(-0.5, Math.min(0.9, -b * 0.8)), () => {
        g.beginPath()
        g.moveTo(fx - 26, fy - 8)
        g.lineTo(fx + 22, fy - 10)
        g.quadraticCurveTo(fx + 44, fy + 6, fx + 78, fy + 14)
        g.quadraticCurveTo(fx + 88, fy + 27, fx + 70, fy + 28)
        g.lineTo(fx - 26, fy + 28)
        g.fill()
      })
    return [fx, fy]
  }
  function legs(o, hx, hy, gap, L, w, gy) {
    const go = Math.min(1, Math.abs(o.v) / 70),
      one = q => {
        const a = Math.sin(q) * 0.56 * go,
          k = (0.1 + Math.max(0, Math.cos(q)) * 1.05) * go
        return [a, a - k]
      }
    const A = one(o.ph),
      C = one(o.ph + Math.PI),
      dep = q => (Math.cos(q[0]) + Math.cos(q[1])) * L,
      air = Math.min(1, (o.h || 0) / 45)
    if (o.sit) {
      A[0] = 1.25
      A[1] = -0.35
      C[0] = 0.95
      C[1] = -0.5
    } else if (air) {
      for (const [q, u, w] of [
        [A, 0.95, -0.75],
        [C, 0.35, -1.05],
      ]) {
        q[0] += (u - q[0]) * air
        q[1] += (w - q[1]) * air
      }
    }
    const dy = o.sit ? 0 : gy - 28 - hy - (Math.max(dep(A), dep(C)) * (1 - air) + 2 * L * air)
    g.translate(0, dy)
    limb(
      hx + gap * (1 - go * 0.6),
      hy,
      C[0] + 0.05 * (1 - go),
      C[1] + 0.03 * (1 - go),
      L,
      L,
      w,
      w * 0.84,
      'shoe'
    )
    limb(
      hx - gap * (1 - go * 0.6),
      hy,
      A[0] - 0.05 * (1 - go),
      A[1] - 0.03 * (1 - go),
      L,
      L,
      w,
      w * 0.84,
      'shoe'
    )
  }
  function stand(o, s, cx, gy, f) {
    g.save()
    g.translate(o.x, -(o.h || 0))
    if (o.dead) {
      const u = Math.min(1, o.dead / 0.42)
      g.rotate(o.fall * u * u * 1.5)
      g.translate(0, -u * 8)
    }
    g.scale(o.dir * s, s)
    g.translate(-cx, -gy)
    g.fillStyle = g.strokeStyle = '#000'
    f()
    g.restore()
  }
  function rabbit(o) {
    stand(o, 0.225, 155, 853, () => {
      const br = Math.sin(t * 2.2) * 2.5
      g.save()
      legs(o, 161, 556, 31, 126, 82, 853)
      const go = o.sit ? 0 : Math.min(1, Math.abs(o.v) / 70),
        aim = o.sit ? 0.55 : Math.min(1, o.aim * 6),
        lean = o.sit ? 0.2 : go * 0.07,
        sw = Math.sin(o.ph) * 0.6 * go
      spin(160, 560, lean, () => {
        limb(192, 308, -sw + 0.05, -sw + 0.35, 112, 100, 46, 36)
        put('torso')
        g.save()
        g.translate(0, br)
        spin(142, 268, -lean * 0.7 + (o.hurt > 0 ? -0.25 : 0), () => {
          spin(182, 188, o.ear * 1.3 + Math.sin(t * 1.7) * 0.025, () => put('ear2'))
          spin(155, 184, o.ear + Math.sin(t * 1.7 + 1) * 0.02, () => put('ear1'))
          put('head')
          if (!o.dead && mode === 'play' && hidden()) {
            g.fillStyle = '#fff'
            g.beginPath()
            g.ellipse(170, 229, 24, 15, 0.25, 0, 7)
            g.fill()
            g.fillStyle = '#000'
            g.beginPath()
            g.ellipse(173, 230, 8, 5, 0.25, 0, 7)
            g.fill()
            g.fillStyle = '#000'
          }
        })
        g.restore()
        const a = (sw - 0.08) * (1 - aim) + 1.5 * aim,
          b = (sw + 0.22) * (1 - aim) + 1.57 * aim,
          [hx, hy] = limb(98, 318, a, b, 118, 108, 52, 38)
        g.beginPath()
        g.arc(hx, hy, 20, 0, 7)
        g.fill()
        g.save()
        g.translate(hx, hy)
        g.rotate((1 - aim) * (1.25 - b))
        g.translate(-118, -492)
        g.scale(1, 1)
        put('gun')
        g.restore()
      })
      g.restore()
    })
  }
  function guardArt(o) {
    stand(o, 0.235, 202, 787, () => {
      g.save()
      legs(o, 204, 548, 18, 103, 66, 787)
      const go = Math.min(1, Math.abs(o.v) / 70),
        k = (o.kick = Math.max(0, (o.kick || 0) - 0.016)) * 120
      spin(204, 545, go * 0.05, () => {
        limb(196, 292, 0.5, 1.2, 60, 62, 44, 34)
        put('gtorso')
        g.save()
        g.translate(0, Math.sin(t * 2 + o.a) * 2)
        spin(246, 262, 0, () => {
          spin(240, 186, o.ear * 0.9 + Math.sin(t * 1.5 + o.a) * 0.02, () => put('gears'))
          put('ghead')
        })
        g.restore()
        g.save()
        g.translate(-k, 0)
        spin(262, 352, -0.62 * o.aim + Math.sin(o.ph * 2) * 0.03 * go, () => put('rifle'))
        g.restore()
      })
      g.restore()
    })
  }
  function beast(x, y, dir, s, q, amp, tilt, lie) {
    g.save()
    g.translate(x, y)
    g.scale(dir * s, s)
    g.rotate(tilt)
    g.translate(-440, -760)
    if (!lie)
      [
        ['bl1', 518, 620, 0],
        ['bl3', 300, 640, 2.6],
        ['bl2', 478, 610, 0.7],
        ['bl4', 228, 620, 3.3],
      ].forEach(([k, x, y, o]) => spin(x, y, Math.sin(q + o) * amp, () => put(k)))
    put('boar')
    g.restore()
  }
  function boarArt() {
    const q = B.go * 17
    beast(B.x, -Math.abs(Math.sin(q * 0.5)) * 20, B.dir, 0.33, q, 0.62, Math.sin(q * 0.5) * 0.07)
  }

  // ---------- scenery ----------
  const rnd = n => {
    const x = Math.sin(n * 127.1) * 43758.5
    return x - Math.floor(x)
  }
  function cypress(x, h, w) {
    g.beginPath()
    g.moveTo(x, -h)
    for (let i = 1; i <= 14; i++) {
      const u = i / 14,
        r = (w / 2) * Math.sin(Math.min(1, u * 1.15) * 1.75) * (0.93 + 0.14 * (i % 2))
      g.lineTo(x + r, -h + h * u)
    }
    for (let i = 14; i > 0; i--) {
      const u = i / 14,
        r = (w / 2) * Math.sin(Math.min(1, u * 1.15) * 1.75) * (0.93 + 0.14 * ((i + 1) % 2))
      g.lineTo(x - r, -h + h * u)
    }
    g.fill()
  }
  function zone([a, b, k], n) {
    g.fillStyle = '#000'
    const w = b - a,
      L = LV.lamps && lit(n)
    if (k === 'cyp') {
      for (let i = 0; i < 4; i++)
        cypress(a + w * (0.14 + 0.24 * i), 235 + rnd(n * 9 + i) * 95, w * 0.42)
      g.fillRect(a + 6, -190, w - 12, 190)
    } else if (k === 'hedge') {
      g.beginPath()
      g.moveTo(a, 0)
      g.lineTo(a, -188)
      const c = 4
      for (let i = 0; i < c; i++) g.arc(a + (w * (i + 0.5)) / c, -190, w / c / 2 + 1, Math.PI, 0)
      g.lineTo(b, 0)
      g.fill()
      g.beginPath()
      g.arc((a + b) / 2, -240, 30, 0, 7)
      g.fill()
    } else {
      const p = 46
      g.fillStyle = '#fff'
      g.strokeStyle = '#000'
      g.lineWidth = 3
      g.fillRect(a - p, -330, w + p * 2, 330)
      g.strokeRect(a - p, -330, w + p * 2, 330)
      g.fillStyle = '#000'
      g.beginPath()
      g.moveTo(a - p - 22, -326)
      g.lineTo((a + b) / 2, -385)
      g.lineTo(b + p + 22, -326)
      g.fill()
      g.beginPath()
      g.moveTo(a, 0)
      g.lineTo(a, -150)
      g.arc((a + b) / 2, -150 - 0, w / 2, Math.PI, 0)
      g.lineTo(b, 0)
      if (L) {
        g.fillStyle = '#fff'
        g.fill()
        g.stroke()
        const x = (a + b) / 2,
          y = -128
        g.lineWidth = 2
        g.beginPath()
        g.moveTo(x, -150 - w / 2)
        g.lineTo(x, y - 16)
        for (let i = 0; i < 12; i++) {
          const q = (i / 12) * 6.283
          g.moveTo(x + Math.cos(q) * 24, y + Math.sin(q) * 24)
          g.lineTo(
            x + Math.cos(q) * (34 + 4 * Math.sin(t * 3 + i)),
            y + Math.sin(q) * (34 + 4 * Math.sin(t * 3 + i))
          )
        }
        g.stroke()
        g.fillStyle = '#000'
        g.fillRect(x - 13, y - 18, 26, 6)
        g.fillRect(x - 10, y + 12, 20, 5)
        g.lineWidth = 3
        g.strokeRect(x - 10, y - 12, 20, 24)
        g.fillStyle = '#000'
      } else g.fill()
      for (const x of [a - 24, b + 24]) {
        g.fillRect(x - 9, -285, 18, 38)
        g.beginPath()
        g.moveTo(x - 13, -140)
        g.lineTo(x + 13, -140)
        g.lineTo(x + 7, -112)
        g.lineTo(x - 7, -112)
        g.fill()
      }
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(a - p, -232)
      g.lineTo(a - 6, -232)
      g.moveTo(b + 6, -232)
      g.lineTo(b + p, -232)
      g.stroke()
    }
  }
  function far(vw, vh) {
    // parallax hills and the villa, after the War Bunny logo
    g.fillStyle = '#ededed'
    g.beginPath()
    g.arc(vw * 0.74, -Math.min(vh * 0.72, 440), 46, 0, 7)
    g.fill()
    for (const [p, c, h, l] of [
      [0.12, '#e6e6e6', 150, 620],
      [0.3, '#cfcfcf', 74, 430],
    ]) {
      const o = cam * p
      g.fillStyle = c
      const y = x =>
        -h - Math.sin(((x + o) / l) * 3.1) * h * 0.32 - Math.sin(((x + o) / l) * 7.3 + 2) * h * 0.1
      g.beginPath()
      g.moveTo(0, 2)
      for (let x = 0; x <= vw + 20; x += 20) g.lineTo(x, y(x))
      g.lineTo(vw + 20, 2)
      g.fill()
      const st = p < 0.2 ? 173 : 260
      for (let i = Math.floor(o / st) - 1; i * st - o < vw + 60; i++) {
        const x = i * st - o + rnd(i + p * 99) * 80
        g.save()
        g.translate(x, y(x) + 8)
        cypress(0, (p < 0.2 ? 52 : 92) * (0.7 + rnd(i) * 0.6), p < 0.2 ? 11 : 20)
        g.restore()
      }
      if (p < 0.2) {
        const x = 430 - o
        g.save()
        g.translate(x, y(x) + 10)
        g.fillStyle = '#fff'
        g.fillRect(-70, -70, 140, 70)
        g.fillStyle = '#bdbdbd'
        g.beginPath()
        g.moveTo(-82, -68)
        g.lineTo(-46, -96)
        g.lineTo(52, -96)
        g.lineTo(82, -68)
        g.fill()
        for (let i = 0; i < 5; i++) {
          g.fillRect(-58 + i * 26, -56, 9, 14)
          g.fillRect(-58 + i * 26, -26, 9, 16)
        }
        g.restore()
      }
    }
  }
  function lady() {
    // the parasol lady in lamplight; what she casts on the wall is not hers
    const x = LV.lady
    g.fillStyle = '#fff'
    g.strokeStyle = '#000'
    g.lineWidth = 3
    g.fillRect(x - 130, -300, 300, 300)
    g.strokeRect(x - 130, -300, 300, 300)
    g.fillStyle = '#000'
    for (let i = 0; i < 8; i++) g.fillRect(x - 130 + i * 39.5, -318, 26, 18)
    g.save()
    g.globalAlpha = 0.3
    g.translate(x + 75 + Math.sin(t * 0.9) * 2, -2)
    g.transform(1, 0, -0.1, 1, 0, 0)
    g.drawImage(IMG.fox, -105, -250, 205, 250)
    g.restore()
    g.save()
    g.translate(x - 20, 0)
    g.rotate(Math.sin(t * 0.9) * 0.012)
    g.scale(0.36, 0.36)
    g.drawImage(IMG.lady, -170, -562)
    g.restore()
  }
  function rail(x) {
    g.fillStyle = '#000'
    for (const p of [-30, -3, 24]) g.fillRect(x + p, -54, 7, 54)
    g.fillRect(x - 38, -46, 76, 7)
    g.fillRect(x - 38, -24, 76, 7)
  }
  function brick(x, w) {
    const a = x - w / 2
    g.fillStyle = '#fff'
    g.strokeStyle = '#000'
    g.lineWidth = 3
    g.fillRect(a, -360, w, 360)
    g.strokeRect(a, -360, w, 360)
    g.fillStyle = '#000'
    for (const q of [-6, 19, 44]) g.fillRect(a + q, -378, 18, 18)
    g.lineWidth = 2
    g.beginPath()
    for (let y = -336, i = 0; y < 0; y += 24, i++) {
      g.moveTo(a, y)
      g.lineTo(a + w, y)
      const q = a + w * (i % 2 ? 0.35 : 0.68)
      g.moveTo(q, y)
      g.lineTo(q, y + 24)
    }
    g.stroke()
    g.lineWidth = 5
    g.beginPath()
    g.moveTo(a + 8, -170)
    g.lineTo(a + 28, -136)
    g.lineTo(a + 18, -104)
    g.lineTo(a + 42, -70)
    g.lineTo(a + 26, -30)
    g.stroke()
  }
  function plinth(x) {
    g.fillStyle = '#fff'
    g.strokeStyle = '#000'
    g.lineWidth = 3
    g.fillRect(x - 48, -46, 110, 46)
    g.strokeRect(x - 48, -46, 110, 46)
    g.drawImage(IMG.wheat, x - 62, -208 + Math.sin(t * 2) * 3, 124, 168)
  }
  function house(x) {
    // Diane's window
    g.fillStyle = '#fff'
    g.strokeStyle = '#000'
    g.lineWidth = 3
    g.fillRect(x - 95, -330, 190, 330)
    g.strokeRect(x - 95, -330, 190, 330)
    g.fillStyle = '#000'
    g.beginPath()
    g.moveTo(x - 118, -326)
    g.lineTo(x, -395)
    g.lineTo(x + 118, -326)
    g.fill()
    g.save()
    g.beginPath()
    g.rect(x - 52, -282, 104, 120)
    g.fillStyle = '#fff'
    g.fill()
    g.clip()
    g.drawImage(IMG.diane, x - 34, -276 + Math.sin(t * 1.1) * 2, 56, 164)
    g.restore()
    g.lineWidth = 5
    g.strokeRect(x - 52, -282, 104, 120)
    g.fillRect(x - 62, -164, 124, 8)
    g.fillRect(x + 28, -190, 14, 26)
    g.beginPath()
    g.arc(x + 35, -198, 7 + Math.sin(t * 4), 0, 7)
    g.lineWidth = 2
    g.fillStyle = '#fff'
    g.fill()
    g.stroke()
    g.fillStyle = '#000'
    for (const q of [-62, 28]) {
      g.fillRect(x + q, -110, 34, 110)
    }
  }
  function cage(x, open) {
    const w = 150
    if (!open || 1)
      beast(
        x + 6,
        Math.sin(t * 2) * 0.8 -
          (open && pet && pet.hop ? Math.sin((pet.hop / 0.4) * 3.14) * 30 : 0),
        -1,
        0.24,
        0,
        0,
        0
      )
    g.fillStyle = '#000'
    g.fillRect(x - w / 2 - 34, -172, w + 68, 10)
    g.fillRect(x - w / 2 - 34, -8, w + 68, 8)
    for (let i = 0; i <= 8; i++) {
      const q = x - w / 2 - 30 + (i * (w + 54)) / 8
      if (open && i < 4) continue
      g.fillRect(q, -166, 6, 162)
    }
    if (open) {
      g.save()
      g.translate(x - w / 2 - 30, -4)
      g.transform(1, 0.12, 0, 1, 0, 0)
      for (let i = 0; i < 4; i++) g.fillRect(-14 - i * 17, -158, 6, 156)
      g.fillRect(-72, -162, 66, 8)
      g.restore()
    }
  }
  function sight(e) {
    if (e.dead) return
    const r = wall.up && (wall.x - e.x) * e.dir > 0 ? Math.min(350, Math.abs(wall.x - e.x)) : 350
    g.save()
    g.translate(e.x + e.dir * 18, -150)
    g.scale(e.dir, 1)
    g.fillStyle = '#000'
    g.globalAlpha = e.st === 'alert' ? 0.13 : 0.05
    g.beginPath()
    g.moveTo(14, 0)
    g.lineTo(Math.cos(-0.03) * r, Math.sin(-0.03) * r)
    g.lineTo(r, 150)
    g.lineTo(Math.min(r, 150 / Math.sin(0.33)) * Math.cos(0.33), 150)
    g.closePath()
    g.fill()
    g.strokeStyle = '#000'
    g.globalAlpha = e.st === 'alert' ? 0.75 : 0.32
    g.lineWidth = 1.5
    if (e.st === 'alert' && e.cool < 0.3 && !e.lost) {
      g.globalAlpha = 1
      g.lineWidth = 4
    } else g.setLineDash([3, 9])
    for (const a of [-0.03, 0.09, 0.21, 0.33]) {
      g.beginPath()
      g.moveTo(14, 0)
      const l = Math.min(r, a > 0 ? 150 / Math.sin(a) : r)
      g.lineTo(Math.cos(a) * l, Math.sin(a) * l)
      g.stroke()
    }
    g.restore()
    if (e.aware > 0.02 || e.st !== 'patrol') {
      const x = e.x,
        y = -222
      g.save()
      g.fillStyle = '#fff'
      g.strokeStyle = '#000'
      g.lineWidth = 2.5
      g.beginPath()
      g.ellipse(x, y, 20, 12, 0, 0, 7)
      g.fill()
      g.save()
      g.clip()
      g.fillStyle = '#000'
      g.fillRect(x - 20, y + 12 - 24 * Math.max(e.aware, e.st === 'search' ? 0.25 : 0), 40, 24)
      g.restore()
      g.stroke()
      g.fillStyle = '#fff'
      g.beginPath()
      g.arc(x, y, 4, 0, 7)
      g.fill()
      g.stroke()
      g.restore()
    }
  }
  function paint(s) {
    const k = Math.min(1, s.age * 9),
      f = Math.min(1, s.life / 2.5)
    g.save()
    g.globalAlpha = f
    g.translate(s.x, s.y)
    g.scale(k, k)
    g.fillStyle = s.c
    g.beginPath()
    g.arc(0, 0, s.r, 0, 7)
    g.fill()
    for (const [x, y, r] of s.d) {
      g.beginPath()
      g.arc(x, y, r, 0, 7)
      g.fill()
    }
    g.fillRect(-4, 0, 8, Math.min(-s.y, s.r + s.drip * Math.min(1, s.age)))
    g.restore()
  }

  // the black iris that opens at the start of each scene
  function veil(base) {
    if (iris <= 0 || calm) return
    const u = 1 - iris,
      r = u * u * Math.hypot(W, H) * 0.75
    g.save()
    g.setTransform(DPR, 0, 0, DPR, 0, 0)
    g.fillStyle = '#000'
    g.beginPath()
    g.rect(0, 0, W, H)
    g.arc(W / 2, base * 0.62, r, 0, 6.2832, true)
    g.fill('evenodd')
    g.restore()
  }
  let W, H, S, DPR
  function size() {
    DPR = Math.min(2.5, devicePixelRatio || 1)
    W = innerWidth
    H = innerHeight
    cv.width = W * DPR
    cv.height = H * DPR
    S = Math.min(H / (H < 480 ? 410 : 560), W / 500)
  }
  function draw() {
    if (mode === 'home') return homeDraw()
    // during a conversation the ground rises to sit just above the text box, so nobody is covered
    const box = TK && H >= 480 ? $('talk').firstElementChild.offsetHeight + 30 : 0,
      base = H - Math.max(box, H < 480 ? 66 : H < W ? 104 : Math.max(112, H * 0.2)),
      vw = W / S,
      gy = base / S,
      k = calm ? 0 : shake
    const riding = LV === RIDE,
      mid =
        TK && TK.id === 'hired'
          ? 230
          : TK && TK.id === 'found'
            ? LV.goal.x + 130
            : TK
              ? P.x + 190
              : 0
    const want = Math.max(
      0,
      TK
        ? mid - vw / 2
        : Math.min(END + 90 - vw, P.x - vw * (riding ? 0.27 : P.dir > 0 ? 0.34 : 0.62))
    )
    if (mode === 'ride') cam = want
    else cam += (want - cam) * 0.06
    if (Math.abs(want - cam) > 1400) cam = want
    g.setTransform(DPR * S, 0, 0, DPR * S, 0, 0)
    g.fillStyle = '#fff'
    g.fillRect(0, 0, vw, H / S)
    g.translate((Math.random() - 0.5) * k, gy + (Math.random() - 0.5) * k)
    far(vw, gy)
    g.save()
    g.translate(-cam, 0)
    const on = (a, b) => b > cam - 80 && a < cam + vw + 80
    if (LV.lady && on(LV.lady - 170, LV.lady + 210)) lady()
    if (LV.window && on(LV.window - 120, LV.window + 120)) house(LV.window)
    const go = LV.goal
    if (go && go.kind === 'gate' && on(go.x - 100, go.x + 200))
      zone([go.x + 10, go.x + 140, 'arch'], -1)
    ZONES.forEach((z, i) => on(z[0] - 60, z[1] + 60) && zone(z, i))
    if (go && go.kind !== 'gate' && on(go.x - 150, go.x + 420)) {
      plinth(go.x + (go.kind === 'cage' ? 95 : 25))
      if (go.kind === 'cage') cage(go.x + 270, TK && TK.free)
    }
    if (wall.up && on(wall.x - 60, wall.x + 60)) brick(wall.x, wall.w)
    for (const f of LV.fences || []) if (on(f - 40, f + 40)) rail(f)
    splats.forEach(paint)
    G.forEach(e => on(e.x - 420, e.x + 420) && sight(e))
    G.forEach(e => on(e.x - 120, e.x + 120) && guardArt(e))
    if (riding) {
      for (const q of R.things)
        if (on(q.x - 420, q.x + 100)) {
          if (q.e) {
            if (!q.off) sight(q.e)
            guardArt(q.e)
          } else if (!q.off) q.k === 'rail' ? rail(q.x) : brick(q.x, 56)
        }
      if (mode === 'ride') for (const m of R.mob) guardArt(m)
      if (TK) {
        zone([END + 10, END + 140, 'arch'], -1)
        g.save()
        g.translate(P.x + 330, 0)
        g.scale(0.26, 0.26)
        g.drawImage(IMG.hob, -250, -772)
        g.restore()
      }
      const still = mode !== 'ride',
        q = still ? 0 : R.go * 15,
        b = still || P.h > 0 ? 0 : -Math.abs(Math.sin(q * 0.5)) * 14
      beast(
        P.x,
        -P.h + b,
        1,
        0.33,
        q,
        still ? 0 : 0.62,
        still ? 0 : P.h > 0 ? -0.1 : Math.sin(q * 0.5) * 0.05 + (R.charge > 0 ? 0.1 : 0)
      )
      if (!(P.hurt > 0 && Math.sin(t * 50) > 0.4)) {
        const o = { ...P, h: P.h - b + (P.dead ? 0 : 52), x: P.x - 8, v: 0 }
        rabbit(o)
      }
    } else if (!(P.hurt > 0 && Math.sin(t * 50) > 0.4)) rabbit(P)
    if (TK && TK.id === 'hired') {
      g.save()
      g.translate(318, 0)
      g.rotate(Math.sin(t * 1.2) * 0.018)
      g.scale(0.275, 0.275)
      g.drawImage(IMG.lovers, -235, -690)
      g.restore()
    }
    if (B) boarArt()
    g.fillStyle = '#000'
    for (const d of dust) {
      g.globalAlpha = 0.5 * (1 - d.t / 0.55)
      g.beginPath()
      g.arc(d.x, d.y, d.r * (1 + d.t * 1.6), 0, 7)
      g.fill()
    }
    g.globalAlpha = 1
    for (const b of bits)
      if (on(b.x, b.x)) {
        g.save()
        g.translate(b.x, b.y)
        g.rotate(b.a)
        g.fillStyle = '#fff'
        g.strokeStyle = '#000'
        g.lineWidth = 2.5
        g.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2)
        g.strokeRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2)
        g.restore()
      }
    for (const s of shots) {
      g.lineCap = 'round'
      g.strokeStyle = '#fff'
      g.lineWidth = 7
      for (const c of ['#fff', '#000']) {
        g.strokeStyle = c
        g.beginPath()
        g.moveTo(s.x, s.y)
        g.lineTo(s.x - Math.sign(s.v) * 34, s.y)
        g.stroke()
        g.lineWidth = 3.5
      }
    }
    if (P.lit > 1.28 && !P.dead) {
      g.fillStyle = '#fff'
      g.strokeStyle = '#000'
      g.lineWidth = 2
      g.beginPath()
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283,
          r = i % 2 ? 11 : 32
        g.lineTo(P.x + P.dir * 78 + Math.cos(a) * r, -117 - P.h + Math.sin(a) * r)
      }
      g.closePath()
      g.fill()
      g.stroke()
    }
    g.textAlign = 'center'
    g.font = '800 24px "Alegreya Sans",sans-serif'
    g.lineJoin = 'round'
    for (const p of pops) {
      g.globalAlpha = Math.min(1, (1.3 - p.t) * 3)
      g.strokeStyle = '#fff'
      g.lineWidth = 7
      g.strokeText(p.s, p.x, p.y - p.t * 40)
      g.fillStyle = '#000'
      g.fillText(p.s, p.x, p.y - p.t * 40)
    }
    g.globalAlpha = 1
    // short tufts of grass along the ground line
    g.fillStyle = '#000'
    for (let i = Math.floor(cam / 70); i * 70 < cam + vw + 70; i++) {
      const x = i * 70 + rnd(i * 3.7) * 50,
        h = 5 + rnd(i * 1.3) * 7
      g.beginPath()
      g.moveTo(x - 5, 0)
      g.lineTo(x - 7, -h * 0.7)
      g.lineTo(x - 2, 0)
      g.lineTo(x, -h)
      g.lineTo(x + 2, 0)
      g.lineTo(x + 7, -h * 0.6)
      g.lineTo(x + 5, 0)
      g.fill()
    }
    g.restore()
    g.fillStyle = '#000'
    g.fillRect(-20, -3, vw + 40, H / S)
    veil(base)
    if (flash > 0 && !calm) {
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalCompositeOperation = 'difference'
      g.fillStyle = '#fff'
      g.fillRect(0, 0, cv.width, base * DPR)
      g.globalCompositeOperation = 'source-over'
    }
  }

  // ---------- the house ----------
  const ROOM = 440,
    TALL = 250,
    S0 = 230,
    S1 = 392 // room width, floor height, stairs run from S0 up to S1
  const FLOOR = [0, 40, 90]
  const SHOP = [
    // id, name, note, price, floor it stands on
    ['rug', 'Rag rug', '', 3, 0],
    ['bunt', 'Bunting', 'Hangs from the ceiling', 4, 0],
    ['bed', 'Straw bed', 'The boar naps here', 5, 0],
    ['lamp', 'Standing lamp', '', 6, 0],
    ['paint', 'Portrait of the countess', 'Look at it closely', 10, 0],
    ['vane', 'Weathervane', 'For the roof. It turns with the wind', 8, 0],
    ['clock', 'Tall clock', 'It keeps time', 12, 0],
    ['tub', 'Bathtub', 'Saved for the octopus', 16, 1],
    ['books', 'Bookcase', '', 18, 1],
    ['four', 'Four-poster bed', '', 22, 2],
    ['scope', 'Telescope', 'For watching the estate', 24, 2],
  ]
  const fresh = {}
  let home = { wheat: 0, floors: 1, own: [] },
    pet,
    rise = 1,
    camY = 0
  try {
    const h = JSON.parse(localStorage.getItem('warbunny-home'))
    if (h && h.own) home = h
    else home.wheat = Math.floor((+localStorage.getItem('warbunny-best') || 0) / 50)
  } catch {}
  function save() {
    try {
      localStorage.setItem('warbunny-home', JSON.stringify(home))
    } catch {}
  }
  function goHome(talking) {
    if (talking !== true) TK = null
    clear()
    size()
    mode = 'home'
    document.body.classList.add('home')
    splats = []
    shots = []
    bits = []
    B = null
    pops = []
    P = {
      x: 90,
      dir: 1,
      v: 0,
      ph: 0,
      hp: 3,
      ammo: 4,
      aim: 0,
      ear: 0,
      ev: 0,
      lit: 0,
      hurt: 0,
      dead: 0,
      boar: 1,
      still: 0,
      h: 0,
      vy: 0,
      f: 0,
      climb: null,
    }
    pet = { x: 300, f: 0, dir: -1, go: 0, v: 0, st: 'idle', t: 1.5, climb: null, plan: [] }
    if (!home.done && talking !== true) pet = null
    $('out').textContent = home.done ? 'Tonight\'s job' : 'Continue Chapter 1'
    pad()
    purse()
  }
  function purse() {
    $('score').innerHTML = `<img src="${IMGDIR}wheat.png" alt="Wheat">${home.wheat}`
    $('tip').textContent =
      home.floors < 2
        ? home.done
          ? `Buy a second floor to get stairs. Tap ${home.boar} to pet him.`
          : 'The house is quiet. Finish Chapter 1.'
        : ''
  }
  function upstairs() {
    if (P.climb) return
    if (P.f < home.floors - 1 && Math.abs(P.x - S0) < 75) P.climb = { d: 1, p: 0 }
    else if (P.h <= 0) P.vy = 330
  }
  function downstairs() {
    if (mode === 'home' && !P.climb && P.f > 0) {
      if (Math.abs(P.x - S1) < 75) P.climb = { d: -1, p: 0 }
      else $('tip').textContent = 'The way down is at the right end of the room.'
    }
  }
  // both the rabbit and the boar use the same stairs
  function climb(o, dt, sp) {
    const c = o.climb
    c.p += (dt * sp) / 290
    const u = c.d > 0 ? c.p : 1 - c.p
    o.x = S0 + (S1 - S0) * Math.max(0, Math.min(1, u))
    o.dir = c.d
    o.v = c.d * sp
    if (c.p >= 1) {
      o.f += c.d
      o.climb = null
    }
  }
  const lift = o => o.f * TALL + (o.climb ? (o.climb.d > 0 ? o.climb.p : -o.climb.p) * TALL : 0)
  function homeStep(dt) {
    rise = Math.min(1, rise + dt * 1.6)
    for (const k in fresh) fresh[k] = Math.min(1, fresh[k] + dt * 3)
    const w = (key.right ? 1 : 0) - (key.left ? 1 : 0)
    if (P.climb) {
      climb(P, dt, 190)
      P.ph += 190 * dt * 0.034
    } else {
      P.v += (w * 165 - P.v) * Math.min(1, dt * 12)
      if (w) P.dir = w
      P.x = Math.max(34, Math.min(ROOM - 30, P.x + P.v * dt))
      P.ph += Math.abs(P.v) * dt * 0.034
      if (P.h > 0 || P.vy > 0) {
        P.h += P.vy * dt
        P.vy -= GRAV * dt
        if (P.h <= 0) P.h = P.vy = 0
      }
    }
    ears(P, dt)
    const b = pet
    if (b) {
      b.hop = Math.max(0, (b.hop || 0) - dt)
      if (b.climb) {
        climb(b, dt, 95)
        b.go += dt * 7
      } else if (b.plan.length) {
        const q = b.plan[0]
        if (q.s) {
          b.climb = { d: q.s, p: 0 }
          b.plan.shift()
        } else {
          const d = q.x - b.x
          if (Math.abs(d) < 4) {
            b.plan.shift()
            if (q.nap) {
              b.st = 'nap'
              b.t = 9
              b.dir = 1
            } else if (!b.plan.length) {
              b.st = 'idle'
              b.t = 1.5 + rand() * 3
            }
          } else {
            b.dir = Math.sign(d)
            b.x += b.dir * Math.min(Math.abs(d), 70 * dt)
            b.go += dt * 6.5
          }
        }
      } else if ((b.t -= dt) <= 0) {
        b.st = 'walk'
        const c = rand()
        if (b.f === 0 && home.own.includes('bed') && c < 0.35) b.plan = [{ x: 92, nap: 1 }]
        else if (b.f < home.floors - 1 && c < 0.6)
          b.plan = [{ x: S0 }, { s: 1 }, { x: 120 + rand() * 180 }]
        else if (b.f > 0 && c < 0.85) b.plan = [{ x: S1 }, { s: -1 }, { x: 110 + rand() * 200 }]
        else b.plan = [{ x: 85 + rand() * 270 }]
      }
    }
    for (const p of pops) p.t += dt
    pops = pops.filter(p => p.t < 1.3)
  }
  function buy(id) {
    const n = home.floors,
      it = SHOP.find(i => i[0] === id),
      cost = id === 'floor' ? FLOOR[n] : it[3]
    if (
      home.wheat < cost ||
      (id === 'floor' ? n >= FLOOR.length : home.own.includes(id) || it[4] >= n)
    )
      return
    home.wheat -= cost
    if (id === 'floor') {
      home.floors++
      rise = 0
    } else {
      home.own.push(id)
      fresh[id] = 0
    }
    save()
    purse()
    shelf()
    snd('score')
  }
  function shelf() {
    const n = home.floors,
      row = (id, name, note, cost, state) =>
        `<div><span><b>${name}</b><small>${note}</small></span><button data-buy="${id}" ${state || home.wheat < cost ? 'disabled' : ''}>${state || cost + ' wheat'}</button></div>`
    $('purse').textContent = `You have ${home.wheat} wheat. Every 50 points on a job earns 1.`
    $('list').innerHTML =
      (n < FLOOR.length
        ? row(
            'floor',
            n === 1 ? 'Second floor' : 'Third floor',
            'Your house grows taller for good',
            FLOOR[n]
          )
        : '') +
      SHOP.map(([id, a, b, c, f]) =>
        row(
          id,
          a,
          f >= n ? `Needs the ${f === 1 ? 'second' : 'third'} floor` : b,
          c,
          home.own.includes(id) ? 'Owned' : f >= n ? 'Locked' : ''
        )
      ).join('')
  }
  const box = (x, y, w, h, f = '#fff') => {
    g.fillStyle = f
    g.fillRect(x, y, w, h)
    g.strokeRect(x, y, w, h)
  }
  const ART = {
    rug() {
      g.lineWidth = 2.5
      g.fillStyle = '#fff'
      g.beginPath()
      g.ellipse(300, -3, 92, 8, 0, 0, 7)
      g.fill()
      g.stroke()
      for (const q of [70, 46, 22]) {
        g.beginPath()
        g.ellipse(300, -3, q, q * 0.08, 0, 0, 7)
        g.stroke()
      }
    },
    bunt() {
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(4, -238)
      g.quadraticCurveTo(220, -196, 436, -238)
      g.stroke()
      for (let i = 1; i < 13; i++) {
        const u = i / 13,
          x = 4 + 432 * u,
          y = -238 + 4 * 21 * u * (1 - u)
        g.fillStyle = i % 2 ? '#000' : '#fff'
        g.beginPath()
        g.moveTo(x - 11, y)
        g.lineTo(x + 11, y)
        g.lineTo(x + Math.sin(t * 1.6 + i) * 2, y + 24)
        g.closePath()
        g.fill()
        g.stroke()
      }
    },
    vane() {},
    bed() {
      g.fillStyle = '#fff'
      g.beginPath()
      g.ellipse(92, -9, 84, 13, 0, 0, 7)
      g.fill()
      g.stroke()
      g.beginPath()
      for (let i = 0; i < 26; i++) {
        const x = 16 + i * 6
        g.moveTo(x, -8 + rnd(i) * 8)
        g.lineTo(x + rnd(i + 9) * 22 - 11, -20 - rnd(i + 4) * 9)
      }
      g.stroke()
    },
    lamp() {
      g.fillStyle = '#000'
      g.fillRect(29, -128, 4, 126)
      g.fillRect(17, -5, 28, 5)
      g.fillStyle = '#fff'
      g.beginPath()
      g.moveTo(20, -160)
      g.lineTo(42, -160)
      g.lineTo(54, -126)
      g.lineTo(8, -126)
      g.closePath()
      g.fill()
      g.stroke()
    },
    paint() {
      box(66, -205, 66, 80)
      g.lineWidth = 2
      box(73, -198, 52, 66, '#fff')
      g.save()
      g.beginPath()
      g.rect(73, -198, 52, 66)
      g.clip()
      g.globalAlpha = 0.28
      g.drawImage(IMG.fox, 74, -186, 56, 60)
      g.globalAlpha = 1
      g.drawImage(IMG.lady, 68, -190, 66, 94)
      g.restore()
    },
    clock() {
      box(166, -158, 40, 158)
      g.fillStyle = '#000'
      g.beginPath()
      g.moveTo(160, -158)
      g.lineTo(186, -178)
      g.lineTo(212, -158)
      g.fill()
      g.fillStyle = '#fff'
      g.beginPath()
      g.arc(186, -134, 14, 0, 7)
      g.fill()
      g.stroke()
      const d = new Date(),
        m = (d.getMinutes() / 60) * 6.283,
        h = (((d.getHours() % 12) + d.getMinutes() / 60) / 12) * 6.283
      for (const [a, l] of [
        [m, 11],
        [h, 7],
      ]) {
        g.beginPath()
        g.moveTo(186, -134)
        g.lineTo(186 + Math.sin(a) * l, -134 - Math.cos(a) * l)
        g.stroke()
      }
      const w = calm ? 0 : Math.sin(t * 3.14) * 0.28
      g.lineWidth = 2
      g.strokeRect(173, -108, 26, 84)
      g.beginPath()
      g.moveTo(186, -106)
      g.lineTo(186 + Math.sin(w) * 56, -106 + Math.cos(w) * 56)
      g.stroke()
      g.fillStyle = '#000'
      g.beginPath()
      g.arc(186 + Math.sin(w) * 56, -106 + Math.cos(w) * 56, 6, 0, 7)
      g.fill()
    },
    tub() {
      g.fillStyle = '#fff'
      g.beginPath()
      g.moveTo(22, -52)
      g.lineTo(140, -52)
      g.quadraticCurveTo(138, -10, 112, -9)
      g.lineTo(50, -9)
      g.quadraticCurveTo(24, -10, 22, -52)
      g.fill()
      g.stroke()
      g.fillStyle = '#000'
      g.fillRect(14, -57, 134, 7)
      g.fillRect(48, -9, 8, 9)
      g.fillRect(106, -9, 8, 9)
      g.lineWidth = 5
      g.beginPath()
      g.moveTo(30, -56)
      g.lineTo(30, -86)
      g.quadraticCurveTo(40, -98, 52, -84)
      g.stroke()
    },
    books() {
      box(158, -168, 58, 168)
      for (let r = 0; r < 4; r++) {
        g.fillStyle = '#000'
        g.fillRect(158, -130 + r * 42, 58, 4)
        for (let i = 0; i < 7; i++) {
          const h = 20 + rnd(r * 9 + i) * 13
          g.lineWidth = 1.5
          box(162 + i * 7.2, -130 + r * 42 - h, 6.5, h, rnd(r * 5 + i * 3) > 0.45 ? '#000' : '#fff')
        }
      }
    },
    four() {
      box(20, -46, 150, 34)
      g.fillStyle = '#000'
      for (const x of [16, 166]) g.fillRect(x, -172, 8, 172)
      g.fillRect(12, -176, 166, 8)
      g.fillRect(24, -46, 142, 12)
      g.beginPath()
      g.moveTo(24, -168)
      g.lineTo(166, -168)
      for (let i = 5; i >= 0; i--) g.quadraticCurveTo(24 + i * 23.7 + 12, -140, 24 + i * 23.7, -160)
      g.fill()
      g.lineWidth = 2.5
      g.fillStyle = '#fff'
      g.beginPath()
      g.ellipse(48, -52, 21, 9, 0, 0, 7)
      g.fill()
      g.stroke()
    },
    scope() {
      g.lineWidth = 4
      g.beginPath()
      g.moveTo(206, -68)
      g.lineTo(188, 0)
      g.moveTo(206, -68)
      g.lineTo(224, 0)
      g.moveTo(206, -68)
      g.lineTo(206, 0)
      g.stroke()
      g.save()
      g.translate(206, -72)
      g.rotate(-0.5)
      g.lineWidth = 3
      box(-32, -7, 44, 14)
      box(12, -10, 30, 20, '#000')
      g.restore()
    },
  }
  function homeDraw() {
    const base = H - (H < 480 ? 66 : H < W ? 104 : Math.max(112, H * 0.2))
    S = Math.max(
      0.5,
      Math.min(H / (H < 480 ? 410 : 560), W / 500, (base - 122) / (home.floors * TALL + 108))
    )
    const vw = W / S,
      gy = base / S,
      ox = (vw - ROOM) / 2,
      n = home.floors,
      ease = 1 - (1 - rise) ** 3
    const want = Math.max(0, Math.min(n * TALL + 130 - gy, lift(P) - gy * 0.35))
    camY += (want - camY) * 0.09
    g.setTransform(DPR * S, 0, 0, DPR * S, 0, 0)
    g.fillStyle = '#fff'
    g.fillRect(0, 0, vw, H / S)
    g.translate(0, gy + camY)
    cam = 0
    far(vw, gy + camY)
    g.translate(ox, 0)
    g.lineJoin = 'round'
    g.fillStyle = '#000'
    cypress(-62, 250, 56)
    cypress(-104, 190, 48)
    cypress(ROOM + 64, 280, 60)
    cypress(ROOM + 110, 200, 48)
    for (let f = 0; f < n; f++) {
      const top = f === n - 1 && f > 0,
        dy = top ? -(1 - ease) * 340 : 0
      g.save()
      g.translate(0, -f * TALL + dy)
      g.fillStyle = '#fff'
      g.fillRect(-8, -TALL, ROOM + 16, TALL)
      g.fillStyle = '#000'
      g.fillRect(-14, -TALL, 14, TALL)
      g.fillRect(ROOM, -TALL, 14, TALL)
      g.strokeStyle = '#dcdcdc'
      g.lineWidth = 2
      g.beginPath()
      for (let x = 22; x < ROOM; x += 22) {
        g.moveTo(x, -58)
        g.lineTo(x, -4)
      }
      g.moveTo(0, -58)
      g.lineTo(ROOM, -58)
      g.stroke()
      g.strokeStyle = '#000'
      g.lineWidth = 3
      box(f % 2 ? 74 : 250, -196, 60, 74, '#cfcfcf')
      g.beginPath()
      const wx = f % 2 ? 74 : 250
      g.moveTo(wx + 30, -196)
      g.lineTo(wx + 30, -122)
      g.moveTo(wx, -160)
      g.lineTo(wx + 60, -160)
      g.stroke()
      if (f < n - 1) {
        g.fillStyle = '#fff'
        for (let i = 0; i < 12; i++) {
          const x = S0 + ((S1 - S0) * i) / 12,
            h = (TALL * (i + 1)) / 12
          g.lineWidth = 2
          g.fillStyle = i % 2 ? '#fff' : '#fff'
          g.fillRect(x, -h, 14.5, 16)
          g.fillStyle = '#000'
          g.fillRect(x - 2, -h, 17, 5)
          g.fillRect(x + 11, -h, 4, 21)
        }
        g.lineWidth = 5
        g.beginPath()
        g.moveTo(S0, -6)
        g.lineTo(S1, -TALL + 8)
        g.stroke()
      }
      for (const [id, , , , fl] of SHOP)
        if (fl === f && home.own.includes(id)) {
          const k = fresh[id] ?? 1,
            e = k < 1 ? 1 + 0.25 * Math.sin(k * 3.14) - (1 - k) : 1
          g.save()
          g.translate(110, 0)
          g.scale(e, e)
          g.translate(-110, 0)
          g.strokeStyle = '#000'
          g.lineWidth = 3
          g.lineCap = 'round'
          ART[id]()
          g.restore()
        }
      g.fillStyle = '#000'
      g.fillRect(-14, -3, ROOM + 28, 9)
      if (f === 0) {
        g.strokeStyle = '#000'
        g.lineWidth = 3
      }
      g.restore()
    }
    // gaps where the stairs pass through each floor, then the roof
    for (let f = 1; f < n; f++)
      if (!(f === n - 1 && rise < 1)) {
        g.fillStyle = '#fff'
        g.fillRect(S0 + 72, -f * TALL - 3, S1 - S0 - 78, 9)
      }
    g.save()
    g.translate(0, -n * TALL - (n > 1 ? (1 - ease) * 340 : 0))
    g.fillStyle = '#000'
    g.fillRect(330, -92, 34, 70)
    g.beginPath()
    g.moveTo(-44, 4)
    g.lineTo(ROOM / 2, -104)
    g.lineTo(ROOM + 44, 4)
    g.fill()
    if (home.own.includes('vane')) {
      g.save()
      g.translate(ROOM / 2, -100)
      g.fillRect(-2, -58, 4, 58)
      g.scale(Math.cos(calm ? 0 : t * 0.35), 1)
      g.fillRect(-34, -44, 68, 4)
      g.beginPath()
      g.moveTo(34, -52)
      g.lineTo(50, -42)
      g.lineTo(34, -32)
      g.fill()
      g.beginPath()
      g.ellipse(-2, -64, 17, 10, 0, 0, 7)
      g.fill()
      g.beginPath()
      g.arc(14, -74, 8, 0, 7)
      g.fill()
      g.beginPath()
      g.ellipse(9, -92, 3.5, 13, -0.2, 0, 7)
      g.ellipse(17, -92, 3.5, 13, 0.15, 0, 7)
      g.fill()
      g.restore()
    }
    if (!calm)
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.22 + i / 4) % 1
        g.globalAlpha = (1 - u) * 0.35
        g.beginPath()
        g.arc(347 + Math.sin(u * 5 + i) * 12, -98 - u * 90, 6 + u * 16, 0, 7)
        g.fill()
      }
    g.restore()
    if (pet) {
      const by = -lift(pet) - (pet.hop ? Math.sin((pet.hop / 0.4) * 3.14) * 24 : 0),
        mv = pet.plan.length || pet.climb,
        nap = pet.st === 'nap' && !mv
      beast(
        pet.x,
        by +
          (nap
            ? 17 + Math.sin(t * 1.8) * 1.5
            : mv
              ? -Math.abs(Math.sin(pet.go * 0.5)) * 4
              : Math.sin(t * 2) * 0.8),
        pet.dir,
        0.21,
        pet.go,
        mv ? 0.38 : 0,
        pet.climb ? -0.35 : mv ? Math.sin(pet.go * 0.5) * 0.025 : 0,
        nap
      )
      if (nap) {
        g.fillStyle = '#000'
        g.font = '800 18px "Alegreya Sans",sans-serif'
        for (let i = 0; i < 3; i++) {
          const u = (t * 0.3 + i / 3) % 1
          g.globalAlpha = 1 - u
          g.fillText('z', pet.x + 70 + u * 22, by - 70 - u * 42)
        }
        g.globalAlpha = 1
      }
    }
    g.save()
    g.translate(0, -lift(P))
    rabbit(P)
    g.restore()
    for (const p of pops) {
      g.globalAlpha = Math.min(1, (1.3 - p.t) * 2)
      g.fillStyle = '#b03fb0'
      const x = p.x + Math.sin(p.t * 6 + p.y) * 6,
        y = p.y - p.t * 60
      g.beginPath()
      g.moveTo(x, y + 9)
      g.bezierCurveTo(x - 18, y - 4, x - 8, y - 16, x, y - 6)
      g.bezierCurveTo(x + 8, y - 16, x + 18, y - 4, x, y + 9)
      g.fill()
    }
    g.globalAlpha = 1
    g.fillStyle = '#000'
    g.fillRect(-ox - 20, -3, vw + 40, H / S + camY + 20)
    veil(base)
  }
  cv.addEventListener('pointerdown', e => {
    if (mode !== 'home' || !pet) return
    const vw = W / S,
      base = H - (H < 480 ? 66 : H < W ? 104 : Math.max(112, H * 0.2)),
      x = e.clientX / S - (vw - ROOM) / 2,
      y = e.clientY / S - base / S - camY + lift(pet)
    if (Math.abs(x - pet.x) < 95 && y < 12 && y > -125) {
      pet.hop = 0.4
      if (pet.st === 'nap') {
        pet.st = 'idle'
        pet.t = 1
      }
      for (let i = 0; i < 3; i++)
        pops.push({ x: pet.x - 24 + i * 24, y: -lift(pet) - 105 - i * 9, t: 0 })
    }
  })

  // ---------- input ----------
  const hold = (id, k) => {
    const b = $(id),
      s = v => e => {
        e.preventDefault()
        key[k] = v
        b.classList.toggle('on', !!v)
        if (v)
          try {
            b.setPointerCapture(e.pointerId)
          } catch {}
      }
    b.addEventListener('pointerdown', s(1))
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
      b.addEventListener(n, s(0))
  }
  hold('left', 'left')
  hold('right', 'right')
  $('shoot').addEventListener('pointerdown', e => {
    e.preventDefault()
    shoot()
  })
  $('jump').addEventListener('pointerdown', e => {
    e.preventDefault()
    jump()
  })
  $('boar').addEventListener('pointerdown', e => {
    e.preventDefault()
    boar()
  })
  const KEY = {
    ArrowLeft: 'left',
    a: 'left',
    A: 'left',
    ArrowRight: 'right',
    d: 'right',
    D: 'right',
  }
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') {
      if (e.key === 'Enter') named()
      return
    }
    if (TK) {
      if (
        [' ', 'Enter', 'ArrowRight'].includes(e.key) &&
        !e.repeat &&
        e.target.tagName !== 'BUTTON'
      ) {
        e.preventDefault()
        nextLine()
      } else if (e.key === 'ArrowLeft' && !e.repeat) prevLine()
      return
    }
    if (KEY[e.key]) {
      key[KEY[e.key]] = 1
      e.preventDefault()
    } else if ((mode === 'play' || mode === 'ride' || mode === 'home') && !e.repeat) {
      if (mode === 'home' && (e.key === 'ArrowDown' || e.key === 's')) downstairs()
      if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) {
        e.preventDefault()
        jump()
      }
      if (e.key === 'f' || e.key === 'F') shoot()
      if (e.key === 'b' || e.key === 'B') boar()
    }
  })
  addEventListener('keyup', e => {
    if (KEY[e.key]) key[KEY[e.key]] = 0
  })
  addEventListener('blur', () => (key.left = key.right = 0))
  addEventListener('contextmenu', e => e.preventDefault())
  const wake = () => A.wake()
  $('go').onclick = () => {
    wake()
    if (!ready) return
    home.done ? job() : go(home.ch || 0)
  }
  $('redo').onclick = () => {
    wake()
    go(0)
  }
  $('again').onclick = () => (flow < 0 ? job() : go(flow + 1))
  $('house1').onclick = () => {
    wake()
    goHome()
  }
  $('house2').onclick = () => (flow < 0 ? goHome() : go(flow))
  $('out').onclick = () => (home.done ? job() : go(home.ch || 0))
  $('named').onclick = named
  $('talk').onclick = e => {
    wake()
    const id = e.target.id
    if (id === 'skip') endTalk()
    else if (id === 'back') prevLine()
    else if (id === 'bigger') biggerText()
    else nextLine()
  }
  $('down').addEventListener('pointerdown', e => {
    e.preventDefault()
    downstairs()
  })
  $('shop').onclick = () => {
    key.left = key.right = 0
    shelf()
    $('store').hidden = false
    $('shut').focus()
  }
  $('shut').onclick = () => {
    $('store').hidden = true
    $('shut').blur()
  }
  $('list').onclick = e => {
    const b = e.target.closest('[data-buy]')
    if (b) buy(b.dataset.buy)
  }
  $('snd').onclick = () => {
    mute = !mute
    A.setMute(mute)
    $('snd').textContent = mute ? 'Sound off' : 'Sound on'
    $('snd').blur()
  }

  let ready = 0
  load(LEVELS.field)
  Promise.all(
    Object.keys(AT).map(
      k =>
        new Promise((ok, no) => {
          const i = (IMG[k] = new Image())
          i.onload = ok
          i.onerror = no
          i.src = IMGDIR + k + '.png'
        })
    )
  )
    .then(() => {
      addEventListener('resize', size)
      size()
      reset(true)
      ready = 1
      menu()
      let last = performance.now(),
        acc = 0
      const TICK = 1 / 60
      const loop = n => {
        acc += Math.min(0.1, (n - last) / 1000)
        last = n
        if (!window.__stop) {
          // the rules always advance in the same 1/60 s steps, whatever the screen's refresh rate
          for (let i = 0; acc >= TICK && i < 5; i++) {
            acc -= TICK
            iris = Math.max(0, iris - TICK * 1.9)
            if (freeze > 0) freeze -= TICK
            else step(TICK)
          }
          tune()
          draw()
        } else acc = 0
        requestAnimationFrame(loop)
      }
      requestAnimationFrame(loop)
      if (location.hash === '#test')
        window.__wb = {
          step,
          draw,
          home,
          goHome,
          go,
          job,
          named,
          nextLine,
          prevLine,
          endTalk,
          buy,
          shoot,
          boar,
          jump,
          total,
          key,
          get s() {
            return { P, G, B, wall, mode, stats, splats, shots, tally, R, TK, flow, LV }
          },
        }
    })
    .catch(e => {
      console.error(e)
      $('go').textContent = 'The art did not load. Reload the page.'
    })
})()
