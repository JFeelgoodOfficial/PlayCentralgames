/* global LEVELS, RIDES, TALKS, FLOW, CHAPTERS */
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
    crow: [5, 4, 2],
    crowwing: [5, 252, 2],
    crowhead: [700, 5, 2],
    wolf: [6, 5, 2],
    wl1: [940, 740, 2],
    wl2: [788, 700, 2],
    wl3: [440, 750, 2],
    wl4: [225, 890, 2],
    deer: [82, 6, 2],
    dl1: [581, 845, 2],
    dl2: [461, 1119, 2],
    dl3: [225, 1087, 2],
    dl4: [63, 1018, 2],
    bear: [70, 5, 2],
    brl1: [934, 450, 2],
    brl2: [665, 600, 2],
    brl3: [360, 610, 2],
    brl4: [33, 480, 2],
    octopus: [6, 4, 3],
    dtop: [18.5, 11.5, 1],
    ram: [117, 4, 2],
    rl1: [655, 895, 2],
    rl2: [808, 853, 2],
    rl3: [298, 870, 2],
    rl4: [109, 860, 2],
    beetle: [6, 6, 3],
    falcon: [5, 5, 3],
    dottop: [4, 16, 1],
    pangolin: [5, 4, 3],
    owl: [5, 5, 3],
    lynx: [5, 5, 3],
    foxc: [6, 6, 3],
  }
  // the canvas being drawn on: the game's, or for a moment the wardrobe's mirror
  let g = document.getElementById('c').getContext('2d')
  const IMGDIR = 'images/warbunny/'
  const IMG = {}
  const $ = i => document.getElementById(i)
  const cv = $('c'),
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
    R = null,
    RD = RIDES.out, // the ride being played
    pal = 'boar', // the animal brought on this mission
    rerun = false // replaying a finished chapter: progress is not moved back
  function load(l) {
    LV = l
    // lamps put out and guests who have told: empty until the level is reset, but the level is
    // already drawn behind the card that asks who goes
    l.out = l.out || []
    l.told = l.told || []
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
    tower: 500,
    kennel: 500,
    pen: 500,
    ram: 500,
    jar: 500,
    perch: 500,
    wagon: 500,
    throne: 500,
    tank: 500,
    ledger: 500,
    door: 500,
    boat: 500,
  }
  const DONE = {
    boat: 'You reached the boat',
    pen: 'You reached the deer',
    ram: 'You reached the ram',
    jar: 'You reached the beetle',
    perch: 'You reached the falcon',
    wagon: 'You caught the wagon',
    throne: 'You reached the countess',
    tank: 'You reached the tank',
    ledger: 'You have the ledger',
    door: 'You are out',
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
    walls = [],
    picks = [], // things the crow can fetch: a key on a hook {x, y} or on a guard {e}
    C = null, // the crow, while it is flying
    D = null, // the deer, while it is leaping
    Hp = null, // the octopus or the bear, while it opens a door
    carts = [], // covered carts: hiding places that roll
    glare = [], // where a rocket went off: nothing hides near it until it burns out
    aid = null, // the falcon, owl, lynx or pangolin, while its help lasts
    rec = null, // tonight's job as it is played: every input and the step it came on
    replaying = false,
    who = 'joey', // who is on the mission: joey, diane or dot
    hint = { s: '', t: 0 },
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
      G = (LV.guards || []).map(q => guard(...q))
      LV.out = []
      LV.told = []
      // bringing the crow to a level built for it swaps brick walls for locked gates
      // an animal that opens nothing finds the night's wall already down
      // On tonight's job the one wall is whatever the animal he brought gets him past: a vault for
      // the octopus, a gate for the bear, a boulder for the ram, a chained bridge for the beetle,
      // and a building for the deer to leap. Nothing else about the night changes.
      const alt = pal === 'crow' && LV.crow,
        // the pangolin used to find no wall. On the newer nights spring guns stand there for it
        guns = flow < 0 && LV.v2 && pal === 'pangolin',
        none = flow < 0 && AID[pal] && !guns,
        night = flow < 0 && LV.wall,
        // every wall of the night is the kind this animal gets him past
        all = night ? LV.walls || [LV.wall] : [],
        swap = night && HELP[pal] && (!AID[pal] || guns) ? HELP[pal].kind : '',
        leap = night && pal === 'deer',
        door = (k, list) => (swap === k ? all : list || []),
        brick = alt || none || swap || leap ? [] : LV.walls || (LV.wall ? [LV.wall] : [])
      if (flow < 0) LV.roofs = leap ? all.map(q => [q - 80, q + 90, 240]) : null
      walls = [
        ...brick.map((x, i) => ({
          x,
          w: 56,
          up: true,
          brick: true,
          tower: LV.goal.kind === 'tower' && i === brick.length - 1,
        })),
        ...((alt ? alt.bars : LV.bars) || []).map(x => ({
          x,
          w: 30,
          up: true,
          bars: true,
          see: true,
        })),
        ...door('vault', LV.vaults).map(x => ({ x, w: 70, up: true, kind: 'vault' })),
        ...door('heavy', LV.heavy).map(x => ({ x, w: 40, up: true, kind: 'heavy', see: true })),
        ...door('rock', LV.rocks).map(x => ({ x, w: 110, up: true, kind: 'rock' })),
        ...door('chain', LV.chains).map(x => ({ x, w: 30, up: true, kind: 'chain' })),
        ...door('fire', LV.guns).map(x => ({ x, w: 40, up: true, kind: 'fire', see: true })),
      ].sort((a, b) => a.x - b.x)
      carts = (LV.carts || []).map(([x, max]) => ({ x, max, w: 150 }))
      picks = ((alt ? alt.keys : LV.keys) || []).map(([x, y]) => ({ x, y }))
      if (LV.keyGuard !== undefined) {
        G[LV.keyGuard].key = 1
        picks.push({ e: G[LV.keyGuard] })
      }
    } else {
      for (const e of G) if (!e.dead) Object.assign(e, guard(e.a, e.b, e.b))
      // a key the crow was still carrying goes back where it was
      for (const k of picks)
        if (k.got && !k.home) {
          k.got = 0
          if (k.e) k.e.key = 1
        }
    }
    const keys = full || !P ? 0 : P.keys || 0
    RM = null
    if (full) {
      loot = 0
      shut = {}
    }
    eye = LV.lady ? { cd: 0, in: 0, told: !full && eye ? eye.told : 0 } : null
    C = D = Hp = aid = null
    glare = []
    P = {
      keys,
      x: CHECK[check],
      dir: 1,
      v: 0,
      ph: 0,
      hp: 3,
      ammo: who === 'dot' ? 1 : up('round') ? 5 : 4,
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
      on: 0,
      far: CHECK[check],
    }
    B = null
    shots = []
    splats = []
    bits = []
    hud()
  }
  const lit = i => !!LV.lamps && LV.lamps.includes(i) && !LV.out.includes(i)
  const zoneAt = x =>
    ZONES.find((z, i) => x > z[0] + 14 && x < z[1] - 14 && !lit(i) && !LV.told.includes(i)) ||
    carts.find(c => x > c.x + 14 && x < c.x + c.w - 14)
  // a building stands between two points, or one of them is inside it
  const roofed = (a, b) =>
    (LV.roofs || []).some(r => Math.min(a, b) < r[1] + 20 && Math.max(a, b) > r[0] - 20)
  // the height of whatever is under him: a roof he is above, or the ground
  const floorAt = (x, h) =>
    (LV.roofs || []).reduce(
      (m, r) => (x > r[0] - 20 && x < r[1] + 20 && h >= r[2] - 1 ? r[2] : m),
      0
    )
  // The countess stands in her own lamplight. She watches the road, then turns to admire her shadow.
  // Her light is crossed while her back is turned. It never reaches the wall beyond her.
  let eye = null
  const EYE = { off: 3, on: 2.2 }
  const eyeAt = () => {
    const u = stats.time % (EYE.off + EYE.on)
    return {
      a: LV.lady - 130,
      b: LV.lady + 140,
      on: u >= EYE.off,
      left: u < EYE.off ? EYE.off - u : EYE.off + EYE.on - u,
    }
  }
  function ladyStep(dt) {
    const e = eyeAt()
    eye.cd = Math.max(0, eye.cd - dt)
    if (!eye.told && P.x > e.a - 420) {
      eye.told = 1
      hint = { s: 'The countess. Cross her light while her back is turned.', t: 4.5 }
    }
    const lit =
      !P.dead && P.x > e.a && P.x < e.b && P.h < 180 && !(aid && aid.k === 'lynx' && P.h > 40)
    // she needs a moment to be sure, as a guard does
    eye.in = e.on && lit && !eye.cd ? eye.in + dt : 0
    if (eye.in > 0.25) {
      eye.in = 0
      eye.cd = 4
      stats.seen++
      pops.push({ x: LV.lady, y: -330, s: 'The countess saw you', t: 0 })
      note('She calls the guards. Next time, wait for her to turn away.')
      snd('seen')
      rouse(P.x, 900)
    }
  }
  // ---------- rooms behind open doors ----------
  // LV.rooms says what is behind a doorway: nobody, a guest, a purse, or a sleeping guard with a purse.
  // A purse pays coins and no points, so looking inside never changes a score.
  // Nothing outside moves while he is in a room.
  let RM = null,
    loot = 0,
    shut = {}
  const STIR = { calm: 2.2, all: 3.4 }
  const roomAt = () =>
    !LV.rooms || P.h >= 1 || P.dead
      ? -1
      : ZONES.findIndex(
          (z, i) => LV.rooms[i] && !shut[i] && P.x > z[0] + 14 && P.x < z[1] - 14 && !lit(i)
        )
  function roomIn(i) {
    const [kind, pay = 0] = LV.rooms[i]
    RM = { i, kind, pay, back: P.x, t: 0, heard: 0, met: 0 }
    mode = 'room'
    P.x = 96
    P.v = 0
    P.dir = 1
    snd('hide')
    hint = {
      s:
        kind === 'guard'
          ? 'A guard, asleep. Stand still when his eye opens.'
          : kind === 'purse'
            ? 'A purse on the table. Take it.'
            : 'Walk left to leave.',
      t: 5,
    }
  }
  function roomOut(woke) {
    P.x = RM.back
    P.v = 0
    P.still = 0
    mode = 'play'
    RM = null
    snd('hide')
    if (woke) {
      stats.seen++
      pops.push({ x: P.x, y: -300, s: 'He woke up', t: 0 })
      note('The guard is awake. Stand still when his eye opens.')
      snd('seen')
      rouse(P.x, 900)
    } else hint.t = 0
  }
  function roomStep(dt) {
    tape()
    RM.t += dt
    const w = (key.right ? 1 : 0) - (key.left ? 1 : 0)
    P.v += (w * 185 - P.v) * Math.min(1, dt * 12)
    if (w) P.dir = w
    P.x = Math.min(520, P.x + P.v * dt)
    const foot = Math.floor(P.ph / Math.PI)
    P.ph += Math.abs(P.v) * dt * 0.034
    if (Math.floor(P.ph / Math.PI) !== foot) snd('step')
    ears(P, dt)
    for (const p of pops) p.t += dt
    pops = pops.filter(p => p.t < 1.3)
    hint.t -= dt
    const tip = hint.t > 0 ? hint.s : 'Walk left to leave.'
    if ($('tip').textContent !== tip) $('tip').textContent = tip
    if (P.x < 34) return roomOut()
    if (RM.kind === 'guest' && !RM.met && P.x > 230) {
      RM.met = 1
      pops.push({ x: 400, y: -250, s: 'Oh!', t: 0 })
      hint = { s: 'A guest, hiding from the ball. She will not tell.', t: 4 }
      snd('ui')
    }
    if (RM.kind === 'none' && !RM.met && P.x > 230) {
      RM.met = 1
      hint = { s: 'Nobody here, and nothing worth taking.', t: 4 }
    }
    const purse = RM.kind === 'guard' ? 450 : 400
    if (RM.pay && !RM.got && Math.abs(P.x - purse) < 44) {
      RM.got = 1
      loot += RM.pay
      shut[RM.i] = 1
      pops.push({ x: purse, y: -200, s: '+' + coins(RM.pay), t: 0 })
      hint = {
        s:
          RM.kind === 'guard'
            ? 'Got it. Now back out, just as quietly.'
            : 'Got it. Walk left to leave.',
        t: 4,
      }
      snd('score')
    }
    if (RM.kind === 'guard') {
      // he stirs on a rhythm. Moving while his eye is open wakes him
      RM.heard = RM.t % STIR.all > STIR.calm && Math.abs(P.v) > 30 ? RM.heard + dt : 0
      if (RM.heard > 0.18) {
        shut[RM.i] = 1
        roomOut(true)
      }
    }
  }
  const painted = x => splats.some(s => Math.abs(s.x - x) < 48 && s.life > 2.5)
  const hidden = () =>
    P.h < 1 &&
    !!zoneAt(P.x) &&
    !painted(P.x) &&
    P.lit <= 0 &&
    !glare.some(q => Math.abs(q.x - P.x) < 330) &&
    !(aid && aid.k === 'pangolin')
  const blocked = (a, b) =>
    walls.some(w => w.up && !w.see && (a - w.x) * (b - w.x) < 0) || roofed(a, b)
  const has = k => k === 'boar' || (home.pals || []).includes(k)
  // The lovers pay Joey in coin. Saves made before the money was renamed call it wheat,
  // so the saved field keeps that name.
  const coins = n => `${n} ${n === 1 ? 'coin' : 'coins'}`
  const COIN =
    '<svg viewBox="0 0 30 30" role="img" aria-label="Coins"><circle cx="15" cy="15" r="13" fill="#fff" stroke="#000" stroke-width="3"/><circle cx="15" cy="15" r="7.5" fill="none" stroke="#000" stroke-width="2"/></svg>'
  // upgrades bought with coins
  // They stay at home on tonight's job, so every player runs it on the same terms
  const owns = k => (home.up || []).includes(k)
  const up = k => flow >= 0 && owns(k)
  // how long an animal's paint lasts
  const fade = () => (up('thin') ? 6 : 8)
  // a short message in place of the level's tip
  function note(s) {
    hint = { s, t: 2.6 }
  }

  // ---------- sound: made in audio.js ----------
  let mute = false
  const snd = kind => A.sfx(kind)
  // the music follows what is happening on screen
  // which piece of music fits what is on screen
  function tune() {
    A.mood(
      mode === 'play' || mode === 'room'
        ? G.some(e => !e.dead && e.st === 'alert')
          ? 'alert'
          : LV.foxes
            ? 'ball'
            : 'sneak'
        : mode === 'ride'
          ? 'ride'
          : mode === 'home' || mode === 'drive'
            ? 'home'
            : mode === 'film' || mode === 'start'
              ? 'theme'
              : 'talk'
    )
  }

  // ---------- small effects: dust, a short freeze on a big hit, and the iris between scenes ----------
  let dust = [],
    freeze = 0,
    iris = 0,
    wasHidden = false
  // Every jolt in the game goes through here, so they stay in proportion to each other.
  // 0 a tap (a shot, a bump), 1 a hit, 2 a crash (a wall), 3 an explosion.
  // It moves the picture and holds a frame; it never changes a rule.
  let squash = 0
  function feel(tier, hold) {
    shake = Math.max(shake, [4, 9, 15, 22][tier])
    freeze = Math.max(freeze, hold === undefined ? [0, 0.05, 0.09, 0.12][tier] : hold)
  }
  // Dust is for the eye only. It uses Math.random, never the seeded rand(), so a player who
  // asked for reduced motion and the server that replays a run both get the same rules.
  function puff(x, y, n, sp) {
    if (calm) return
    for (let i = 0; i < n; i++)
      dust.push({
        x: x + (Math.random() - 0.5) * 30,
        y: y - Math.random() * 6,
        vx: (Math.random() - 0.5) * sp,
        vy: -Math.random() * sp * 0.45,
        r: 3 + Math.random() * 6,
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
  // one input of tonight's job, kept with the step it came on
  const log = k => {
    if (
      rec &&
      flow < 0 &&
      (mode === 'play' || mode === 'room') &&
      !replaying &&
      rec.ev.length < 20000
    )
      rec.ev.push([rec.n, k])
  }
  function shoot() {
    log('S')
    if (mode !== 'play' || !open('shoot') || P.dead || P.ammo < 1 || P.aim > 0.35) return
    P.ammo--
    stats.shots++
    P.aim = 0.6
    P.lit = up('dim') ? 0.7 : 1.4
    flash = 0.07
    feel(0)
    snd('shot')
    if (who === 'dot')
      shots.push({
        x: P.x + P.dir * 70,
        y: -150 - P.h,
        v: P.dir * 640,
        mine: true,
        rocket: P.x + P.dir * 640,
      })
    else shots.push({ x: P.x + P.dir * 62, y: -117 - P.h, v: P.dir * 1150, mine: true })
    for (const e of G)
      if (
        !e.dead &&
        Math.abs(e.x - P.x) < (up('hush') ? 400 : 720) &&
        !blocked(e.x, P.x) &&
        e.st === 'patrol'
      ) {
        e.st = 'search'
        e.seek = P.x
        e.lost = 0
        e.wait = 0.35
      }
    hud()
  }
  function jump() {
    log('J')
    if (mode === 'home') return upstairs()
    if (mode === 'play' && P.still > 0.12 && roomAt() >= 0) {
      // standing in an open doorway, up goes inside
      if (!G.some(e => !e.dead && e.st === 'alert')) return roomIn(roomAt())
      note('Not while a guard is after you.')
    }
    if (
      !P.dead &&
      !D &&
      (mode === 'ride' ? P.h <= 0 : mode === 'play' && open('jump') && P.on >= 0)
    ) {
      P.vy = JUMP * (mode === 'play' && aid && aid.k === 'lynx' ? 1.18 : 1)
      P.on = -1
      snd('jump')
      puff(P.x, -P.h, 4, 120)
    }
  }
  function boar() {
    log('B')
    if (mode === 'ride' && !P.dead && R.cool <= 0) {
      R.charge = 0.75
      R.cool = 1.25
      snd('boar')
      return
    }
    if (mode !== 'play' || !LV.boar || P.dead || P.boar < 1 || B || C || D || Hp) return
    if (pal === 'crow') return crowCall()
    if (pal === 'deer') return deerCall()
    if (HELP[pal] && (!AID[pal] || doorAhead())) return helpCall()
    if (AID[pal]) return aidCall()
    P.boar = 0
    B = { x: P.x - P.dir * 360, dir: P.dir, go: 0, last: P.x - P.dir * 360 }
    snd('boar')
    hud()
  }
  // The crow flies to the nearest thing it can fetch and brings it back. It drips paint all the way.
  const pickAt = k => (k.e ? [k.e.x, k.e.dead ? -24 : -118] : [k.x, k.y])
  function crowCall() {
    const tg = picks
      .filter(k => !k.got && (!k.e || k.e.key) && Math.abs(pickAt(k)[0] - P.x) < 780)
      .sort((a, b) => Math.abs(pickAt(a)[0] - P.x) - Math.abs(pickAt(b)[0] - P.x))[0]
    if (!tg) return note('Nothing here for the crow to fetch.')
    P.boar = 0
    C = { x: P.x, y: -150 - P.h, st: 'out', tg, last: P.x, from: P.x, go: 0, dir: P.dir }
    snd('crow')
    hud()
  }
  function crowStep(dt) {
    C.go += dt
    const tg = C.tg,
      [tx, ty] = C.st === 'out' ? pickAt(tg) : [P.x, -150 - P.h],
      dx = tx - C.x,
      dy = ty - C.y,
      d = Math.hypot(dx, dy),
      len = 620 * dt
    if (Math.abs(dx) > 2) C.dir = Math.sign(dx)
    if (d > len + 6) {
      C.x += (dx / d) * len
      C.y += (dy / d) * len
    } else if (C.st === 'out') {
      const e = tg.e
      if (e && !e.dead && e.dir * (C.from - e.x) > 0) {
        // he was facing the crow as it came in
        pops.push({ x: e.x, y: -260, s: 'He felt it', t: 0 })
        snd('see')
        if (e.st === 'patrol') {
          e.st = 'search'
          e.seek = C.from
          e.lost = 0
          e.wait = 0.4
        }
      } else {
        tg.got = 1
        C.carry = 1
        if (e) e.key = 0
        snd('score')
      }
      C.st = 'back'
    } else {
      if (C.carry) {
        P.keys++
        tg.home = 1
        pops.push({ x: P.x, y: -270 - P.h, s: 'Key', t: 0 })
        snd('score')
      }
      C = null
      return
    }
    while (Math.abs(C.x - C.last) > 34) {
      C.last += Math.sign(C.x - C.last) * 34
      splat(C.last)
      splats[splats.length - 1].life = fade()
    }
  }
  // guards near a noise leave their rounds to look at it
  function rouse(x, far) {
    for (const e of G)
      if (!e.dead && Math.abs(e.x - x) < far && e.st === 'patrol' && !(e.stun > 0)) {
        e.st = 'search'
        e.seek = x
        e.lost = 0
        e.wait = 0.4
      }
  }
  // The deer carries him to the nearest rooftop ahead. Its paint lands where it took off.
  function deerCall() {
    const r = (LV.roofs || []).filter(
      ([a, b, h]) =>
        !(P.on === h && P.x > a - 20 && P.x < b + 20) &&
        (P.dir > 0 ? a - 20 > P.x && a - P.x < 440 : b + 20 < P.x && P.x - b < 440)
    )[0]
    if (!r) return note('No rooftop in reach. Stand closer and face it.')
    P.boar = 0
    D = { x0: P.x, h0: P.h, x1: P.dir > 0 ? r[0] + 60 : r[1] - 60, h1: r[2], t: 0 }
    snd('boar')
    for (let i = 0; i < 7; i++) {
      splat(P.x + (rand() - 0.5) * 170)
      splats[splats.length - 1].life = fade()
    }
    rouse(P.x, 620)
    hud()
  }
  function deerStep(dt) {
    D.t += dt
    const u = Math.min(1, D.t / 0.85)
    P.h = D.h0 + (D.h1 - D.h0) * u + 600 * u * (1 - u)
    P.vy = 0
    P.on = -1
    if (u >= 1) {
      P.h = P.on = D.h1
      snd('land')
      squash = 1
      puff(P.x, -P.h, 9, 220)
      const x = D.x1
      D = null
      return x
    }
    return D.x0 + (D.x1 - D.x0) * u
  }
  // The octopus and the bear each open one kind of door. They walk to it, leaving paint, and work on it.
  const HELP = {
    octopus: {
      kind: 'vault',
      from: 80,
      v: 250,
      work: 1.5,
      none: 'No levers here for the octopus.',
      say: 'Four levers, all at once. Call the octopus.',
    },
    bear: {
      kind: 'heavy',
      from: -230,
      v: 330,
      work: 1.1,
      run: 1,
      none: 'No gate here for the bear.',
      say: 'Too heavy to lift. Call the bear.',
    },
    ram: {
      kind: 'rock',
      from: -260,
      v: 520,
      work: 0.05,
      run: 1,
      none: 'No boulder ahead for the ram.',
      say: 'A boulder. Call the ram.',
    },
    pangolin: {
      kind: 'fire',
      from: -70,
      v: 260,
      work: 0.7,
      none: 'No guns ahead for the pangolin.',
      say: 'Spring guns cover the door. Call the pangolin.',
    },
    beetle: {
      kind: 'chain',
      from: 20,
      v: 290,
      work: 1.6,
      none: 'No chain ahead for the beetle.',
      say: 'The bridge is chained up. Call the beetle.',
    },
  }
  const doorAhead = () =>
    P.dir > 0 && walls.find(q => q.up && q.kind === HELP[pal].kind && q.x > P.x && q.x - P.x < 620)
  // Four animals open nothing. Each helps for a few seconds, and each one costs him cover.
  const AID = {
    falcon: {
      t: 9,
      say: 'The falcon is up. Arrows at the edge mark guards ahead.',
      tip: 'Tap the falcon. It marks guards you cannot see yet, and drips paint.',
    },
    owl: {
      t: 9,
      say: 'The owl is watching. Arrows show where each guard turns next.',
      tip: 'Tap the owl. It shows where each guard turns next, and sheds paint.',
    },
    lynx: {
      t: 10,
      say: 'The lynx runs with you. Jump far. Nobody sees you in the air.',
      tip: 'Tap the lynx. You jump further and nobody sees you in the air.',
    },
    pangolin: {
      t: 7,
      say: 'The pangolin walks ahead. Its scales stop bullets. You cannot hide.',
      tip: 'Tap the pangolin. It stops bullets, and nobody hides beside it.',
    },
  }
  function aidCall() {
    P.boar = 0
    aid = { k: pal, t: AID[pal].t * (up('long') ? 1.3 : 1), x: P.x, last: P.x, dir: P.dir, go: 0 }
    note(AID[pal].say)
    snd(pal === 'lynx' || pal === 'pangolin' ? 'boar' : 'crow')
    if (pal === 'owl' || pal === 'lynx')
      for (let i = 0; i < (pal === 'owl' ? 7 : 3); i++) {
        splat(P.x + (rand() - 0.5) * 170)
        splats[splats.length - 1].life = fade()
      }
    hud()
  }
  function aidStep(dt) {
    aid.t -= dt
    aid.go += dt
    if (aid.k === 'falcon' && aid.go < 3) {
      // it flies on ahead for three seconds, dripping as it goes
      aid.x += aid.dir * 300 * dt
      while (Math.abs(aid.x - aid.last) > 60) {
        aid.last += aid.dir * 60
        splat(aid.last)
        splats[splats.length - 1].life = fade()
      }
    }
    if (aid.t <= 0) aid = null
  }
  function helpCall() {
    const h = HELP[pal],
      w = walls.find(q => q.up && q.kind === h.kind && q.x > P.x && q.x - P.x < 620)
    if (!w || P.dir < 0) return note(h.none)
    P.boar = 0
    const x = h.from + P.x
    Hp = { k: pal, wall: w, x, last: x, from: P.x, t: 0, st: 'go', go: 0 }
    snd(h.run ? 'boar' : 'crow')
    hud()
  }
  function helpStep(dt) {
    const h = HELP[Hp.k],
      w = Hp.wall
    Hp.go += dt
    Hp.t += dt
    if (Hp.st === 'go') {
      Hp.x += h.v * dt
      while (Hp.x - Hp.last > 34) {
        Hp.last += 34
        // the paint starts a step ahead of where he was called from
        if (Hp.last - 50 > Hp.from + 60) {
          splat(Hp.last - 50)
          splats[splats.length - 1].life = fade()
        }
      }
      if (h.run)
        for (const e of G)
          if (!e.dead && Math.abs(e.x - Hp.x) < 80) {
            drop(e, 1)
            score('boar', 'Flattened', e.x)
          }
      if (Hp.x >= w.x - (Hp.k === 'beetle' ? 10 : Hp.k === 'pangolin' ? 20 : 125)) {
        Hp.st = 'work'
        Hp.t = 0
      }
    } else if (Hp.st === 'work') {
      if (Hp.t > h.work) {
        w.up = false
        snd('gate')
        feel(1)
        for (let i = 0; i < 8; i++) {
          splat(w.x - 210 + rand() * 330)
          splats[splats.length - 1].life = fade()
        }
        rouse(w.x - 60, 650)
        // the boulder rolls on down the road
        if (w.kind === 'rock') w.roll = { x: w.x, t: 0 }
        Hp.st = 'done'
        Hp.t = 0
      }
    } else if (Hp.t > 1.2) {
      puff(Hp.x, -60, 9, 200)
      Hp = null
    }
  }
  // A rocket goes off. It clears the guards around it, lights the place up and wakes the hill.
  function boom(x) {
    snd('gate')
    snd('shot')
    feel(3)
    flash = 0.16
    puff(x, -90, 26, 520)
    glare.push({ x, life: 6 })
    for (const e of G)
      if (!e.dead && Math.abs(e.x - x) < 240) {
        drop(e, Math.sign(e.x - x) || 1)
        score('shot', 'Blown away', e.x)
      }
    rouse(x, 1300)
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
      life: (15 + rand() * 3) * (up('thin') ? 0.75 : 1),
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
    feel(1, 0.09)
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
  // tonight's job is recorded: each change of a held key, and how many steps have run.
  // Steps inside a room are counted too, so the server walks the same room the same way
  function tape() {
    if (!rec || flow >= 0) return
    if (!replaying)
      for (const [k, a, b] of [
        ['left', 'L', 'l'],
        ['right', 'R', 'r'],
      ])
        if (!!key[k] !== !!rec[k]) {
          rec[k] = !!key[k]
          log(rec[k] ? a : b)
        }
    rec.n++
  }
  function step(dt) {
    t += dt
    flash = Math.max(0, flash - dt)
    shake = Math.max(0, shake - dt * 22)
    squash = Math.max(0, squash - dt * 7)
    if (mode === 'home') return homeStep(dt)
    if (mode === 'drive') return driveStep(dt)
    if (mode === 'ride') return rideStep(dt)
    if (mode === 'room') return roomStep(dt)
    if (mode === 'film') FT += dt
    if (mode !== 'play') {
      P.v = 0
      if (TK) {
        for (const p of pops) p.t += dt
        if (pet) pet.hop = Math.max(0, (pet.hop || 0) - dt)
      }
      ears(P, dt)
      return
    }
    tape()
    stats.time += dt
    dusty(dt)
    if (!D) {
      const fl = floorAt(P.x, P.h)
      if (P.h > fl || P.vy > 0) {
        const was = P.h
        P.h += P.vy * dt
        P.vy -= GRAV * dt
        P.on = -1
        const f2 = floorAt(P.x, was)
        if (P.h <= f2 && P.vy <= 0) {
          P.h = P.on = f2
          P.vy = 0
          snd('land')
          squash = 1
          puff(P.x, -f2, 7, 190)
          if (aid && aid.k === 'lynx') {
            // its paw prints land with him
            splat(P.x)
            splats[splats.length - 1].life = fade()
          }
        }
      } else P.on = fl
    }
    // player
    if (P.dead) {
      P.dead += dt
      if (P.dead > 1.7) reset(false)
    } else {
      const w = D ? 0 : (key.right ? 1 : 0) - (key.left ? 1 : 0),
        cart = P.h < 1 && carts.find(c => P.x > c.x + 14 && P.x < c.x + c.w - 14 && c.x < c.max)
      P.v += (w * (cart && w > 0 ? 110 : 185) - P.v) * Math.min(1, dt * 12)
      if (w) P.dir = w
      let nx = P.x + P.v * dt
      for (const w of walls)
        if (w.up && nx > w.x - 52 && P.x < w.x) {
          if (w.bars && P.keys > 0) {
            P.keys--
            w.up = false
            snd('gate')
            pops.push({ x: w.x, y: -300, s: 'Unlocked', t: 0 })
          } else {
            nx = w.x - 52
            if (w.bars && !C && hint.t <= 0) note('Locked. Send the crow for the key.')
            if (w.kind && !Hp && hint.t <= 0)
              note(Object.values(HELP).find(h => h.kind === w.kind).say)
          }
        }
      for (const [a, b, h] of LV.roofs || [])
        if (P.h < h - 1) {
          if (nx > a - 34 && nx < b + 34) nx = P.x < (a + b) / 2 ? a - 34 : b + 34
        }
      for (const f of LV.fences || [])
        if (P.h < 42) {
          if (P.x <= f - 24 && nx > f - 24) nx = f - 24
          if (P.x >= f + 24 && nx < f + 24) nx = f + 24
        }
      if (D) nx = deerStep(dt)
      if (cart && nx > P.x) cart.x = Math.min(cart.max, cart.x + nx - P.x)
      P.x = Math.max(40, Math.min(END, nx))
      if (LV.hoods && P.h > 60 && P.h < 200)
        for (const i of LV.lamps)
          if (lit(i) && Math.abs(P.x - (ZONES[i][0] + ZONES[i][1]) / 2) < 46) {
            LV.out.push(i)
            snd('lamp')
            pops.push({ x: P.x, y: -300, s: 'Hood down', t: 0 })
          }
      const foot = Math.floor(P.ph / Math.PI)
      P.ph += Math.abs(P.v) * dt * 0.034
      if (Math.floor(P.ph / Math.PI) !== foot && P.h <= 0) {
        snd('step')
        puff(P.x - P.dir * 12, 0, 1, 60)
      }
      P.still = Math.abs(P.v) < 14 && P.h <= 0 ? P.still + dt : 0
      if (P.still > 0.3 && hint.t <= 0 && roomAt() >= 0)
        hint = { s: 'An open door. Press up to go inside.', t: 0.4 }
      const hid = hidden() && P.still > 0.12
      if (hid && !wasHidden) snd('hide')
      wasHidden = hid
      P.aim = Math.max(0, P.aim - dt)
      P.lit = Math.max(0, P.lit - dt)
      P.hurt = Math.max(0, P.hurt - dt)
      if (P.boar < 1 && !B && !C && !D && !Hp && !aid) {
        P.boar = Math.min(
          1,
          P.boar +
            dt /
              (({ crow: 8, deer: 9, octopus: 10, ram: 10, beetle: 9 }[pal] || 12) *
                (up('quick') ? 0.7 : 1))
        )
        $('boar').style.setProperty('--c', P.boar * 100 + '%')
      }
      CHECK.forEach((c, i) => {
        if (i > check && P.x > c) check = i
      })
      if (P.x > P.far) P.far = P.x
      pad()
      if (P.x > LV.goal.x - 25 && (!LV.goal.h || P.on >= LV.goal.h)) finish()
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
        feel(1, 0.07)
        continue
      }
      if (!e.past && !P.dead && d > 70 && e.st === 'patrol' && !e.spotted && !(e.aware > 0.5)) {
        e.past = 1
        score('past', 'Slipped past', P.x)
        snd('score')
      }
      // moving inside cover gives him away to a guard close by. The soft-step mask lets one come closer
      const cover = hidden() && (P.still > 0.12 || ad > (up('soft') ? 40 : 100))
      e.stun = Math.max(0, (e.stun || 0) - dt)
      const sees =
        !P.dead &&
        front &&
        ad < 350 &&
        P.h < 180 &&
        !(e.stun > 0) &&
        !blocked(e.x, P.x) &&
        !cover &&
        !(aid && aid.k === 'lynx' && P.h > 40)
      if (sees) {
        // Diane walks softer: guards take longer to be sure of her
        e.aware = Math.min(
          1,
          e.aware +
            (dt * (who === 'diane' ? 0.7 : 1) * (up('matte') ? 0.85 : 1)) / (0.3 + (ad / 350) * 0.8)
        )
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
          feel(0)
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
          if (
            Math.abs(k) > 70 &&
            !walls.some(w => w.up && Math.abs(e.x + Math.sign(k) * 40 - w.x) < 20) &&
            !roofed(e.x + Math.sign(k) * 60, e.x + Math.sign(k) * 60)
          ) {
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
      if (s.rocket !== undefined) {
        // it goes off at the first guard, wall or building, or when it has flown far enough
        const e = G.find(e => !e.dead && hit(e.x))
        if (
          e ||
          walls.some(w => w.up && hit(w.x)) ||
          roofed(s.x, s.x) ||
          (s.x - s.rocket) * s.v >= 0
        ) {
          s.off = 1
          boom(e ? e.x : s.x)
        }
      } else if (walls.some(w => w.up && !w.see && hit(w.x)) || (s.y > -230 && roofed(s.x, s.x)))
        s.off = 1
      else if (s.mine) {
        for (const e of G)
          if (!s.off && !e.dead && s.y > -205 && hit(e.x)) {
            s.off = 1
            if (who === 'diane') {
              // her gun is light: it puts a guard down for a few seconds and no more
              e.stun = 5
              e.st = 'search'
              e.seek = e.x
              e.wait = 5
              e.lost = 0
              e.aware = 0
              e.aim = 0
              score('shot', 'Stunned', e.x)
            } else {
              drop(e, Math.sign(s.v))
              score('shot', 'Shot', e.x)
            }
          }
      } else if (
        aid &&
        aid.k === 'pangolin' &&
        !P.dead &&
        P.h < 60 &&
        Math.sign(s.v) === -P.dir &&
        hit(P.x + P.dir * 62)
      ) {
        // the pangolin takes it
        s.off = 1
        snd('lamp')
        pops.push({ x: P.x + P.dir * 62, y: -150, s: 'Stopped', t: 0 })
        splat(P.x + P.dir * 62)
        splats[splats.length - 1].life = fade()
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
      const wall = walls.find(w => w.up && w.brick && Math.abs(B.x + B.dir * 70 - w.x) < 40)
      if (wall) {
        wall.up = false
        B.broke = wall
        feel(2)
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
      if (B.broke && Math.abs(B.x - B.broke.x) > 190) {
        for (let i = 0; i < 9; i++) splat(B.x + (rand() - 0.5) * 150)
        B = null
      } else if (Math.abs(B.x - P.x) > 1050) B = null
    }
    if (C) crowStep(dt)
    if (Hp) helpStep(dt)
    if (aid) aidStep(dt)
    for (const q of glare) q.life -= dt
    glare = glare.filter(q => q.life > 0)
    for (const w of walls)
      if (w.roll && w.roll.t < 1.3) {
        const r = w.roll
        r.t += dt
        r.x += 400 * (1 - r.t / 1.3) * dt
        for (const e of G)
          if (!e.dead && Math.abs(e.x - r.x) < 70) {
            drop(e, 1)
            score('boar', 'Flattened', e.x)
          }
      }
    if (eye) ladyStep(dt)
    // a fox among the guests gives him away if he stops beside her
    if (LV.foxes && !P.dead && P.h < 1 && P.still > 0.45) {
      const i = ZONES.findIndex(z => P.x > z[0] + 14 && P.x < z[1] - 14)
      if (LV.foxes.includes(i) && !LV.told.includes(i)) {
        LV.told.push(i)
        pops.push({ x: P.x, y: -300, s: 'A fox. She calls the guards', t: 0 })
        note('That was a fox. Her shadow had short ears and a tail.')
        snd('seen')
        rouse(P.x, 900)
      }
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
    hint.t -= dt
    const tip = hint.t > 0 ? hint.s : TIPS.filter(z => P.x >= z[0]).pop()[1]
    if ($('tip').textContent !== tip) $('tip').textContent = tip
  }
  // the animal button shows whoever is with you
  let icon = ''
  function palIcon(k) {
    if (k === icon) return
    icon = k
    $('boar').firstElementChild.src = IMGDIR + (k === 'boar' ? 'boar' : k + 'i') + '.png'
    $('boar').setAttribute('aria-label', k === 'wolf' ? 'Sprint' : 'Call the ' + k)
  }
  let shown = ''
  function pad() {
    // buttons appear when the level teaches them
    const a = {
        jump: mode === 'ride' || mode === 'home' || open('jump'),
        shoot: open('shoot'),
        boar: mode === 'ride' ? !RD.water : LV.boar,
      },
      k = JSON.stringify(a)
    if (!(mode === 'ride' && RD.water)) palIcon(mode === 'ride' ? RD.beast : pal)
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
      ? RD.done
      : ghost
        ? 'Nobody saw you'
        : dare
          ? 'Nobody could touch you'
          : kind === 'gate'
            ? 'You are in'
            : kind === 'tower'
              ? 'The tower is open'
              : kind === 'kennel'
                ? 'You reached the wolf'
                : DONE[kind] || 'You reached the wheat'
    score(PTS[kind] && kind !== 'cage' ? kind : 'wheat')
    if (ghost) score('ghost')
    if (dare) score('daring')
    if (!ride) score('ammo', '', 0, 0, open('shoot') ? P.ammo : 0)
    const NAME = {
      gate: 'Inside the estate',
      wheat: 'Wheat reached',
      out: RD.water
        ? 'Home by water'
        : RD.sun
          ? 'Outran the sunrise'
          : RD.clock
            ? 'Beat the gate'
            : 'Escaped together',
      pen: 'Pen reached',
      ram: 'Cage reached',
      jar: 'Lantern reached',
      perch: 'Bell tower reached',
      wagon: 'Wagon caught',
      throne: 'Gallery crossed',
      tank: 'Tank reached',
      ledger: 'Ledger taken',
      door: 'Out of the cellar',
      boat: 'Boat reached',
      tower: 'Tower opened',
      kennel: 'Kennel reached',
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
    home.wheat += pay + loot
    let came = loot ? ` You also took ${coins(loot)} from the rooms.` : ''
    loot = 0
    if (!ride && !replaying) {
      home.ghosts = (home.ghosts || 0) + (ghost ? 1 : 0)
      home.dodges = (home.dodges || 0) + (tally.dodge || 0)
      home.stomps = (home.stomps || 0) + (tally.stomp || 0)
      if (!has('owl'))
        if (home.ghosts >= 5) {
          home.pals = [...(home.pals || []), 'owl']
          came += ' An owl has moved into your house. It likes a thief nobody sees.'
        } else came += ` Owl: ${home.ghosts} of 5 unseen finishes.`
      if (!has('lynx'))
        if (home.dodges >= 25 && home.stomps >= 10) {
          home.pals = [...(home.pals || []), 'lynx']
          came += ' A lynx has moved into your house. It likes a thief who jumps.'
        } else
          came += ` Lynx: ${Math.min(25, home.dodges)} of 25 dodges, ${Math.min(10, home.stomps)} of 10 stomps.`
    }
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
      `<tr><td>Points</td><td>${pts}</td></tr></table><p>${line}${pts} points earns ${coins(pay)}. You have ${home.wheat} to spend on your house${can.length ? ', enough for the ' + can.join(' or the ') : ''}.${came}</p>`
    $('on').hidden = true
    // signed in, the run goes to the server, which plays it again before it believes the score
    if (job && rec && !replaying && window.WBOnline)
      window.WBOnline.finished(
        { v: 1, date: rec.date, feat: rec.feat, who, pal, n: rec.n, ev: rec.ev },
        pts
      )
    $('again').textContent = job ? 'Play again' : 'Continue'
    $('house2').textContent = job ? 'Go home' : 'Play it again'
    $('end').hidden = false
    $('again').focus()
  }

  // ---------- the boar ride ----------
  function startRide(at = 0, full = true, id) {
    if (id) RD = RIDES[id]
    const L = RD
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
    walls = []
    picks = []
    C = null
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
      mob:
        L.sun || L.clock || L.water
          ? []
          : [0, 1, 2].map(i =>
              Object.assign(guard(0, 0), { gap: 205 + i * 95, ph: i * 2, v: 300 })
            ),
      sun: L.sun ? at - L.sun.gap : -1e9,
      slow: 0,
      left: L.clock ? L.clock * (1 - at / (L.end - 450)) + (at ? 0.8 : 0) : 0,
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
    R.slow = Math.max(0, R.slow - dt)
    const sp = P.dead ? 0 : (R.charge > 0 ? RD.dash || 590 : RD.speed) * (R.slow > 0 ? 0.6 : 1)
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
    if (RD.sun && !P.dead) {
      // the sunrise. If the light reaches you there is nowhere left to hide
      R.sun += RD.sun.speed * dt
      if (R.sun > P.x - 40) {
        P.hp = 1
        P.hurt = 0
        hurt()
        note('The light caught you.')
      }
    }
    if (RD.clock && !P.dead) {
      R.left -= dt
      if (R.left <= 0) {
        P.hp = 1
        P.hurt = 0
        hurt()
        note('The gate shut. Sprint more often.')
      }
    }
    // an animal leaves its colour behind it. A boat leaves only a wake, which is drawn, not kept
    while (!RD.water && P.x - R.last > 38) {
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
        if (RD.sun || RD.clock) R.slow = 0.7
        hurt()
      }
      if (q.k === 'wall' && d < 120) {
        q.off = 1
        smash(q, 34, 250)
        snd('wall')
        feel(2)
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
    hint.t -= dt
    const gap = P.x - R.sun,
      tip =
        hint.t > 0
          ? hint.s
          : RD.sun && gap < 260 && !P.dead
            ? 'The light is right behind you. Sprint!'
            : RD.clock && R.left < 4 && !P.dead
              ? 'The gate is almost shut. Sprint!'
              : TIPS.filter(z => P.x >= z[0]).pop()[1]
    if ($('tip').textContent !== tip) $('tip').textContent = tip
    if (P.x > END - 450) finish()
  }

  // ---------- the story ----------
  function clear() {
    iris = 1
    dust = []
    wasHidden = false
    for (const i of ['start', 'end', 'name', 'store', 'talk', 'pick', 'fate']) $(i).hidden = true
    hint.t = 0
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
    const f = FLOW[i]
    if (!rerun) {
      home.ch = i
      save()
    }
    if (f.kind === 'done') return chapterDone(f, i)
    // someone who joins at the start of a chapter
    if (f.who && !home[f.who]) {
      home[f.who] = 1
      save()
    }
    if (f.kind === 'talk') return talk(f)
    if (f.kind === 'choice') {
      // the one decision in the story: what becomes of the countess
      load(LEVELS.gallery)
      pal = 'pangolin'
      reset(true)
      G.length = 0
      for (const w of walls) w.up = false
      P.x = P.far = LV.goal.x - 25
      cam = Math.max(0, P.x - 90)
      mode = 'end'
      $('fate').hidden = false
      $('fate-cage').focus()
      return
    }
    if (f.kind === 'ride') {
      mode = 'ride'
      document.body.classList.add('ride')
      return startRide(0, true, f.id || 'out')
    }
    load(LEVELS[f.id])
    pal = LV.need || 'boar'
    // once Diane has joined, the player chooses who goes
    if (home.diane || home.dot) return pick([pal], begin)
    who = 'joey'
    begin()
  }
  function begin() {
    mode = 'play'
    reset(true)
    cam = 0
    pad()
  }
  // The card that asks who goes and which animal comes. list: the animals on offer.
  const PALS = {
    boar: ['The boar', 'Breaks the brick wall.', 'boar'],
    crow: ['The crow', 'Fetches the key to the gate.', 'crowi'],
    deer: ['The deer', 'Leaps to a rooftop.', 'deeri'],
    octopus: ['The octopus', 'Pulls four levers at once.', 'octopusi'],
    bear: ['The bear', 'Lifts a heavy gate.', 'beari'],
    ram: ['The ram', 'Shoves a boulder down the road.', 'rami'],
    beetle: ['The beetle', 'Cuts the chain of a bridge.', 'beetlei'],
    falcon: ['The falcon', 'Marks the guards you cannot see yet.', 'falconi'],
    pangolin: ['The pangolin', 'Stops bullets with its scales.', 'pangolini'],
    owl: ['The owl', 'Shows where each guard turns next.', 'owli'],
    lynx: ['The lynx', 'Longer jumps. Nobody sees you in the air.', 'lynxi'],
  }
  function fate(k) {
    home.fox = k
    save()
    go(flow + 1)
  }
  // every animal that can be taken on tonight's job, in the order he frees them
  const NIGHT = [
    'boar',
    'crow',
    'deer',
    'octopus',
    'bear',
    'ram',
    'beetle',
    'falcon',
    'pangolin',
    'owl',
    'lynx',
  ]
  let picked = null
  function pick(list, then) {
    picked = then
    mode = 'end'
    who = home.who && home[home.who] ? home.who : 'joey'
    $('pw').hidden = !(home.diane || home.dot)
    $('pk-diane').hidden = !home.diane
    $('pk-dot').hidden = !home.dot
    $('pa').innerHTML = list
      .map(
        k =>
          `<button type="button" class="alt pk" id="pk-${k}" data-k="${k}"><img src="${IMGDIR}${PALS[k][2]}.png" alt=""><span><b>${PALS[k][0]}</b>${PALS[k][1]}</span></button>`
      )
      .join('')
    whoShow()
    $('pick').hidden = false
    $('pa').firstElementChild.focus()
  }
  const WHO = {
    joey: 'Joey is the thief. Steady on his feet, and his shots count.',
    diane: 'Diane walks softer, so guards are slower to spot her. Her shots only stun.',
    dot: 'Dot has one rocket. It clears every guard near it and wakes all the rest.',
  }
  function whoShow() {
    for (const k in WHO) $('pk-' + k).setAttribute('aria-pressed', who === k)
    $('pwn').textContent = WHO[who]
  }
  function whoSet(k) {
    who = k
    home.who = k
    save()
    whoShow()
  }
  // how many chapters are finished, and which chapter a step belongs to
  const chap = () => home.chap || (home.done ? 1 : 0)
  const chapterOf = i => CHAPTERS.filter(c => c.at <= i).length
  function chapterDone(f, i) {
    const n = chapterOf(i)
    home.chap = Math.max(chap(), n)
    if (f.pal && !has(f.pal)) home.pals = [...(home.pals || []), f.pal]
    if (f.who) home[f.who] = 1
    if (f.boat) home.boat = 1
    if (!rerun) home.ch = i + 1
    save()
    flow = -1
    goHome()
    $('tip').textContent = f.tip || ''
  }
  function talk(f) {
    // the last scene depends on what the player chose
    const id = f.fate ? (home.fox === 'home' ? 'endhome' : 'endcage') : f.id
    TK = { id, i: 0, lines: TALKS[id], f }
    if (f.at === 'home') {
      goHome(true)
      P.x = 150
      pet = {
        k: 'boar',
        x: 300,
        f: 0,
        dir: -1,
        go: 0,
        v: 0,
        st: 'idle',
        t: 3,
        climb: null,
        plan: [],
      }
    } else if (f.at === 'ride') {
      startRide(RIDES[f.ride].end - 450, true, f.ride)
      R.things = []
      mode = 'talk'
    } else {
      load(LEVELS[f.at])
      pal = LV.need || 'boar'
      reset(true)
      mode = 'talk'
      if (f.open) {
        // the level as it is once the player has been through it
        for (const w of walls) w.up = false
        G.length = 0
      }
      P.x = P.far = f.x === 'goal' ? LV.goal.x - 25 : f.x || 135
      if (f.up) P.h = P.on = LV.goal.h
      who = 'joey'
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
    Dot: ['dottop', 120, 0, 160, 240],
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
    if (mode === 'film') {
      FT = 0
      const k = { war: 'shot' }[FILM[TK.i]]
      if (k) snd(k)
    }
    if (l[2] && !TK[l[2]]) {
      TK[l[2]] = 1
      if (l[2] === 'free') {
        snd(TK.id === 'found' ? 'wall' : TK.id === 'crow' ? 'crow' : 'gate')
        if (pet) pet.hop = 0.4
      }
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
    // the film runs into the first conversation of Chapter 1
    if (id === 'before') return go(0)
    if (id === 'home') {
      $('name').hidden = false
      $('pet').focus()
      $('pet').select()
    } else go(flow + 1)
  }
  function named() {
    home.boar = ($('pet').value.trim() || 'Biscuit').slice(0, 14)
    home.done = 1
    home.chap = Math.max(chap(), 1)
    if (!rerun) home.ch = CHAPTERS[1] ? CHAPTERS[1].at : FLOW.length
    save()
    flow = -1
    goHome()
    $('tip').textContent = `${home.boar} is home. Spend your coins in the shop.`
    shelf()
    $('store').hidden = false
  }
  // the next unplayed step of the story, or -1 when every chapter that exists is finished
  const next = () => ((home.ch || 0) < FLOW.length && chap() < CHAPTERS.length ? home.ch || 0 : -1)
  function story() {
    rerun = false
    const i = next()
    i < 0 ? job() : i ? go(i) : film()
  }
  function nextName() {
    const i = next()
    if (i < 0) return 'Tonight\'s job'
    const n = chapterOf(i)
    return `${i > CHAPTERS[n - 1].at ? 'Continue' : 'Start'} Chapter ${n}`
  }
  // Tonight's job. With more than one animal at home, the player picks one first.
  // the night everyone shares turns over at midnight, Greenwich time
  const tonight = () => new Date().toISOString().slice(0, 10)
  const NIGHTS = {}
  // Which pieces tonight's job may have for this player. The ballroom and a second wall wait
  // until he has finished the chapter that shows them
  const played = id => {
    const at = FLOW.findIndex(f => f.kind === 'play' && f.id === id)
    return at >= 0 && chap() >= chapterOf(at)
  }
  const pieces = () => 'n' + (played('tower') ? 'w' : '') + (played('ball') ? 'b' : '')
  function job(k, date, feat) {
    TK = null
    clear()
    size()
    flow = -1
    // automated tests keep the first night's layout unless they name a date
    date = typeof date === 'string' ? date : location.hash === '#test' ? '' : tonight()
    feat = typeof feat === 'string' ? feat : pieces()
    const id = date + ' ' + feat
    load(date ? (NIGHTS[id] = NIGHTS[id] || window.nightly(date, feat)) : LEVELS.job)
    // no building stands there until the deer is the one chosen
    LV.roofs = null
    if (!k && ((home.pals || []).length || home.diane || home.dot))
      return pick(NIGHT.filter(has), q => job(q, date, feat))
    if (!k) who = 'joey'
    pal = k || 'boar'
    // the tip at the wall names what stands there tonight. An animal that finds no wall is told
    // what it does instead, and keeps the night's tips about lamps and the cart
    const guns = LV.v2 && pal === 'pangolin',
      say =
        pal === 'deer'
          ? 'A building blocks the road. Call the deer.'
          : HELP[pal] && (!AID[pal] || guns)
            ? HELP[pal].say
            : ''
    if (AID[pal] && !guns) TIPS = [[0, AID[pal].tip], ...LV.tips.filter(q => q[2] === 1)]
    else if (say) TIPS = LV.tips.map(q => (q[1].startsWith('No way over') ? [q[0], say] : q))
    if (guns) TIPS = [[0, AID[pal].tip], [300, ''], ...TIPS.slice(1)].sort((a, b) => a[0] - b[0])
    mode = 'play'
    reset(true)
    rec = { date: date || 'first', feat, n: 0, ev: [], left: false, right: false }
    cam = 0
    pad()
  }
  // Play a recorded job again from its inputs and say how it came out. The server runs this too.
  function replay(r) {
    const ok =
      r &&
      typeof r.date === 'string' &&
      (r.date === 'first' || /^\d{4}-\d\d-\d\d$/.test(r.date)) &&
      typeof r.who === 'string' &&
      Object.prototype.hasOwnProperty.call(WHO, r.who) &&
      NIGHT.includes(r.pal) &&
      // a run from a copy of the game older than the pieces names none
      (r.feat === undefined || /^n?w?b?$/.test(r.feat)) &&
      Number.isInteger(r.n) &&
      r.n > 0 &&
      r.n <= 36000 &&
      Array.isArray(r.ev) &&
      r.ev.length <= 20000
    if (!ok) return { done: false, score: 0, why: 'bad' }
    const keep = home,
      was = mute
    home = { wheat: 0, floors: 1, own: [], pals: [r.pal], diane: 1, dot: 1 }
    replaying = true
    mute = true
    A.setMute(true)
    who = r.who
    job(r.pal, r.date === 'first' ? '' : r.date, r.feat || '')
    let e = 0
    for (let i = 0; i < r.n && (mode === 'play' || mode === 'room'); i++) {
      for (; e < r.ev.length && r.ev[e][0] <= i; e++) {
        const k = r.ev[e][1]
        if (k === 'J') jump()
        else if (k === 'S') shoot()
        else if (k === 'B') boar()
        else if (k === 'L' || k === 'l') key.left = k === 'L' ? 1 : 0
        else if (k === 'R' || k === 'r') key.right = k === 'R' ? 1 : 0
      }
      step(1 / 60)
    }
    const out = { done: mode === 'end', score: mode === 'end' ? total() : 0, steps: rec.n }
    key.left = key.right = 0
    home = keep
    replaying = false
    mute = was
    A.setMute(was)
    save()
    return out
  }
  function menu() {
    const d = chap()
    $('go').textContent = nextName()
    $('house1').hidden = !(d || home.own.length || home.floors > 1)
    $('redo').hidden = !(!d && home.ch)
    $('redo').textContent = 'Start over'
    $('job1').hidden = !(d && next() >= 0)
    $('chs').innerHTML = CHAPTERS.slice(0, d)
      .map(
        (c, i) =>
          `<button type="button" class="alt sm" data-ch="${i}">Replay Chapter ${i + 1}</button>`
      )
      .join(' ')
  }

  // ---------- the film before Chapter 1 ----------
  // Five pictures, one for each line of TALKS.before. FILM names the picture for each line.
  // It does not say who took the grain: the player learns that with Joey.
  // It uses the conversation box, so the player turns the pages and can skip it.
  const FILM = ['houses', 'wheat', 'war', 'ball', 'away']
  let FT = 0 // seconds since this picture came on
  function film() {
    clear()
    size()
    flow = 0
    load(LEVELS.field)
    reset(true)
    TK = { id: 'before', i: 0, lines: TALKS.before, f: {} }
    mode = 'film'
    document.body.classList.add('talk')
    $('talk').hidden = false
    say()
    $('next').focus()
  }
  const ramp = u => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3
  const puppet = (x, h, dir, more) => ({
    x,
    h,
    dir,
    v: 0,
    ph: 0,
    a: 0,
    aim: 0,
    ear: 0,
    kick: 0,
    on: 0,
    hurt: 0,
    ...more,
  })
  // a banner on a pole, with the first letter of its house
  function banner(x, y, dark, big = 1) {
    const a = dark ? '#000' : '#fff',
      w = Math.sin(t * 3 + x) * 4 * big
    g.strokeStyle = '#000'
    g.lineWidth = 3
    g.fillStyle = '#000'
    g.fillRect(x - 1.5, y, 3, 54 * big)
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + 19 * big, y - 4 + w, x + 38 * big, y + 2 + w * 0.6)
    g.lineTo(x + 38 * big, y + 32 * big + w * 0.6)
    g.quadraticCurveTo(x + 19 * big, y + 25 * big + w, x, y + 29 * big)
    g.closePath()
    g.fillStyle = a
    g.fill()
    g.stroke()
    g.fillStyle = dark ? '#fff' : '#000'
    g.font = `800 ${21 * big}px Cinzel, serif`
    g.textAlign = 'center'
    g.fillText(dark ? 'V' : 'P', x + 19 * big, y + 22 * big + w * 0.8)
  }
  // Parlaupar is the white house with a dome. Venholm is the black house with two spires.
  function manor(x, y, sc, dark) {
    const a = dark ? '#000' : '#fff'
    g.save()
    g.translate(x, y)
    g.scale(sc, sc)
    g.lineWidth = 3
    g.strokeStyle = '#000'
    box(-60, -80, 120, 80, a)
    if (dark)
      for (const q of [-60, 36]) {
        box(q, -120, 24, 120, a)
        g.fillStyle = '#000'
        g.beginPath()
        g.moveTo(q - 5, -120)
        g.lineTo(q + 12, -165)
        g.lineTo(q + 29, -120)
        g.fill()
      }
    else {
      box(-78, -112, 36, 112, a)
      g.fillStyle = '#000'
      g.beginPath()
      g.arc(-60, -112, 22, 3.14, 0)
      g.fill()
      g.beginPath()
      g.moveTo(-46, -80)
      g.lineTo(8, -106)
      g.lineTo(66, -80)
      g.fill()
    }
    g.fillStyle = dark ? '#fff' : '#000'
    for (let i = 0; i < 4; i++) g.fillRect(-36 + i * 24, -58, 10, 18)
    g.fillRect(-9, -28, 18, 28)
    banner(dark ? 48 : -60, dark ? -219 : -188, dark)
    g.restore()
  }
  // the name of a house, written on the ground under it
  function nameplate(x, name, big) {
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.font = `700 ${10 * big}px Cinzel, serif`
    g.fillText('HOUSE OF', x, 16 * big)
    g.font = `800 ${19 * big}px Cinzel, serif`
    g.fillText(name, x, 36 * big)
  }
  // one stalk of wheat. wilt runs from 0, standing, to 1, bent over and grey
  function stalk(x, h, wilt) {
    const sway = Math.sin(t * 1.6 + x * 0.07) * (3 - wilt * 2.5),
      tx = x + sway + wilt * h * 0.5,
      ty = -h + wilt * h * 0.55,
      v = Math.round(wilt * 175)
    g.strokeStyle = g.fillStyle = `rgb(${v},${v},${v})`
    g.lineWidth = 2.2
    g.beginPath()
    g.moveTo(x, 0)
    g.quadraticCurveTo(x + sway * 0.3, -h * 0.75, tx, ty)
    g.stroke()
    g.save()
    g.translate(tx, ty)
    g.rotate(Math.atan2(ty + h * 0.75, tx - x - sway * 0.3) + Math.PI / 2)
    for (let i = 0; i < 4; i++)
      for (const d of [-1, 1]) {
        g.beginPath()
        g.ellipse(d * 3.2, -4 - i * 6, 2.6, 5, d * 0.5, 0, 7)
        g.fill()
      }
    g.beginPath()
    g.ellipse(0, -30, 2.2, 5, 0, 0, 7)
    g.fill()
    g.restore()
  }
  const hill = (x, w, h, c) => {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x, 2, w, h, 0, 3.14, 6.29)
    g.fill()
  }
  const figure = (k, x, sc, lean = 0) => {
    const i = IMG[k]
    g.save()
    g.translate(x, 0)
    g.rotate(lean)
    g.drawImage(i, (-i.width * sc) / 2, -i.height * sc, i.width * sc, i.height * sc)
    g.restore()
  }
  const SCENES = {
    houses(T, vw, war) {
      hill(0, 190, 120, '#efefef')
      if (war) {
        // her estate, far off, with the only wheat still standing
        g.save()
        g.translate(0, -112)
        g.strokeStyle = '#000'
        g.lineWidth = 2
        box(-34, -34, 68, 34)
        g.fillStyle = '#000'
        g.beginPath()
        g.moveTo(-40, -34)
        g.lineTo(0, -54)
        g.lineTo(40, -34)
        g.fill()
        for (let i = 0; i < 4; i++) g.fillRect(-24 + i * 14, -24, 5, 10)
        g.scale(0.36, 0.36)
        for (let i = 0; i < 9; i++) if (i < 3 || i > 5) stalk(-150 + i * 37, 76, 0)
        g.restore()
      }
      hill(-150, 150, 74, '#dcdcdc')
      hill(150, 150, 74, '#cfcfcf')
      const up = ramp(T * 1.1),
        up2 = ramp(T * 1.1 - 0.5)
      manor(-150, -64 + (1 - up) * 26, 0.86 * (0.4 + 0.6 * up), false)
      manor(150, -64 + (1 - up2) * 26, 0.86 * (0.4 + 0.6 * up2), true)
      for (let i = 0; i < 9; i++)
        stalk(-56 + i * 14, 44 + rnd(i * 3) * 16, war ? 1 : 1 - ramp(T * 0.9 - 0.8 - i * 0.08))
      if (war)
        for (let i = 0; i < 6; i++) {
          // shots cross the valley, both ways
          const u = (T * 0.9 + i * 0.37) % 1,
            d = i % 2 ? 1 : -1,
            x = d * (110 - u * 220),
            y = -112 - Math.sin(u * 3.14) * 34 - (i % 3) * 9
          g.strokeStyle = '#000'
          g.lineWidth = 3
          g.beginPath()
          g.moveTo(x, y)
          g.lineTo(x + d * 20, y - Math.cos(u * 3.14) * 7)
          g.stroke()
          if (u < 0.12) {
            g.fillStyle = '#000'
            g.beginPath()
            for (let k = 0; k < 10; k++) {
              const a = k * 0.628,
                r = k % 2 ? 7 : 20
              g.lineTo(d * 110 + Math.cos(a) * r, y + Math.sin(a) * r)
            }
            g.fill()
          }
        }
    },
    war(T, vw) {
      SCENES.houses(9, vw, T + 9)
    },
    wheat(T, vw) {
      hill(-170, 150, 64, '#ededed')
      hill(170, 150, 64, '#e6e6e6')
      g.globalAlpha = 0.5
      manor(-170, -56, 0.4, false)
      manor(170, -56, 0.4, true)
      g.globalAlpha = 1
      const n = Math.ceil(vw / 60) + 1
      for (let i = -n; i <= n; i++) {
        const h = 150 + rnd(i + 40) * 60,
          w = ramp((T - 0.7 - (i + n) * 0.2) / 1.2),
          x = i * 31 + rnd(i + 7) * 12
        stalk(x, h, w)
        // the grain drops as the stalk goes over
        if (w > 0.05 && w < 1)
          for (let k = 0; k < 4; k++) {
            g.fillStyle = '#9a9a9a'
            g.beginPath()
            g.arc(x + k * 9 + w * h * 0.4, -h * (1 - w) * (0.9 - k * 0.12), 2.2, 0, 7)
            g.fill()
          }
      }
    },
    ball(T, vw) {
      // the ballroom, with a banner of each house and every guest in a mask
      for (let x = -150 * Math.ceil(vw / 300); x < vw / 2; x += 150) {
        g.fillStyle = '#e2e2e2'
        g.beginPath()
        g.moveTo(x - 34, -70)
        g.lineTo(x - 34, -220)
        g.arc(x, -220, 34, 3.14, 0)
        g.lineTo(x + 34, -70)
        g.fill()
      }
      banner(-232, -300, false, 1.25)
      banner(186, -300, true, 1.25)
      g.fillStyle = '#000'
      g.fillRect(-1.5, -330, 3, 52)
      for (let i = -2; i <= 2; i++) {
        g.fillRect(i * 17 - 2, -278 + Math.abs(i) * 5, 4, 12)
        g.beginPath()
        g.arc(i * 17, -282 + Math.abs(i) * 5, 5 + Math.sin(t * 5 + i) * 0.8, 0, 7)
        g.fillStyle = '#bdbdbd'
        g.fill()
        g.fillStyle = '#000'
      }
      g.fillRect(-40, -280, 80, 4)
      for (const [x, s] of [
        [-205, 0.86],
        [-128, 0.78],
        [128, 0.78],
        [205, 0.86],
        // more guests where the screen is wide enough to show them
        [-300, 0.8],
        [300, 0.8],
        [-385, 0.86],
        [385, 0.86],
      ]) {
        if (Math.abs(x) > vw / 2 - 30) continue
        g.save()
        g.translate(x, 0)
        g.scale(x < 0 ? s : -s, s)
        g.fillStyle = g.strokeStyle = '#000'
        guestShape(0, false)
        g.fillStyle = '#fff'
        g.fillRect(-13, -176, 26, 8)
        g.restore()
      }
      const sway = Math.sin(t * 1.5)
      figure('lovers', sway * 22, 0.33, sway * 0.05)
      // two hearts, after the drawing of the couple
      for (let i = 0; i < 2; i++) {
        const u = (T * 0.35 + i * 0.5) % 1
        g.save()
        g.translate(sway * 22 + (i ? 34 : -22) + Math.sin(u * 6) * 6, -250 - u * 60)
        g.scale(0.5 + u * 0.4, 0.5 + u * 0.4)
        g.globalAlpha = Math.min(1, (1 - u) * 3)
        g.beginPath()
        g.moveTo(0, 12)
        g.bezierCurveTo(-26, -8, -10, -24, 0, -8)
        g.bezierCurveTo(10, -24, 26, -8, 0, 12)
        g.fillStyle = '#fff'
        g.fill()
        g.strokeStyle = '#000'
        g.lineWidth = 4
        g.stroke()
        g.restore()
      }
    },
    away(T, vw) {
      // outside, later. The ball goes on behind them, and someone is waiting under the tree
      g.fillStyle = '#ededed'
      g.beginPath()
      g.arc(-40, -262, 34, 0, 7)
      g.fill()
      hill(-120, 260, 84, '#e6e6e6')
      g.fillStyle = '#000'
      g.fillRect(124, -236, vw / 2, 236)
      g.beginPath()
      g.moveTo(112, -236)
      g.lineTo(124 + vw / 4, -276)
      g.lineTo(124 + vw / 2 + 20, -236)
      g.fill()
      for (let i = 0; i < 3; i++) {
        g.fillStyle = '#fff'
        g.fillRect(146 + i * 62, -196, 40, 110)
        g.fillStyle = '#000'
        g.save()
        g.translate(166 + i * 62 + Math.sin(t * 1.3 + i * 2) * 7, -86)
        g.scale(0.42, 0.42)
        guestShape(0, false)
        g.restore()
      }
      cypress(-208, 268, 70)
      rabbit(puppet(-128, 0, 1))
      const u = ramp((T - 0.4) / 4.2)
      g.save()
      g.translate(0, -Math.abs(Math.sin(T * 5)) * 3 * (u < 1 ? 1 : 0))
      figure('lovers', 80 - u * 110, 0.3)
      g.restore()
    },
  }
  function filmDraw() {
    const low = H < 480,
      boxH = $('talk').firstElementChild.offsetHeight + 28,
      room = H - boxH - 6,
      // on a short screen the picture is small, so the names under the houses are drawn larger
      big = Math.max(1, (15 * 372) / (19 * room)),
      GH = 46 * big,
      s = Math.max(0.25, Math.min(W / 500, room / (326 + GH))),
      gy = (low ? H : H - boxH) - GH * s,
      vw = W / s,
      T = calm ? 9 : FT
    g.setTransform(DPR * s, 0, 0, DPR * s, (DPR * W) / 2, DPR * gy)
    g.fillStyle = '#fff'
    g.fillRect(-vw / 2, -gy / s, vw, H / s)
    g.lineJoin = g.lineCap = 'round'
    const k = FILM[TK ? TK.i : 0]
    g.save()
    SCENES[k](T, vw)
    g.restore()
    g.globalAlpha = 1
    g.fillStyle = '#000'
    g.fillRect(-vw / 2, 0, vw, (H - gy) / s + 2)
    if (k === 'houses' || k === 'war') {
      nameplate(-150, 'PARLAUPAR', big)
      nameplate(150, 'VENHOLM', big)
    }
    // each picture fades in from white
    if (T < 0.35) {
      g.globalAlpha = 1 - T / 0.35
      g.fillStyle = '#fff'
      g.fillRect(-vw / 2, -gy / s, vw, gy / s)
      g.globalAlpha = 1
    }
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
      air = Math.min(1, ((o.h || 0) - Math.max(0, o.on || 0)) / 45)
    if (o.sit) {
      // astride: the near leg hangs down the saddle to its stirrup
      A[0] = 0.62
      A[1] = -0.2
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
    // the far leg of a rider is on the other side of the animal
    if (o.sit) return limb(hx, hy, A[0], A[1], L, L, w, w * 0.84, 'shoe')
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
    if (o === P && !calm && !o.dead) {
      // he flattens a little as he lands and stretches as he leaves the ground
      const up = Math.max(0, Math.min(1, (o.vy || 0) / JUMP)) * 0.07
      g.scale(1 + squash * 0.14 - up * 0.5, 1 - squash * 0.17 + up)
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
        wearBack(o, go)
        g.fillStyle = g.strokeStyle = '#000'
        limb(192, 308, -sw + 0.05, -sw + 0.35, 112, 100, 46, 36)
        put('torso')
        wearNeck(o, go)
        g.fillStyle = g.strokeStyle = '#000'
        g.save()
        g.translate(0, br)
        spin(142, 268, -lean * 0.7 + (o.hurt > 0 ? -0.25 : 0), () => {
          spin(182, 188, o.ear * 1.3 + Math.sin(t * 1.7) * 0.025, () => put('ear2'))
          spin(155, 184, o.ear + Math.sin(t * 1.7 + 1) * 0.02, () => put('ear1'))
          put('head')
          wearHead(o)
          g.fillStyle = g.strokeStyle = '#000'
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
        // as a boy he carries nothing
        if (o.bare) return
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
  // An animal cut into a body and four legs. ox, oy: the point between its feet. k: its size next to the boar.
  // seat: how high its rider sits. back: how far behind its middle
  const BEAST = {
    boar: {
      ox: 440,
      oy: 760,
      k: 1,
      seat: 52,
      legs: [
        ['bl1', 518, 620, 0],
        ['bl3', 300, 640, 2.6],
        ['bl2', 478, 610, 0.7],
        ['bl4', 228, 620, 3.3],
      ],
    },
    wolf: {
      ox: 700,
      oy: 1240,
      k: 0.62,
      seat: 94,
      back: 30,
      legs: [
        ['wl2', 835, 750, 0],
        ['wl4', 320, 940, 2.6],
        ['wl1', 1050, 800, 0.7],
        ['wl3', 560, 800, 3.3],
      ],
    },
    // a fifth value of 1 puts a leg in front of the body
    deer: {
      ox: 440,
      oy: 1566,
      k: 0.6,
      seat: 78,
      legs: [
        ['dl2', 508, 1150, 0],
        ['dl4', 178, 1100, 2.6],
        ['dl1', 713, 1080, 0.7, 1],
        ['dl3', 318, 1130, 3.3, 1],
      ],
    },
    bear: {
      ox: 740,
      oy: 905,
      k: 0.52,
      seat: 60,
      legs: [
        ['brl2', 800, 640, 0],
        ['brl4', 150, 560, 2.6],
        ['brl1', 1050, 560, 0.7, 1],
        ['brl3', 480, 640, 3.3, 1],
      ],
    },
    ram: {
      ox: 560,
      oy: 1295,
      k: 0.5,
      seat: 60,
      legs: [
        ['rl2', 872, 890, 0],
        ['rl4', 168, 890, 2.6],
        ['rl1', 730, 905, 0.7, 1],
        ['rl3', 405, 890, 3.3, 1],
      ],
    },
  }
  function beetleArt(x, y, s, tilt, hum) {
    g.save()
    g.translate(x, y)
    g.rotate(tilt)
    g.scale(s, s)
    if (hum) {
      // wings, a blur either side
      g.fillStyle = 'rgba(0,0,0,.18)'
      for (const d of [-1, 1]) {
        g.beginPath()
        g.ellipse(d * 330, 150 + Math.sin(t * 60) * 40, 330, 110, d * 0.35, 0, 7)
        g.fill()
      }
    }
    g.translate(-443, -700)
    put('beetle')
    g.restore()
  }
  function falconArt(x, y, s, dir) {
    g.save()
    g.translate(x, y)
    g.scale(dir * s, s)
    g.translate(-700, -1273)
    put('falcon')
    g.restore()
  }
  function beast(kind, x, y, dir, s, q, amp, tilt, lie) {
    const b = BEAST[kind]
    g.save()
    g.translate(x, y)
    g.scale(dir * s * b.k, s * b.k)
    g.rotate(tilt)
    g.translate(-b.ox, -b.oy)
    const leg = ([k, x, y, o]) => spin(x, y, Math.sin(q + o) * amp, () => put(k))
    if (!lie) b.legs.filter(l => !l[4]).forEach(leg)
    put(kind)
    if (!lie) b.legs.filter(l => l[4]).forEach(leg)
    g.restore()
  }
  // The crow: body, one wing that beats, and a head that nods. tilt leans it forward to fly.
  function crowArt(x, y, dir, s, flap, tilt) {
    g.save()
    g.translate(x, y)
    g.scale(dir * s, s)
    g.rotate(tilt)
    g.translate(-640, -560)
    put('crow')
    spin(880, 215, Math.sin(t * 3) * 0.04, () => put('crowhead'))
    spin(760, 300, flap, () => put('crowwing'))
    g.restore()
  }
  // Diane: everything above the hem of her dress is one piece. Her legs are drawn like Joey's.
  function dianeArt(o) {
    stand(o, 0.225, 170, 853, () => {
      g.save()
      legs(o, 182, 606, 22, 121, 46, 853)
      const go = Math.min(1, Math.abs(o.v) / 70)
      spin(176, 600, go * 0.05 + Math.sin(t * 2.2) * 0.006, () => put('dtop'))
      g.restore()
    })
  }
  function dotArt(o) {
    stand(o, 0.256, 185, 750, () => {
      g.save()
      legs(o, 185, 496, 20, 124, 40, 750)
      const go = Math.min(1, Math.abs(o.v) / 70)
      spin(
        185,
        480,
        go * 0.05 + Math.sin(t * 2.2) * 0.006 - Math.min(1, (o.aim || 0) * 4) * 0.28,
        () => put('dottop')
      )
      g.restore()
    })
  }
  const hero = o =>
    (mode !== 'play' && mode !== 'room') || who === 'joey'
      ? rabbit(o)
      : who === 'diane'
        ? dianeArt(o)
        : dotArt(o)
  function octoArt(x, y, s, dir = 1) {
    g.save()
    g.translate(x, y)
    g.rotate(Math.sin(t * 2.3) * 0.05)
    g.scale(dir * s, s)
    g.translate(-658, -627)
    put('octopus')
    g.restore()
  }
  function keyArt(x, y, c = '#000', o = '#fff') {
    g.save()
    g.translate(x, y)
    g.lineWidth = 9
    g.lineCap = 'round'
    for (const [col, w] of [
      [o, 9],
      [c, 4.5],
    ]) {
      g.strokeStyle = col
      g.lineWidth = w
      g.beginPath()
      g.arc(0, 0, 7, 0, 7)
      g.moveTo(0, 7)
      g.lineTo(0, 30)
      g.moveTo(0, 22)
      g.lineTo(8, 22)
      g.moveTo(0, 29)
      g.lineTo(8, 29)
      g.stroke()
    }
    g.restore()
  }
  function boarArt() {
    const q = B.go * 17
    beast(
      'boar',
      B.x,
      -Math.abs(Math.sin(q * 0.5)) * 20,
      B.dir,
      0.33,
      q,
      0.62,
      Math.sin(q * 0.5) * 0.07
    )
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
    if (k === 'guest') return guestArt((a + b) / 2, n)
    if (k === 'statue') return statueArt(a, b, n)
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
      if (!L && LV.rooms && LV.rooms[n] && !shut[n]) {
        // a door standing open: its white edge and handle show inside the dark
        g.fill()
        g.fillStyle = '#fff'
        g.beginPath()
        g.moveTo(b - 10, -4)
        g.lineTo(b - 10, -176)
        g.lineTo(b - 34, -150)
        g.lineTo(b - 34, -4)
        g.fill()
        g.fillStyle = '#000'
        g.beginPath()
        g.arc(b - 27, -84, 4, 0, 7)
        g.fill()
        return
      }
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
    const my = -Math.min(vh * 0.72, 440)
    // the moon in a pale ring, and long clouds that drift across it
    g.fillStyle = '#f6f6f6'
    g.beginPath()
    g.arc(vw * 0.74, my, 74, 0, 7)
    g.fill()
    g.fillStyle = '#e9e9e9'
    g.beginPath()
    g.arc(vw * 0.74, my, 46, 0, 7)
    g.fill()
    g.fillStyle = '#f1f1f1'
    const span = vw + 520
    for (let i = 0; i < 6; i++) {
      const w = 170 + rnd(i * 7.3) * 190,
        x = ((((i * 331 - cam * 0.03 - (calm ? 0 : t * (4 + i))) % span) + span) % span) - 260,
        y = my + (rnd(i * 3.9) - 0.45) * Math.min(220, vh * 0.3)
      for (const [dx, dy, k] of [
        [0, 0, 1],
        [-0.22, 7, 0.62],
        [0.27, 6, 0.5],
      ]) {
        g.beginPath()
        g.ellipse(x + dx * w, y + dy, (w / 2) * k, 7 * k + 2, 0, 0, 7)
        g.fill()
      }
    }
    for (const [p, c, h, l] of [
      [0.05, '#f0f0f0', 235, 910],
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
      if (p < 0.1) continue
      const st = p < 0.2 ? 173 : 260
      for (let i = Math.floor(o / st) - 1; i * st - o < vw + 60; i++) {
        const x = i * st - o + rnd(i + p * 99) * 80
        g.save()
        g.translate(x, y(x) + 8)
        cypress(0, (p < 0.2 ? 52 : 92) * (0.7 + rnd(i) * 0.6), p < 0.2 ? 11 : 20)
        g.restore()
      }
      if (p > 0.1 && p < 0.2) {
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
    const x = LV.lady,
      e = eye && mode === 'play' ? eyeAt() : null,
      // how long since she last turned, and which way she faces: 1 looks down the road
      u = e ? (e.on ? EYE.on : EYE.off) - e.left : 9,
      k = Math.min(1, u / 0.22) * 2 - 1,
      face = e ? (e.on ? k : -k) : 1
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
    if (e) {
      // her light on the road. Dashed while she watches it, as a guard's sight is
      g.save()
      g.fillStyle = g.strokeStyle = '#000'
      g.globalAlpha = e.on ? 0.13 : 0.03
      g.fillRect(e.a, -6, e.b - e.a, 6)
      if (e.on) {
        g.beginPath()
        g.moveTo(x - 28, -168)
        g.lineTo(e.a, 0)
        g.lineTo(e.b, 0)
        g.fill()
        g.globalAlpha = eye.cd ? 0.9 : 0.5
        g.lineWidth = 2
        g.setLineDash([3, 9])
        for (let i = 0; i <= 3; i++) {
          g.beginPath()
          g.moveTo(x - 28, -168)
          g.lineTo(e.a + ((e.b - e.a) * i) / 3, 0)
          g.stroke()
        }
      }
      g.restore()
    }
    g.save()
    g.translate(x - 20, 0)
    g.rotate(Math.sin(t * 0.9) * 0.012)
    g.scale(0.36 * (face || 0.01), 0.36)
    g.drawImage(IMG.lady, -170, -562)
    g.restore()
    if (e) {
      // the eye above her fills before she turns back to the road
      const fill = e.on ? 1 : Math.max(0, 1 - e.left / 0.9),
        ex = x - 20,
        ey = -236
      g.save()
      g.fillStyle = '#fff'
      g.strokeStyle = '#000'
      g.lineWidth = 2.5
      g.beginPath()
      g.ellipse(ex, ey, 20, 12, 0, 0, 7)
      g.fill()
      g.save()
      g.clip()
      g.fillStyle = '#000'
      g.fillRect(ex - 20, ey + 12 - 24 * fill, 40, 24)
      g.restore()
      g.stroke()
      g.fillStyle = '#fff'
      g.beginPath()
      g.arc(ex, ey, 4, 0, 7)
      g.fill()
      g.stroke()
      g.restore()
    }
  }
  // the inside of a room: one lit box, the way out on the left
  function roomDraw() {
    const base = H - (H < 480 ? 66 : H < W ? 104 : Math.max(112, H * 0.2)),
      vw = W / S,
      gy = base / S
    g.setTransform(DPR * S, 0, 0, DPR * S, 0, 0)
    g.fillStyle = '#fff'
    g.fillRect(0, 0, vw, H / S)
    // a narrow phone shows the whole room, a little smaller
    const fit = Math.min(1, (vw - 16) / 560)
    g.translate(Math.max(8, (vw - 560 * fit) / 2), gy)
    g.scale(fit, fit)
    g.fillStyle = '#e6e6e6'
    g.fillRect(0, -340, 560, 340)
    // wall boards and a window with the moon in it
    g.fillStyle = '#d2d2d2'
    for (let i = 1; i < 8; i++) g.fillRect(i * 70 - 1, -340, 2, 340)
    g.fillRect(0, -70, 560, 4)
    g.fillStyle = '#fff'
    g.fillRect(250, -290, 110, 130)
    g.fillStyle = '#d2d2d2'
    g.beginPath()
    g.arc(322, -244, 20, 0, 7)
    g.fill()
    g.strokeStyle = '#000'
    g.lineWidth = 4
    g.strokeRect(250, -290, 110, 130)
    g.beginPath()
    g.moveTo(305, -290)
    g.lineTo(305, -160)
    g.moveTo(250, -225)
    g.lineTo(360, -225)
    g.stroke()
    g.lineWidth = 6
    g.strokeRect(0, -340, 560, 340)
    // the way out
    g.fillStyle = '#000'
    g.fillRect(0, -230, 56, 230)
    g.fillStyle = '#fff'
    g.beginPath()
    g.moveTo(22, -112)
    g.lineTo(38, -126)
    g.lineTo(38, -98)
    g.fill()
    const table = x => {
      g.fillStyle = '#000'
      g.fillRect(x - 52, -82, 104, 9)
      g.fillRect(x - 44, -74, 8, 74)
      g.fillRect(x + 36, -74, 8, 74)
    }
    const purse = x => {
      g.fillStyle = '#000'
      g.beginPath()
      g.ellipse(x, -100, 19, 18, 0, 0, 7)
      g.fill()
      g.fillRect(x - 9, -126, 18, 10)
      g.fillStyle = '#fff'
      g.fillRect(x - 10, -118, 20, 3)
      g.beginPath()
      g.arc(x, -100, 6, 0, 7)
      g.fill()
    }
    if (RM.kind === 'guest') {
      const i = guestPic(RM.i)
      g.save()
      g.translate(400, 0)
      if (RM.met) g.rotate(0.05)
      if (i) g.drawImage(i, -68, -227, 194, 230)
      else {
        g.fillStyle = g.strokeStyle = '#000'
        guestShape(0, RM.met)
      }
      g.restore()
    }
    if (RM.pay) {
      const x = RM.kind === 'guard' ? 450 : 400
      table(x)
      if (!RM.got) purse(x)
    } else if (RM.kind === 'none') table(400)
    if (RM.kind === 'guard') {
      // asleep on his feet against the wall. He straightens when he stirs
      const u = RM.t % STIR.all,
        stir = u > STIR.calm,
        fill = stir ? 1 : Math.max(0, 1 - (STIR.calm - u) / 0.7)
      g.save()
      g.translate(290, 0)
      g.rotate(stir ? 0 : 0.09)
      g.translate(-290, 0)
      guardArt(RM.man || (RM.man = guard(290, 290, 290)))
      g.restore()
      g.save()
      g.fillStyle = '#fff'
      g.strokeStyle = '#000'
      g.lineWidth = 2.5
      g.beginPath()
      g.ellipse(290, -226, 20, 12, 0, 0, 7)
      g.fill()
      g.save()
      g.clip()
      g.fillStyle = '#000'
      g.fillRect(270, -214 - 24 * fill, 40, 24)
      g.restore()
      g.stroke()
      g.restore()
      if (!stir) {
        g.fillStyle = '#000'
        g.font = '800 22px "Alegreya Sans",sans-serif'
        for (let i = 0; i < 3; i++) g.fillText('z', 318 + i * 16, -244 - i * 16 - ((RM.t * 14) % 8))
      }
    }
    hero(P)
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
    g.textAlign = 'left'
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
  // a hook too high to reach, with a key on it
  function hook(k) {
    g.fillStyle = '#000'
    g.fillRect(k.x + 34, k.y - 40, 9, -k.y + 40)
    g.fillRect(k.x - 4, k.y - 40, 44, 8)
    g.fillRect(k.x - 4, k.y - 40, 5, 26)
    if (!k.got) keyArt(k.x - 1, k.y - 4 + Math.sin(t * 2 + k.x) * 1.5)
  }
  // a locked gate of iron bars. A guard can see through it and a bullet passes it
  function barsArt(w) {
    g.fillStyle = '#000'
    g.save()
    g.translate(w.x, 0)
    if (!w.up) g.transform(0.3, -0.12, 0, 1, 0, 0)
    for (let i = -2; i <= 2; i++) g.fillRect(i * 13 - 3, -330, 6, 330)
    g.fillRect(-34, -334, 68, 9)
    g.fillRect(-34, -170, 68, 7)
    g.fillRect(-34, -12, 68, 9)
    if (w.up) {
      g.fillStyle = '#fff'
      g.strokeStyle = '#000'
      g.lineWidth = 3
      g.fillRect(-13, -160, 26, 24)
      g.strokeRect(-13, -160, 26, 24)
      g.beginPath()
      g.arc(0, -160, 8, 3.14, 0)
      g.stroke()
    }
    g.restore()
    g.fillRect(w.x - 40, -350, 12, 350)
  }
  // the bricked-up tower. Its doorway is the last wall of the level
  function tower(w) {
    const x = w.x
    g.fillStyle = '#fff'
    g.strokeStyle = '#000'
    g.lineWidth = 4
    g.fillRect(x - 70, -640, 330, 640)
    g.strokeRect(x - 70, -640, 330, 640)
    g.fillStyle = '#000'
    g.beginPath()
    g.moveTo(x - 100, -640)
    g.lineTo(x + 95, -860)
    g.lineTo(x + 290, -640)
    g.fill()
    for (const [wx, wy] of [
      [x + 10, -520],
      [x + 150, -420],
    ]) {
      g.beginPath()
      g.moveTo(wx, wy)
      g.lineTo(wx, wy - 50)
      g.arc(wx + 18, wy - 50, 18, 3.14, 0)
      g.lineTo(wx + 36, wy)
      g.fill()
    }
    // the doorway: black once it is open, brick while it is shut
    g.beginPath()
    g.moveTo(x - 30, 0)
    g.lineTo(x - 30, -230)
    g.arc(x + 60, -230, 90, 3.14, 0)
    g.lineTo(x + 150, 0)
    g.fill()
    if (w.up) {
      g.save()
      g.beginPath()
      g.moveTo(x - 24, 0)
      g.lineTo(x - 24, -230)
      g.arc(x + 60, -230, 84, 3.14, 0)
      g.lineTo(x + 144, 0)
      g.clip()
      g.fillStyle = '#fff'
      g.fillRect(x - 30, -330, 190, 330)
      g.lineWidth = 2
      g.beginPath()
      for (let y = -312, i = 0; y < 0; y += 24, i++) {
        g.moveTo(x - 30, y)
        g.lineTo(x + 150, y)
        for (let q = x - 30 + (i % 2 ? 20 : 48); q < x + 150; q += 56) {
          g.moveTo(q, y)
          g.lineTo(q, y + 24)
        }
      }
      g.stroke()
      g.restore()
    }
  }
  function cage(x, open, kind = 'boar') {
    const w = 150
    if (!open || 1)
      beast(
        kind,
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
  // a building he cannot walk through. Its roof is a place to run
  function roofArt([a, b, h]) {
    g.fillStyle = '#fff'
    g.strokeStyle = '#000'
    g.lineWidth = 3
    g.fillRect(a - 20, -h, b - a + 40, h)
    g.strokeRect(a - 20, -h, b - a + 40, h)
    g.fillStyle = '#000'
    g.fillRect(a - 34, -h - 10, b - a + 68, 10)
    for (let x = a + 40; x < b - 30; x += 150) {
      g.fillRect(x, -h + 46, 22, 46)
      g.strokeRect(x - 30, -70, 82, 70)
      g.beginPath()
      g.moveTo(x - 30, -70)
      g.lineTo(x + 52, 0)
      g.moveTo(x + 52, -70)
      g.lineTo(x - 30, 0)
      g.stroke()
    }
  }
  function cartArt(c) {
    const x = c.x,
      w = c.w
    g.fillStyle = '#000'
    g.beginPath()
    g.moveTo(x, -34)
    g.lineTo(x, -150)
    g.quadraticCurveTo(x + w / 2, -250, x + w, -150)
    g.lineTo(x + w, -34)
    g.fill()
    g.fillRect(x - 46, -52, 50, 7)
    for (const q of [x + 30, x + w - 30]) {
      g.beginPath()
      g.arc(q, -24, 24, 0, 7)
      g.fill()
      g.fillStyle = '#fff'
      g.beginPath()
      g.arc(q, -24, 8, 0, 7)
      g.fill()
      g.fillStyle = '#000'
    }
    // the rail it runs on
    g.fillRect(x, -3, c.max + w - x, 3)
    g.fillRect(c.max + w, -22, 6, 22)
  }
  // the vault door: a white slab with a wheel, and four levers beside it
  function vaultArt(w) {
    const x = w.x,
      up = w.up ? 0 : 250
    g.fillStyle = '#000'
    g.fillRect(x - 48, -330, 96, 22)
    g.fillStyle = '#fff'
    g.strokeStyle = '#000'
    g.lineWidth = 4
    g.fillRect(x - 35, -308 - up, 70, 308)
    g.strokeRect(x - 35, -308 - up, 70, 308)
    g.lineWidth = 3
    g.beginPath()
    g.arc(x, -160 - up, 24, 0, 7)
    for (let i = 0; i < 6; i++) {
      g.moveTo(x, -160 - up)
      g.lineTo(x + Math.cos(i * 1.047 + t) * 24, -160 - up + Math.sin(i * 1.047 + t) * 24)
    }
    g.stroke()
    for (let i = 0; i < 4; i++) {
      const y = -60 - i * 58
      g.fillStyle = '#000'
      g.fillRect(x - 78, y - 5, 26, 10)
      g.lineWidth = 6
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(x - 72, y)
      g.lineTo(x - 96, y + (w.up ? -22 : 22))
      g.stroke()
    }
  }
  // a gate of iron bars with spikes. Open, it hangs above head height
  function heavyArt(w) {
    const x = w.x,
      up = w.up ? 0 : 215
    g.fillStyle = '#000'
    g.fillRect(x - 30, -340, 60, 26)
    for (let i = -2; i <= 2; i++) {
      const q = x + i * 11
      g.fillRect(q - 3, -320 - up * 0.2, 6, 305 - up * 0.8)
      g.beginPath()
      g.moveTo(q - 3, -15 - up)
      g.lineTo(q, -up)
      g.lineTo(q + 3, -15 - up)
      g.fill()
    }
    for (const y of [-250, -150, -60]) if (y - up > -330) g.fillRect(x - 27, y - up, 54, 7)
  }
  // the water tank on the roof, with the octopus in it
  function tankArt(x, h, free) {
    g.save()
    g.translate(x, -h)
    g.fillStyle = '#000'
    for (const q of [-52, 46]) g.fillRect(q, -46, 6, 46)
    if (free) octoArt(-8, -168 + Math.sin(t * 2) * 3, 0.085)
    else {
      g.fillStyle = '#fff'
      g.beginPath()
      g.arc(-14, -152, 6, 0, 7)
      g.arc(10, -152, 6, 0, 7)
      g.fill()
    }
    g.fillStyle = '#fff'
    g.strokeStyle = '#000'
    g.lineWidth = 3
    g.fillRect(-62, -150, 124, 106)
    g.strokeRect(-62, -150, 124, 106)
    g.fillStyle = '#000'
    g.fillRect(-68, -152, 136, 8)
    g.fillRect(-62, -100, 124, 4)
    if (!free) {
      g.beginPath()
      g.arc(-14, -160, 5, 0, 7)
      g.arc(10, -160, 5, 0, 7)
      g.fill()
    }
    g.restore()
  }
  // the ledger on its stand, with sacks of wheat stacked behind
  function ledgerArt(x) {
    g.strokeStyle = '#000'
    g.fillStyle = '#fff'
    g.lineWidth = 3
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 5 - r; i++) {
        g.beginPath()
        g.ellipse(x - 300 + i * 62 + r * 31, -22 - r * 40, 34, 22, 0, 0, 7)
        g.fill()
        g.stroke()
      }
    g.fillStyle = '#000'
    g.fillRect(x - 4, -96, 8, 96)
    g.fillRect(x - 26, -6, 52, 6)
    g.fillStyle = '#fff'
    g.beginPath()
    g.moveTo(x - 36, -100)
    g.lineTo(x, -92)
    g.lineTo(x + 36, -100)
    g.lineTo(x + 36, -124)
    g.lineTo(x, -116)
    g.lineTo(x - 36, -124)
    g.closePath()
    g.fill()
    g.stroke()
    g.beginPath()
    g.moveTo(x, -92)
    g.lineTo(x, -116)
    g.stroke()
  }
  // the octopus or the bear at work on a door
  function helpArt() {
    const w = Hp.wall,
      work = Hp.st === 'work'
    if (Hp.k === 'pangolin') return petArt('pangolin', Hp.x, 0, 0.075, 1)
    if (Hp.k === 'beetle') {
      // it flies to the chain and chews
      const u = Math.min(1, (Hp.x - Hp.from) / Math.max(1, w.x - Hp.from)),
        y = Hp.st === 'go' ? -150 - u * 150 + Math.sin(Hp.go * 7) * 8 : -300
      beetleArt(Hp.x, y, 0.07, Hp.st === 'go' ? 0.5 : Math.sin(Hp.t * 40) * 0.12, Hp.st !== 'work')
      return
    }
    if (Hp.k === 'ram') {
      const q = Hp.go * 13,
        run = Hp.st === 'go'
      beast(
        'ram',
        Hp.x,
        run ? -Math.abs(Math.sin(q * 0.5)) * 10 : 0,
        1,
        0.33,
        q,
        run ? 0.32 : 0,
        run ? 0.1 : 0
      )
      return
    }
    if (Hp.k === 'bear') {
      const q = Hp.go * 9
      beast(
        'bear',
        Hp.x,
        Hp.st === 'go' ? -Math.abs(Math.sin(q * 0.5)) * 8 : 0,
        1,
        0.33,
        q,
        Hp.st === 'go' ? 0.22 : 0,
        Hp.st === 'go' ? Math.sin(q * 0.5) * 0.03 : -0.2 - (work ? Math.sin(Hp.t * 30) * 0.01 : 0)
      )
      return
    }
    if (Hp.st !== 'go') {
      // an arm to each lever
      g.lineCap = 'round'
      for (let i = 0; i < 4; i++) {
        const y = -60 - i * 58,
          pull = work ? Math.min(1, Hp.t / 1.5) : 1
        for (const [c, lw] of [
          ['#f594c1', 13],
          ['#bd35bd', 8],
        ]) {
          g.strokeStyle = c
          g.lineWidth = lw
          g.beginPath()
          g.moveTo(Hp.x, -70)
          g.quadraticCurveTo(
            (Hp.x + w.x - 96) / 2,
            y - 50 + Math.sin(t * 5 + i) * 8,
            w.x - 96,
            y - 22 + pull * 44
          )
          g.stroke()
        }
      }
    }
    octoArt(Hp.x, -66 + Math.sin(Hp.go * 9) * 5, 0.105)
  }
  // A masked guest at the ball. Every one of them wears long ears. Only the shadow tells.
  function guestShape(fox, told) {
    const sway = Math.sin(t * 1.4) * 3
    g.beginPath()
    // gown
    g.moveTo(-58, 0)
    g.quadraticCurveTo(-50, -70, -16, -112)
    g.lineTo(-20, -150)
    g.lineTo(20, -150)
    g.lineTo(16, -112)
    g.quadraticCurveTo(50, -70, 58, 0)
    g.fill()
    // head
    g.beginPath()
    g.arc(sway * 0.3, -168, 19, 0, 7)
    g.fill()
    if (fox === 2) {
      // a shadow does not wear a mask: short pointed ears and a brush
      for (const d of [-1, 1]) {
        g.beginPath()
        g.moveTo(d * 4, -180)
        g.lineTo(d * 20, -208)
        g.lineTo(d * 20, -172)
        g.fill()
      }
      g.beginPath()
      g.moveTo(40, -30)
      g.quadraticCurveTo(110, -40, 96, -104)
      g.quadraticCurveTo(70, -60, 36, -60)
      g.fill()
    } else
      for (const d of [-1, 1]) {
        g.beginPath()
        g.ellipse(d * 9 + sway * 0.4, -214, 6.5, 32, d * 0.14, 0, 7)
        g.fill()
      }
    // arms: a fan held up, or a finger pointed at him
    g.lineWidth = 9
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(-16, -140)
    g.lineTo(-40, -104)
    if (told) {
      g.moveTo(16, -140)
      g.lineTo(62, -158)
    } else {
      g.moveTo(16, -140)
      g.lineTo(38, -112 + sway)
    }
    g.stroke()
  }
  // The owner's drawn guests, each with her shadow in the picture. Four rabbits take turns
  const GUESTS = ['plain', 'fan', 'stick', 'glass']
  function guestPic(n) {
    const k = 'guest-' + ((LV.foxes || []).includes(n) ? 'fox' : GUESTS[n % 4]),
      i = IMG[k] || (IMG[k] = Object.assign(new Image(), { src: IMGDIR + k + '.png' }))
    return i.complete && i.naturalWidth ? i : null
  }
  function guestArt(x, n) {
    const fox = LV.foxes.includes(n),
      told = LV.told.includes(n),
      i = guestPic(n)
    if (i) {
      // 540 by 640 in the file, her feet at 190, 630. Drawn 180 tall, ears and all: Joey's height. Found out, she leans away from him
      g.save()
      g.translate(x, 0)
      if (told) g.rotate(0.06)
      g.drawImage(i, -68, -227, 194, 230)
      g.restore()
      return
    }
    g.save()
    g.translate(x, 0)
    g.fillStyle = g.strokeStyle = '#000'
    guestShape(0, told)
    // the mask
    g.fillStyle = '#fff'
    g.fillRect(-13, -176, 26, 8)
    if (told && fox) {
      // found out: her ears have slipped
      g.fillStyle = '#000'
      g.beginPath()
      g.moveTo(-6, -182)
      g.lineTo(-22, -206)
      g.lineTo(-20, -172)
      g.fill()
    }
    g.restore()
  }
  // The ballroom: a long white wall with tall windows, lamps, and every guest's shadow on it.
  function hallArt([a, b], on) {
    g.fillStyle = '#fff'
    g.strokeStyle = '#000'
    g.lineWidth = 3
    g.fillRect(a, -470, b - a, 470)
    g.fillStyle = '#000'
    g.fillRect(a - 16, -486, b - a + 32, 18)
    g.fillRect(a - 8, -470, 8, 190)
    g.fillRect(b, -470, 8, 190)
    for (let x = a + 150; x < b - 100; x += 300) {
      if (!on(x - 80, x + 240)) continue
      if (LV.frames) {
        // a painting in a heavy frame, and a smaller one beside it
        g.fillStyle = '#000'
        g.fillRect(x - 60, -420, 120, 150)
        g.fillStyle = '#fff'
        g.fillRect(x - 48, -408, 96, 126)
        g.fillStyle = '#000'
        g.beginPath()
        g.arc(x, -350, 20, 0, 7)
        g.fill()
        g.fillRect(x - 30, -330, 60, 48)
        g.strokeRect(x + 110, -400, 80, 60)
        g.beginPath()
        g.moveTo(x + 110, -340)
        g.lineTo(x + 140, -375)
        g.lineTo(x + 160, -355)
        g.lineTo(x + 175, -370)
        g.lineTo(x + 190, -340)
        g.fill()
        continue
      }
      // a tall window
      g.beginPath()
      g.moveTo(x - 34, -250)
      g.lineTo(x - 34, -390)
      g.arc(x, -390, 34, Math.PI, 0)
      g.lineTo(x + 34, -250)
      g.closePath()
      g.stroke()
      g.beginPath()
      g.moveTo(x, -424)
      g.lineTo(x, -250)
      g.moveTo(x - 34, -330)
      g.lineTo(x + 34, -330)
      g.stroke()
      // a hanging lamp between windows
      const lx = x + 150
      g.fillRect(lx - 1, -470, 2, 34)
      g.beginPath()
      g.arc(lx, -426, 10, 0, 7)
      g.fill()
      for (let i = 0; i < 8; i++) {
        const q = (i / 8) * 6.283
        g.beginPath()
        g.moveTo(lx + Math.cos(q) * 16, -426 + Math.sin(q) * 16)
        g.lineTo(lx + Math.cos(q) * 24, -426 + Math.sin(q) * 24)
        g.stroke()
      }
    }
    // shadows, thrown up the wall behind each guest
    ZONES.forEach((z, n) => {
      if (z[2] !== 'guest' || !LV.foxes || !on(z[0] - 100, z[1] + 200) || guestPic(n)) return
      g.save()
      g.translate((z[0] + z[1]) / 2 + 74, -18)
      g.scale(1.28, 1.28)
      g.fillStyle = g.strokeStyle = '#c4c4c4'
      guestShape(LV.foxes.includes(n) ? 2 : 0, LV.told.includes(n))
      g.restore()
    })
  }
  // an animal that is one picture: [image, x of its middle, y of its feet]. They all face left
  const PET = {
    pangolin: [560, 745],
    owl: [665, 1700],
    lynx: [630, 1225],
    foxc: [560, 1265],
  }
  function petArt(k, x, y, s, dir) {
    g.save()
    g.translate(x, y)
    g.scale(-dir * s, s)
    g.translate(-PET[k][0], -PET[k][1])
    put(k)
    g.restore()
  }
  // whichever animal is helping him just now
  function aidArt() {
    const k = aid.k,
      bob = Math.sin(t * 9) * 3
    if (k === 'pangolin') petArt(k, P.x + P.dir * 66, 0, 0.075, P.dir)
    if (k === 'lynx') petArt(k, P.x - P.dir * 105, -P.h * 0.8 + (P.h ? 0 : bob * 0.4), 0.105, P.dir)
    if (k === 'owl') petArt(k, P.x - P.dir * 30, -318 - P.h + bob, 0.045, P.dir)
    if (k === 'falcon') falconArt(aid.x + aid.dir * 120, -400 + bob * 2, 0.085, aid.dir)
  }
  // the owl's gift: which way a guard turns next, and how soon
  function turnArt(e) {
    if (e.dead || e.st !== 'patrol') return
    const d = e.wait > 0 ? (e.x > (e.a + e.b) / 2 ? -1 : 1) : -e.dir,
      left = e.wait > 0 ? e.wait : (e.dir > 0 ? e.b - e.x : e.x - e.a) / 72 + 1.5,
      y = -272
    g.save()
    g.translate(e.x, y)
    g.fillStyle = '#000'
    g.strokeStyle = '#fff'
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(d * 26, 0)
    g.lineTo(d * 6, -13)
    g.lineTo(d * 6, -5)
    g.lineTo(-d * 20, -5)
    g.lineTo(-d * 20, 5)
    g.lineTo(d * 6, 5)
    g.lineTo(d * 6, 13)
    g.closePath()
    g.stroke()
    g.fill()
    g.font = '800 20px "Alegreya Sans",sans-serif'
    g.textAlign = 'center'
    g.strokeText(Math.ceil(left), 0, -20)
    g.fillText(Math.ceil(left), 0, -20)
    g.restore()
  }
  // the falcon's gift: every guard beyond the screen, pinned to the edge he is past
  function scoutArt(vw) {
    for (const side of [-1, 1]) {
      const far = G.filter(
        e =>
          !e.dead && (side < 0 ? e.x < cam - 20 : e.x > cam + vw + 20) && Math.abs(e.x - P.x) < 2400
      ).sort((a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x))
      far.slice(0, 4).forEach((e, i) => {
        const x = side < 0 ? 30 : vw - 30,
          y = -120 - i * 58,
          r = 22 - i * 2
        g.save()
        g.translate(x, y)
        g.fillStyle = '#000'
        g.strokeStyle = '#fff'
        g.lineWidth = 3
        g.beginPath()
        g.arc(0, 0, r, 0, 7)
        g.fill()
        g.stroke()
        // a top hat, and an arrow for the way he faces
        g.fillStyle = '#fff'
        g.fillRect(-7, -12, 14, 11)
        g.fillRect(-11, -2, 22, 3)
        g.beginPath()
        g.moveTo(e.dir * 13, 9)
        g.lineTo(e.dir * 3, 3)
        g.lineTo(e.dir * 3, 15)
        g.fill()
        g.fillRect(-e.dir * 9, 7, 12, 4)
        g.restore()
      })
    }
  }
  // a black bust on a plinth
  function statueArt(a, b, n) {
    const x = (a + b) / 2,
      w = b - a
    g.fillStyle = '#000'
    g.fillRect(a, -96, w, 96)
    g.fillRect(a - 8, -108, w + 16, 14)
    g.fillRect(a - 8, -12, w + 16, 12)
    g.beginPath()
    g.moveTo(x - 50, -106)
    g.quadraticCurveTo(x - 52, -160, x - 16, -172)
    g.lineTo(x - 14, -190)
    g.arc(x, -212, 26, 2.2, 0.94)
    g.lineTo(x + 16, -172)
    g.quadraticCurveTo(x + 52, -160, x + 50, -106)
    g.fill()
    if (n % 2) {
      // every other one wears a helmet with a plume
      g.beginPath()
      g.moveTo(x - 6, -236)
      g.quadraticCurveTo(x + 30, -290, x + 44, -238)
      g.quadraticCurveTo(x + 22, -256, x + 6, -234)
      g.fill()
    } else {
      // the rest have long ears, like everyone at her ball
      for (const d of [-1, 1]) {
        g.beginPath()
        g.ellipse(x + d * 12, -262, 8, 30, d * 0.16, 0, 7)
        g.fill()
      }
    }
  }
  // a doorway covered by two spring guns. The pangolin rolls into it and takes the fire
  function gunsArt(w) {
    const x = w.x
    g.fillStyle = '#000'
    g.fillRect(x - 46, -300, 14, 300)
    g.fillRect(x + 32, -300, 14, 300)
    g.fillRect(x - 60, -318, 120, 20)
    for (const y of [-200, -110]) {
      g.fillRect(x + 20, y - 7, 14, 14)
      g.fillRect(x - 6, y - 3, 28, 6)
    }
    if (w.up) {
      // the lines of fire
      g.strokeStyle = '#000'
      g.lineWidth = 3
      g.setLineDash([10, 12])
      g.lineDashOffset = t * 160
      for (const y of [-200, -110, -30]) {
        g.beginPath()
        g.moveTo(x + 30, y)
        g.lineTo(x - 180, y)
        g.stroke()
      }
      g.setLineDash([])
    } else petArt('pangolin', x - 4, 0, 0.07, 1)
  }
  // the wagon with the cage on its back
  function wagonArt(x, free) {
    const roll = x / 46
    g.fillStyle = '#000'
    g.strokeStyle = '#000'
    g.lineWidth = 6
    g.fillRect(x - 130, -78, 260, 16)
    g.beginPath()
    g.moveTo(x + 130, -70)
    g.lineTo(x + 215, -44)
    g.stroke()
    // the cage
    g.fillRect(x - 100, -250, 200, 12)
    for (let i = 0; i <= 8; i++) if (!free || i > 3) g.fillRect(x - 100 + i * 24.2, -250, 6, 176)
    if (!free) petArt('pangolin', x, -78, 0.085, -1)
    for (const d of [-78, 78]) {
      g.fillStyle = '#000'
      g.beginPath()
      g.arc(x + d, -40, 40, 0, 7)
      g.fill()
      g.fillStyle = '#fff'
      g.beginPath()
      g.arc(x + d, -40, 27, 0, 7)
      g.fill()
      g.lineWidth = 5
      for (let i = 0; i < 4; i++) {
        const a = roll + (i * Math.PI) / 4
        g.beginPath()
        g.moveTo(x + d + Math.cos(a) * 30, -40 + Math.sin(a) * 30)
        g.lineTo(x + d - Math.cos(a) * 30, -40 - Math.sin(a) * 30)
        g.stroke()
      }
    }
  }
  // the countess at the end of her gallery. Her shadow on the wall is a fox
  function throneArt(x) {
    const off = TK && TK.ears
    g.save()
    g.globalAlpha = 0.3
    g.translate(x + 150 + Math.sin(t * 0.9) * 2, -2)
    g.transform(1, 0, -0.1, 1, 0, 0)
    g.drawImage(IMG.fox, -150, -360, 300, 360)
    g.restore()
    g.save()
    g.translate(x, 0)
    g.rotate(Math.sin(t * 0.9) * 0.012)
    g.scale(0.36, 0.36)
    g.drawImage(IMG.lady, -170, -562)
    // the ears she wears, and the ones underneath
    g.fillStyle = '#000'
    for (const d of [-1, 1]) {
      g.beginPath()
      if (off) {
        g.moveTo(-32 + d * 30, -520)
        g.lineTo(-32 + d * 44, -590)
        g.lineTo(-32 + d * 8, -545)
      } else g.ellipse(-32 + d * 22, -640, 15, 82, d * 0.14, 0, 7)
      g.fill()
    }
    g.restore()
  }
  // a boulder across the road. Shoved, it rolls on and comes to rest
  function rockArt(w) {
    const r = w.roll,
      x = r ? r.x : w.x
    g.save()
    g.translate(x, -92)
    g.rotate(r ? (r.x - w.x) / 92 : 0)
    g.fillStyle = '#000'
    g.beginPath()
    const n = 9
    for (let i = 0; i < n; i++) {
      const q = (i / n) * 6.283,
        d = 92 * (0.86 + rnd(i * 7 + 3) * 0.2)
      g.lineTo(Math.cos(q) * d, Math.sin(q) * d)
    }
    g.closePath()
    g.fill()
    g.strokeStyle = '#fff'
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(-40, -30)
    g.lineTo(-8, -4)
    g.lineTo(-22, 34)
    g.moveTo(30, -44)
    g.lineTo(44, -6)
    g.stroke()
    g.restore()
  }
  // a bridge pulled up on one chain. Cut, it falls flat across the gap
  function chainArt(w) {
    const x = w.x
    g.fillStyle = g.strokeStyle = '#000'
    // the gap it spans
    g.fillStyle = '#fff'
    g.fillRect(x + 14, 0, 150, 26)
    g.fillStyle = '#000'
    g.fillRect(x - 22, -330, 20, 330)
    g.fillRect(x - 30, -344, 36, 16)
    if (w.up) {
      g.fillRect(x - 2, -250, 18, 250)
      for (let y = -230; y < -10; y += 44) {
        g.fillStyle = '#fff'
        g.fillRect(x + 1, y, 12, 3)
        g.fillStyle = '#000'
      }
      // the chain
      g.lineWidth = 3
      for (let i = 0; i < 6; i++) {
        g.beginPath()
        g.ellipse(x + 2, -322 + i * 12, 4, 7, 0, 0, 7)
        g.stroke()
      }
    } else {
      g.fillRect(x - 2, -10, 180, 12)
      g.lineWidth = 3
      for (let i = 0; i < 3; i++) {
        g.beginPath()
        g.ellipse(x - 12, -322 + i * 12, 4, 7, 0, 0, 7)
        g.stroke()
      }
    }
  }
  // the beetle's glass lantern, hanging from a hook
  function jarArt(x, free) {
    g.fillStyle = g.strokeStyle = '#000'
    g.fillRect(x + 60, -250, 8, 250)
    g.fillRect(x - 4, -250, 70, 8)
    g.fillRect(x - 1, -250, 3, 46)
    if (free) beetleArt(x + 36, -268, 0.075, 0.2)
    else beetleArt(x, -150 + Math.sin(t * 9) * 1.5, 0.075, Math.sin(t * 9) * 0.1)
    g.lineWidth = 3
    g.strokeRect(x - 34, -200, 68, 100)
    g.fillRect(x - 40, -206, 80, 8)
    g.fillRect(x - 40, -102, 80, 8)
    if (free) {
      g.save()
      g.translate(x - 40, -206)
      g.rotate(-0.9)
      g.fillStyle = '#fff'
      g.fillRect(0, -8, 80, 8)
      g.strokeRect(0, -8, 80, 8)
      g.restore()
    }
  }
  // the great bell, and the falcon chained under it
  function perchArt(x, free) {
    g.fillStyle = g.strokeStyle = '#000'
    g.fillRect(x - 210, -420, 16, 420)
    g.fillRect(x + 250, -420, 16, 420)
    g.fillRect(x - 230, -436, 516, 20)
    g.beginPath()
    g.moveTo(x - 30, -416)
    g.quadraticCurveTo(x - 36, -330, x - 80, -290)
    g.lineTo(x + 136, -290)
    g.quadraticCurveTo(x + 92, -330, x + 86, -416)
    g.fill()
    g.beginPath()
    g.arc(x + 28 + Math.sin(t * 1.2) * 6, -276, 12, 0, 7)
    g.fill()
    // the perch
    g.fillRect(x + 126, -120, 8, 120)
    g.fillRect(x + 96, -124, 68, 8)
    if (!free) {
      g.lineWidth = 2.5
      for (let i = 0; i < 6; i++) {
        g.beginPath()
        g.ellipse(x + 152, -112 + i * 11, 3.5, 6, 0, 0, 7)
        g.stroke()
      }
    }
    if (!free) falconArt(x + 120, -116, 0.11, -1)
  }
  function sight(e) {
    if (e.dead) return
    // his sight stops at the nearest brick wall in front of him
    const r = walls.reduce(
      (r, w) => (w.up && !w.see && (w.x - e.x) * e.dir > 0 ? Math.min(r, Math.abs(w.x - e.x)) : r),
      350
    )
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
    if (e.st === 'alert' && e.cool < (up('lens') ? 0.55 : 0.3) && !e.lost) {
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
  // A splash of paint: a ragged blot with thrown spatters and runs that creep down the wall.
  // Its shape comes from rnd() of where it landed, so drawing it never touches the seeded rand().
  function paint(s) {
    const k = calm ? 1 : Math.min(1, s.age * 9),
      over = calm ? 1 : k < 1 ? k * 1.18 : 1 + 0.18 * Math.max(0, 1 - (s.age - 0.111) * 7),
      f = Math.min(1, s.life / 2.5),
      sd = s.x * 0.371 + s.r,
      n = 13
    g.save()
    g.globalAlpha = f
    g.translate(s.x, s.y)
    g.fillStyle = s.c
    // runs: they start under the blot and grow for a few seconds, never past the ground
    for (let i = 0; i < 3; i++) {
      const x = (rnd(sd + i * 3.1) - 0.5) * s.r * 1.3,
        w = 3 + rnd(sd + i * 5.7) * 4,
        l = Math.min(
          -s.y - w,
          (s.r * 0.5 + s.drip * (0.35 + rnd(sd + i * 7.3) * 0.65)) * Math.min(1, s.age * 0.7)
        )
      if (l <= 0) continue
      g.fillRect(x - w / 2, 0, w, l)
      g.beginPath()
      g.arc(x, l, w * 0.85, 0, 7)
      g.fill()
    }
    g.scale(over, over)
    const at = i => {
      const a = (i / n) * 6.2832,
        r = s.r * (0.74 + rnd(sd + i * 1.7) * 0.42)
      return [Math.cos(a) * r, Math.sin(a) * r * 0.92]
    }
    g.beginPath()
    for (let i = 0; i <= n; i++) {
      const [x0, y0] = at(i % n),
        [x1, y1] = at((i + 1) % n)
      if (!i) g.moveTo((x0 + x1) / 2, (y0 + y1) / 2)
      else g.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2)
    }
    g.fill()
    // spatters: a thin neck out to each thrown drop
    for (const [x, y, r] of s.d) {
      const l = Math.hypot(x, y) || 1,
        nx = (-y / l) * r * 0.55,
        ny = (x / l) * r * 0.55
      g.beginPath()
      g.moveTo(x * 0.45 + nx * 1.6, y * 0.45 + ny * 1.6)
      g.lineTo(x + nx, y + ny)
      g.lineTo(x - nx, y - ny)
      g.lineTo(x * 0.45 - nx * 1.6, y * 0.45 - ny * 1.6)
      g.fill()
      g.beginPath()
      g.arc(x, y, r, 0, 7)
      g.fill()
    }
    g.restore()
  }

  // A score as it pops up: black words on a white plate, so they read over any shape.
  // It jumps in a little too big, settles, and drifts up as it fades.
  function plate(p) {
    const u = Math.min(1, p.t / 0.16),
      k = calm ? 1 : 1 + 0.35 * Math.sin(u * 3.1416) * (1 - u * 0.4),
      w = g.measureText(p.s).width + 26,
      y = Math.max(p.y, -gyTop + 150) - (1 - Math.pow(1 - Math.min(1, p.t / 1.3), 2)) * 46
    g.save()
    g.globalAlpha = Math.min(1, (1.3 - p.t) * 3)
    g.translate(p.x, y)
    g.scale(k, k)
    g.fillStyle = '#fff'
    g.strokeStyle = '#000'
    g.lineWidth = 3
    g.beginPath()
    g.roundRect(-w / 2, -26, w, 36, 18)
    g.fill()
    g.stroke()
    g.fillStyle = '#000'
    g.fillText(p.s, 0, 0)
    g.restore()
  }
  let gyTop = 560 // how far the top of the screen is above the ground, in world units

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
    if (mode === 'drive') return driveDraw()
    if (mode === 'film') return filmDraw()
    if (mode === 'room') return roomDraw()
    // during a conversation the ground rises to sit just above the text box, so nobody is covered
    const box = TK && H >= 480 ? $('talk').firstElementChild.offsetHeight + 30 : 0,
      base = H - Math.max(box, H < 480 ? 66 : H < W ? 104 : Math.max(112, H * 0.2)),
      vw = W / S,
      gy = base / S,
      k = calm ? 0 : shake
    gyTop = gy
    const riding = LV === RD,
      mid =
        TK && TK.id === 'hired'
          ? 230
          : TK && TK.f.x === 'goal'
            ? LV.goal.x + (['wolf', 'caught', 'unmask'].includes(TK.id) ? 60 : 130)
            : TK
              ? P.x + 190
              : 0
    const want = Math.max(
      0,
      TK
        ? mid - vw / 2
        : Math.min(
            END + 90 - vw,
            P.x - vw * (riding ? (RD.sun ? 0.33 : 0.27) : P.dir > 0 ? 0.34 : 0.62)
          )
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
    if (LV.hall && on(LV.hall[0] - 40, LV.hall[1] + 40)) hallArt(LV.hall, on)
    for (const r of LV.roofs || []) if (on(r[0] - 60, r[1] + 60)) roofArt(r)
    if (go && go.kind === 'door' && on(go.x - 100, go.x + 200))
      zone([go.x + 10, go.x + 140, 'arch'], -1)
    ZONES.forEach((z, i) => on(z[0] - 60, z[1] + 60) && zone(z, i))
    if (LV.hoods)
      for (const i of LV.lamps)
        if (lit(i)) {
          // the cord that drops the hood
          const x = (ZONES[i][0] + ZONES[i][1]) / 2
          g.strokeStyle = '#000'
          g.lineWidth = 2
          g.beginPath()
          g.moveTo(x, -112)
          g.lineTo(x, -92)
          g.stroke()
          g.beginPath()
          g.arc(x, -86, 6, 0, 7)
          g.stroke()
        }
    for (const c of carts) if (on(c.x - 60, c.max + c.w + 20)) cartArt(c)
    if (go && go.kind === 'pen' && on(go.x - 150, go.x + 460))
      cage(go.x + 200, TK && TK.free, 'deer')
    if (go && go.kind === 'ram' && on(go.x - 150, go.x + 460))
      cage(go.x + 200, TK && TK.free, 'ram')
    if (go && go.kind === 'jar' && on(go.x - 150, go.x + 300)) jarArt(go.x + 120, !!(TK && TK.free))
    if (go && go.kind === 'perch' && on(go.x - 400, go.x + 500))
      perchArt(go.x + 40, !!(TK && TK.free))
    if (go && go.kind === 'throne' && on(go.x - 600, go.x + 600)) throneArt(go.x + 190)
    if (LV.wagon) {
      // it keeps ahead of him until it reaches the top of the hill
      const x = TK ? go.x + 190 : Math.min(go.x + 190, Math.max(1500, P.far + 300))
      if (on(x - 200, x + 200)) wagonArt(x, !!(TK && TK.free))
    }
    if (go && go.kind === 'tank' && on(go.x - 200, go.x + 300))
      tankArt(go.x + 95, go.h, !!(TK && TK.free))
    if (go && go.kind === 'ledger' && on(go.x - 500, go.x + 500)) {
      ledgerArt(go.x + 70)
      cage(go.x + 250, TK && TK.free, 'bear')
    }
    if (go && (go.kind === 'wheat' || go.kind === 'cage') && on(go.x - 150, go.x + 420)) {
      plinth(go.x + (go.kind === 'cage' ? 95 : 25))
      if (go.kind === 'cage') cage(go.x + 270, TK && TK.free)
    }
    if (go && go.kind === 'kennel' && on(go.x - 150, go.x + 460))
      cage(go.x + 200, TK && TK.free, 'wolf')
    if (go && go.kind === 'boat' && on(go.x - 100, go.x + 600)) {
      // the launch at the countess's jetty, in black and white like everything of hers
      jettyArt(go.x + 36, go.x + 150)
      boatArt(
        go.x + 290,
        4 + (calm ? 0 : Math.sin(t * 1.3) * 1.6),
        calm ? 0 : Math.sin(t * 1.1) * 0.012,
        0,
        false,
        1.2
      )
    }
    if (riding && RD.sun && R.sun > cam - 100) {
      // everything the sunrise has passed is bleached white
      g.fillStyle = '#fff'
      g.fillRect(cam - 100, -2000, R.sun - cam + 100, 2000)
    }
    for (const w of walls)
      if (w.kind === 'rock') {
        if (on(w.x - 120, w.x + 700)) rockArt(w)
      } else if (on(w.x - 120, w.x + 300)) {
        if (w.tower) tower(w)
        else if (w.bars) barsArt(w)
        else if (w.kind === 'vault') vaultArt(w)
        else if (w.kind === 'heavy') heavyArt(w)
        else if (w.kind === 'chain') chainArt(w)
        else if (w.kind === 'fire') gunsArt(w)
        else if (w.up) brick(w.x, w.w)
      }
    for (const k of picks) if (!k.e && on(k.x - 60, k.x + 60)) hook(k)
    for (const f of LV.fences || []) if (on(f - 40, f + 40)) rail(f)
    splats.forEach(paint)
    G.forEach(e => on(e.x - 420, e.x + 420) && sight(e))
    G.forEach(e => on(e.x - 120, e.x + 120) && guardArt(e))
    if (aid && aid.k === 'owl') G.forEach(e => on(e.x - 60, e.x + 60) && turnArt(e))
    for (const k of picks)
      if (k.e && k.e.key)
        k.e.dead ? keyArt(k.e.x, -38) : keyArt(k.e.x - k.e.dir * 4, -122, '#fff', '#000')
    if (riding) {
      for (const q of R.things)
        if (on(q.x - 420, q.x + 100)) {
          if (q.e) {
            if (!q.off) sight(q.e)
            if (RD.water) puntArt(q.x)
            guardArt(q.e)
          } else if (!q.off) q.k === 'rail' ? (RD.water ? buoyArt : rail)(q.x) : brick(q.x, 56)
        }
      if (mode === 'ride') for (const m of R.mob) guardArt(m)
      if (RD.clock && on(END - 500, END)) {
        // the long gate, coming down
        const x = END - 330,
          u = 1 - Math.max(0, R.left / RD.clock)
        g.fillStyle = '#000'
        g.fillRect(x - 40, -390, 80, 30)
        for (let i = -2; i <= 2; i++) g.fillRect(x + i * 13 - 3, -370, 6, 60 + u * 250)
        g.fillRect(x - 32, -330 + u * 250, 64, 8)
      }
      if (TK && TK.id === 'gate') {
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
      if (RD.water) {
        // the home dock, at the far shore
        jettyArt(END - 330, END + 200, 40)
        g.fillStyle = '#fff'
        for (let i = 0; i < 6 && !still && !P.dead && P.h < 30; i++) {
          g.globalAlpha = (1 - i / 6) * 0.9
          g.beginPath()
          g.ellipse(P.x - 150 - i * 46, 6 + Math.sin(t * 6 + i) * 2, 30 - i * 3, 9 - i, 0, 0, 7)
          g.fill()
        }
        g.globalAlpha = 1
        boatArt(
          P.x,
          4 - P.h + (calm ? 0 : Math.sin(R.go * 8) * 2),
          P.dead ? 0.1 : P.h > 0 ? -0.14 - P.vy * 0.00012 : -0.045 + Math.sin(R.go * 8) * 0.012,
          lake(),
          !P.dead && !(P.hurt > 0 && Math.sin(t * 50) > 0.4),
          1.2
        )
      } else {
        const lean = still || P.dead ? 0 : P.h > 0 ? -0.1 : R.charge > 0 ? 0.06 : 0
        if (riderArt(RD.beast, P.x, -P.h, 1, still ? -1 : P.dead ? 0 : q / 6.283, lean)) {
          // the owner's picture is the animal, the saddle and Joey in one
        } else {
          beast(
            RD.beast,
            P.x,
            -P.h + b,
            1,
            0.33,
            q,
            still ? 0 : 0.62,
            still ? 0 : P.h > 0 ? -0.1 : Math.sin(q * 0.5) * 0.05 + (R.charge > 0 ? 0.1 : 0)
          )
          saddle(RD.beast, P.x, -P.h + b)
        }
        if (!(RUN[RD.beast] || {}).on && !(P.hurt > 0 && Math.sin(t * 50) > 0.4)) {
          const o = {
            ...P,
            h: P.h - b + (P.dead ? 0 : BEAST[RD.beast].seat),
            x: P.x - 8 - (BEAST[RD.beast].back || 0),
            v: 0,
          }
          rabbit(o)
        }
      }
    } else if (D) {
      // on the deer's back, in the air
      if (!riderArt('deer', P.x, -P.h, P.dir, D.t * 1.6, -0.16 + D.t * 0.34)) {
        beast('deer', P.x, -P.h, P.dir, 0.33, D.t * 16, 0.5, -0.2 + D.t * 0.45)
        saddle('deer', P.x, -P.h, P.dir)
        rabbit({ ...P, sit: 1, v: 0, h: P.h + BEAST.deer.seat, x: P.x - P.dir * 10 })
      }
    } else if (!(P.hurt > 0 && Math.sin(t * 50) > 0.4)) hero(P)
    if (TK && TK.id === 'hired') {
      g.save()
      g.translate(318, 0)
      g.rotate(Math.sin(t * 1.2) * 0.018)
      g.scale(0.275, 0.275)
      g.drawImage(IMG.lovers, -235, -690)
      g.restore()
    }
    if (TK && TK.id === 'crow') {
      beast('boar', P.x + 170, Math.sin(t * 2) * 0.8, -1, 0.24, 0, 0, 0)
      if (TK.free) crowArt(P.x + 185, -205, -1, 0.07, 0.12 + Math.sin(t * 2.4) * 0.03, 0)
    }
    if (TK && TK.id === 'unmask' && TK.lovers) {
      // Maren stands on the right. Her shadow has been a fox's since she stepped forward
      g.save()
      g.globalAlpha = 0.3
      g.translate(P.x + 428 + Math.sin(t * 0.9) * 2, -2)
      g.transform(1, 0, -0.1, 1, 0, 0)
      g.drawImage(IMG.fox, -62, -150, 124, 150)
      g.restore()
      g.save()
      g.translate(P.x + 330, 0)
      g.scale(0.22, 0.22)
      g.drawImage(IMG.lovers, -235, -690)
      g.restore()
    }
    if (TK && TK.id === 'caught' && TK.free) petArt('pangolin', P.x + 95, 0, 0.085, -1)
    if (TK && TK.hob && ['wolf', 'caught', 'unmask'].includes(TK.id)) {
      g.save()
      g.translate(P.x - 120, 0)
      g.scale(-0.26, 0.26)
      g.drawImage(IMG.hob, -250, -772)
      g.restore()
    }
    if (P.keys > 0 && !P.dead && mode === 'play') keyArt(P.x - P.dir * 30, -262 - P.h)
    if (B) boarArt()
    if (Hp) helpArt()
    if (aid && mode === 'play') aidArt()
    if (C) {
      crowArt(
        C.x,
        C.y + Math.sin(C.go * 9) * 7,
        C.dir,
        0.075,
        Math.sin(C.go * 22) * 0.6 - 0.25,
        0.45
      )
      if (C.carry) keyArt(C.x + C.dir * 6, C.y + 22)
    }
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
    for (const q of glare) {
      // what is left of a rocket: a white burst that burns down
      const u = q.life / 6
      g.save()
      g.translate(q.x, -70)
      g.fillStyle = '#fff'
      g.strokeStyle = '#000'
      g.lineWidth = 3
      g.beginPath()
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * 6.283,
          d = (i % 2 ? 150 : 250) * (0.35 + u * 0.65) * (0.9 + 0.15 * Math.sin(t * 17 + i * 2))
        g.lineTo(Math.cos(a) * d * 1.3, Math.sin(a) * d * 0.62)
      }
      g.closePath()
      g.fill()
      g.stroke()
      g.restore()
    }
    for (const s of shots) {
      if (s.rocket !== undefined) {
        const d = Math.sign(s.v)
        g.fillStyle = '#000'
        g.strokeStyle = '#fff'
        g.lineWidth = 2
        g.beginPath()
        g.moveTo(s.x + d * 20, s.y)
        g.lineTo(s.x + d * 6, s.y - 7)
        g.lineTo(s.x - d * 26, s.y - 7)
        g.lineTo(s.x - d * 36, s.y - 14)
        g.lineTo(s.x - d * 36, s.y + 14)
        g.lineTo(s.x - d * 26, s.y + 7)
        g.lineTo(s.x + d * 6, s.y + 7)
        g.closePath()
        g.fill()
        g.stroke()
        g.fillStyle = '#fff'
        for (let i = 1; i < 5; i++) {
          g.beginPath()
          g.arc(s.x - d * (36 + i * 16), s.y + Math.sin(t * 40 + i) * 4, 9 - i * 1.6, 0, 7)
          g.fill()
          g.stroke()
        }
        continue
      }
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
    if (P.aim > 0.48 && !P.dead) {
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
    for (const p of pops) plate(p)
    g.globalAlpha = 1
    // short tufts of grass along the ground line
    g.fillStyle = '#000'
    const shore = riding && RD.water ? -1e9 : go && go.kind === 'boat' ? go.x + 40 : 1e9
    for (let i = Math.floor(cam / 70); i * 70 < cam + vw + 70; i++) {
      const x = i * 70 + rnd(i * 3.7) * 50,
        h = 5 + rnd(i * 1.3) * 7
      if (x > shore - 8) break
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
    // water takes the place of the ground: all of a lake, or past the jetty at the boathouse
    g.fillRect(-20, -3, Math.min(vw + 40, shore - cam + 20), H / S)
    if (shore - cam < vw + 20) water(Math.max(-20, shore - cam), vw + 40, 0, H / S, cam, lake())
    if (riding && RD.clock && mode === 'ride') {
      // how long the gate stays open
      const u = Math.max(0, R.left / RD.clock),
        x0 = vw * 0.2,
        bw = vw * 0.6
      g.strokeStyle = g.fillStyle = '#fff'
      g.lineWidth = 2
      g.strokeRect(x0, 16, bw, 12)
      g.fillRect(x0, 16, bw * u, 12)
      g.font = '800 15px "Alegreya Sans",sans-serif'
      g.textAlign = 'right'
      g.fillText('Gate', x0 - 10, 27)
    }
    if (riding && RD.sun && mode === 'ride') {
      // the ground the light has reached, and a glare on the left that grows as it closes in
      const edge = Math.max(R.sun - cam, (P.x - cam) * Math.max(0, 1 - (P.x - R.sun) / 620) * 0.9)
      if (edge > 0) {
        g.fillStyle = '#fff'
        g.fillRect(-20, 0, edge + 20, H / S)
        g.fillStyle = '#000'
        g.fillRect(-20, -3, edge + 20, 4)
        g.fillRect(edge - 3, -3, 6, H / S)
      }
    }
    if (aid && aid.k === 'falcon' && mode === 'play') scoutArt(vw)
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
  // The owner asked for a wider house, so the animals have room: 520, where it was 440. The stairs
  // moved right by the same 80, which leaves the new floor open between the furniture and the stairs
  const ROOM = 520,
    TALL = 250,
    S0 = 310,
    S1 = 472 // room width, floor height, stairs run from S0 up to S1
  // what each floor costs, and the room it holds. New rooms stack on top
  // what each room costs to build. The owner set every new room at 45
  const FLOOR = [0, 45, 45, 45, 45, 45, 45]
  const ROOMS = ['Hall', 'Washroom', 'Bedroom', 'Attic', 'Kitchen', 'Workshop', 'Lounge']
  // decor covers every room: id, name, note, price
  const DECOR = [
    ['stripe', 'Striped wallpaper', 'On every wall of the house', 20],
    ['check', 'Checkered floors', 'In every room', 25],
    ['drape', 'Curtains', 'At every window', 15],
  ]
  // the garage goes on the side of the house, and the car needs somewhere to live
  // outside, on the grass to the left of the house: id, name, note, price, x, width
  const GARDEN = [
    ['gbench', 'Garden bench', 'Iron, with a red seat', 75, -216, 98],
    ['fountain', 'Fountain', 'It runs day and night', 180, -112, 92],
  ]
  const MOTOR = [
    ['garage', 'Garage', 'Built on the side of the house', 250],
    ['car', 'Long black car', 'For a slow drive by the sea', 400],
  ]
  // upgrades: id, name, what it does, price
  const UP = [
    // id, name, note, price, shelf it sits on
    ['quick', 'Quick whistle', 'Animals come back sooner', 30, 'Animals'],
    ['thin', 'Thin paint', 'Animal paint fades sooner', 30, 'Animals'],
    ['long', 'Long stay', 'Falcon, owl, lynx and pangolin help for longer', 35, 'Animals'],
    ['round', 'Fifth bullet', 'Carry one more bullet', 40, 'Weapons'],
    ['hush', 'Wrapped barrel', 'A shot is heard from half as far', 35, 'Weapons'],
    ['dim', 'Small flash', 'A shot lights you up for half as long', 30, 'Weapons'],
    ['matte', 'Matte mask', 'Guards take longer to be sure of you', 40, 'Masks'],
    ['lens', 'Lens mask', 'See sooner when a guard is about to fire', 25, 'Masks'],
    ['soft', 'Soft-step mask', 'Stay hidden while you walk inside cover', 45, 'Masks'],
  ]
  // the long stay is no use until one of those four animals has moved in
  const usable = id => id !== 'long' || ['falcon', 'pangolin', 'owl', 'lynx'].some(has)
  const SHOP = [
    // id, name, note, price, floor it stands on
    ['lamp', 'Standing lamp', '', 6, 0],
    // the owner's drawn pieces. They are pictures, and they are allowed red
    ['petbed', 'Velvet pet bed', 'The boar naps here now', 45, 0],
    ['canopy', 'Canopy bed', 'Red curtains, tied back', 120, 2],
    ['pantry', 'Pantry', 'Full to the top shelf', 90, 4],
    ['kitchen', 'Fitted kitchen', 'Cupboards and a counter', 160, 4],
    ['stool', 'Bar stools', 'Two, with ears', 40, 4],
    ['sewing', 'Sewing machine', 'Diane works here', 80, 5],
    ['hatbox', 'Hat boxes', '', 35, 5],
    ['horse', 'Rocking horse', '', 65, 5],
    ['gatling', 'Gatling gun', 'For show. It is not loaded', 140, 5],
    ['sofa', 'Buttoned sofa', 'Ears at both ends', 110, 6],
    ['armchair', 'Wing armchair', '', 70, 6],
    ['lowtable', 'Marble table', 'With a decanter', 60, 6],
    ['cage', 'Birdcage', 'Empty. The crow will not go near it', 55, 6],
    ['fire', 'Fireplace', 'Always lit', 150, 0],
    ['vanity', 'Dressing table', 'Three mirrors and a stool', 95, 1],
    ['towels', 'Towel rail', '', 40, 1],
    ['fourpost', 'Four-poster bed', 'It takes the place of the canopy bed', 200, 2],
    ['nightstand', 'Bedside table', 'A lamp, a clock and two books', 50, 2],
    ['gram', 'Gramophone', '', 90, 3],
    ['screen', 'Folding screen', '', 85, 3],
    ['chand', 'Chandelier', 'Twelve red candles', 130, 6],
  ]
  const fresh = {}
  const nudge = {} // how far the crow has pushed each thing: {id: [now, wanted]}
  // where the crow can sit on the ground floor: [thing it sits on, x, y]
  const PERCH = [
    ['', 280, -196],
    ['', 395, -3],
    ['lamp', 31, -162],
    ['petbed', 94, -92],
  ]
  let home = { wheat: 0, floors: 1, own: [] },
    bird = null,
    pet,
    herd = [],
    wings = [],
    rise = 1,
    camY = 0
  try {
    const h = JSON.parse(localStorage.getItem('warbunny-home'))
    if (h && h.own) {
      home = h
      // pieces that were drawn in code before the owner's pictures replaced them
      const NOW = {
        bed: 'petbed',
        four: 'canopy',
        range: 'kitchen',
        ktable: 'kitchen',
        pots: 'kitchen',
      }
      home.own = [...new Set(home.own.map(k => NOW[k] || k))]
      // pieces taken out of the shop to wait for the owner's art. Their price goes back in the purse
      const GONE = {
        rug: 3,
        bunt: 4,
        paint: 10,
        vane: 8,
        clock: 12,
        tub: 16,
        books: 18,
        scope: 24,
        coat: 7,
        mirror: 14,
        fern: 9,
        ward: 20,
        trunk: 15,
        hammock: 18,
        bench: 32,
        form: 22,
        masks: 28,
      }
      for (const k of home.own) home.wheat += GONE[k] || 0
      home.own = home.own.filter(k => !GONE[k])
      if (home.done && !home.chap) {
        home.chap = 1
        home.ch = CHAPTERS[1] ? CHAPTERS[1].at : FLOW.length
      }
    } else home.wheat = Math.floor((+localStorage.getItem('warbunny-best') || 0) / 50)
  } catch {}
  function save() {
    // the saved game has just been cleared with the account, and the page is about to reload
    if (window.WB_WIPED) return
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
    pet = {
      k: 'boar',
      x: 300,
      f: 0,
      dir: -1,
      go: 0,
      v: 0,
      st: 'idle',
      t: 1.5,
      climb: null,
      plan: [],
    }
    if (!home.done && talking !== true) pet = null
    bird = has('crow') ? { x: 280, y: -196, tx: 280, ty: -196, t: 4, go: 0, dir: -1, on: '' } : null
    flock()
    $('out').textContent = nextName()
    $('night').hidden = !(chap() && next() >= 0)
    pad()
    purse()
  }
  function purse() {
    $('score').innerHTML = COIN + home.wheat
    $('drive').hidden = !home.own.includes('car')
    $('sail').hidden = !home.boat
    $('tip').textContent = !home.done
      ? home.floors < 2
        ? 'The house is quiet. Finish Chapter 1.'
        : ''
      : home.floors < 2
        ? `Build the Washroom to get stairs. Tap ${home.boar} to pet him.`
        : herd.length || wings.length || bird
          ? 'Tap any animal to pet it.'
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
  // Everyone who lives in the house. The ones with legs walk the rooms and the stairs as the boar
  // does. The ones with wings go from floor to floor through the air. Any of them can be petted.
  //   x, f, dir: where each starts, as the house used to show them. f 1: upstairs once there is one,
  //   9: the highest room. s: size. sp: walking speed. w, h: how much of the screen a tap may land on
  const MATE = {
    boar: { s: 0.21, sp: 70, w: 95, h: 125 },
    wolf: { x: 96, f: 0, dir: 1, s: 0.26, sp: 84, w: 80, h: 112 },
    bear: { x: 238, f: 0, dir: -1, s: 0.2, sp: 46, w: 84, h: 132 },
    deer: { x: 408, f: 1, dir: -1, s: 0.2, sp: 76, w: 62, h: 168 },
    octopus: { x: 338, f: 0, dir: -1, s: 0.045, sp: 34, w: 44, h: 70 },
    ram: { x: 120, f: 1, dir: 1, s: 0.19, sp: 62, w: 70, h: 110 },
    pangolin: { x: 62, f: 0, dir: 1, s: 0.05, sp: 30, w: 46, h: 56 },
    lynx: { x: 196, f: 9, dir: -1, s: 0.07, sp: 90, w: 54, h: 92 },
    foxc: { x: 330, f: 1, dir: 1, s: 0.075, sp: 64, w: 50, h: 104 },
    beetle: { w: 30, h: 44 },
    falcon: { w: 42, h: 92 },
    owl: { w: 34, h: 66 },
    crow: { w: 40, h: 60 },
  }
  const roof = () => [ROOM / 2 - 70, -home.floors * TALL - 56]
  const roost = () => [66, -(home.floors - 1) * TALL - 160]
  function flock() {
    const n = home.floors,
      walker = k => {
        const m = MATE[k],
          f = Math.min(n - 1, m.f === 9 ? n - 1 : m.f)
        return {
          k,
          // with one room, the ones who live upstairs stand where they used to
          x: n > 1 ? m.x : { ram: 300, foxc: ROOM - 70 }[k] || m.x,
          f,
          dir: m.dir,
          go: 0,
          v: 0,
          st: 'idle',
          t: 2 + rand() * 6,
          climb: null,
          plan: [],
          hop: 0,
        }
      },
      flier = (k, [x, y]) => ({ k, x, y, tx: x, ty: y, t: 3 + rand() * 6, go: 0, dir: 1, hop: 0 })
    herd = ['wolf', 'bear', 'deer', 'octopus', 'ram', 'pangolin', 'lynx'].filter(has).map(walker)
    if (home.fox === 'home') herd.push(walker('foxc'))
    // the octopus starts in its bucket
    for (const o of herd) if (o.k === 'octopus') o.st = 'nap'
    wings = []
    if (has('beetle')) wings.push(flier('beetle', [ROOM - 26, -92]))
    if (has('falcon')) wings.push(flier('falcon', roof()))
    if (has('owl')) wings.push(flier('owl', roost()))
  }
  // one of them walking: across a room, up or down the stairs, or to its bed
  function roam(b, dt) {
    const m = MATE[b.k]
    b.hop = Math.max(0, (b.hop || 0) - dt)
    if (b.climb) {
      climb(b, dt, m.sp * 1.35)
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
            b.dir = b.k === 'boar' ? 1 : -1
          } else if (!b.plan.length) {
            b.st = 'idle'
            b.t = 1.5 + rand() * 3
          }
        } else {
          b.dir = Math.sign(d)
          b.x += b.dir * Math.min(Math.abs(d), m.sp * dt)
          b.go += dt * 6.5
        }
      }
    } else if ((b.t -= dt) <= 0) {
      b.st = 'walk'
      const c = rand(),
        bed =
          b.f === 0 &&
          ((b.k === 'boar' && home.own.includes('petbed') && 92) || (b.k === 'octopus' && 338))
      if (bed && c < 0.35) b.plan = [{ x: bed, nap: 1 }]
      else if (home.floors > 1 && c < 0.7) {
        // up or down, whichever there is. In a middle room it is a coin toss
        const up = b.f < home.floors - 1 && (b.f === 0 || rand() < 0.5)
        b.plan = up
          ? [{ x: S0 }, { s: 1 }, { x: 120 + rand() * (ROOM - 260) }]
          : [{ x: S1 }, { s: -1 }, { x: 110 + rand() * (ROOM - 240) }]
      } else b.plan = [{ x: 85 + rand() * (ROOM - 170) }]
    }
  }
  // one of them in the air: to a floor of any room, or back to its own place
  function flit(c, dt) {
    c.hop = Math.max(0, c.hop - dt)
    const dx = c.tx - c.x,
      dy = c.ty - c.y,
      d = Math.hypot(dx, dy),
      n = home.floors,
      // the beetle keeps to a wall and walks it, unless it is crossing to the other one
      crawl = c.k === 'beetle' && Math.abs(dx) < 3
    if (d > 3) {
      const sp = crawl ? 46 : 230
      c.go += dt
      c.air = !crawl
      if (Math.abs(dx) > 3) c.dir = Math.sign(dx)
      c.x += (dx / d) * Math.min(d, sp * dt)
      c.y += (dy / d) * Math.min(d, sp * dt)
    } else if ((c.air = 0) || (c.t -= dt) <= 0) {
      const own = rand() < 0.3,
        f = Math.floor(rand() * n)
      if (c.k === 'beetle') {
        c.tx = rand() < 0.3 ? ROOM - c.x : c.x
        c.ty = -(44 + rand() * (n * TALL - 120))
      } else if (own) [c.tx, c.ty] = c.k === 'owl' ? roost() : roof()
      else {
        c.tx = 70 + rand() * (ROOM - 140)
        c.ty = -f * TALL - (c.k === 'owl' ? 12 : 0)
      }
      c.t = 4 + rand() * 8
    }
  }
  // everything a tap can land on, the nearest to the eye first: [it, x, the ground under it]
  function mates() {
    const all = []
    if (bird) all.push([bird, bird.x, bird.y + 6, MATE.crow])
    if (pet) all.push([pet, pet.x, -lift(pet), MATE.boar])
    for (let i = herd.length - 1; i >= 0; i--)
      all.push([herd[i], herd[i].x, -lift(herd[i]), MATE[herd[i].k]])
    for (let i = wings.length - 1; i >= 0; i--)
      all.push([wings[i], wings[i].x, wings[i].y + 14, MATE[wings[i].k]])
    return all
  }
  // x, y: a point in the house, y measured up from the ground as a negative number
  function petAt(x, y) {
    for (const [o, ox, oy, m] of mates())
      if (Math.abs(x - ox) < m.w && y < oy + 12 && y > oy - m.h) {
        o.hop = 0.4
        if (o.st === 'nap') {
          o.st = 'idle'
          o.t = 1
        }
        for (let i = 0; i < 3; i++)
          pops.push({ x: ox - 24 + i * 24, y: oy - m.h + 20 - i * 9, t: 0 })
        return o
      }
    return null
  }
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
    if (pet) roam(pet, dt)
    for (const o of herd) roam(o, dt)
    for (const o of wings) flit(o, dt)
    for (const p of pops) p.t += dt
    pops = pops.filter(p => p.t < 1.3)
    for (const k in nudge) nudge[k][0] += (nudge[k][1] - nudge[k][0]) * Math.min(1, dt * 4)
    const c = bird
    if (c) {
      c.hop = Math.max(0, (c.hop || 0) - dt)
      const dx = c.tx - c.x,
        dy = c.ty - c.y,
        d = Math.hypot(dx, dy)
      if (d > 3) {
        // flying to the next perch
        c.go += dt
        c.dir = Math.sign(dx) || c.dir
        c.x += (dx / d) * Math.min(d, 260 * dt)
        c.y += (dy / d) * Math.min(d, 260 * dt)
        if (Math.hypot(c.tx - c.x, c.ty - c.y) <= 3 && c.on) {
          // it has landed on something, and shoves it along a little
          nudge[c.on] = [nudge[c.on] ? nudge[c.on][0] : 0, Math.round(rand() * 36 - 18)]
        }
      } else if ((c.t -= dt) <= 0) {
        const spots = PERCH.filter(q => (!q[0] || home.own.includes(q[0])) && q[1] !== c.tx),
          q = spots[Math.floor(rand() * spots.length)]
        c.on = q[0]
        c.tx = q[1] + (nudge[q[0]] ? nudge[q[0]][1] : 0)
        // a beam or a floor is the same in every room. Furniture is where it was bought for
        c.ty = q[2] - (q[0] ? 0 : Math.floor(rand() * home.floors) * TALL)
        c.t = 5 + rand() * 7
      }
    }
  }
  function buy(id) {
    const u = UP.find(i => i[0] === id)
    if (u) {
      if (owns(id) || home.wheat < u[3] || !usable(id)) return
      home.wheat -= u[3]
      home.up = [...(home.up || []), id]
      save()
      purse()
      shelf()
      return snd('score')
    }
    const d =
      DECOR.find(i => i[0] === id) || MOTOR.find(i => i[0] === id) || GARDEN.find(i => i[0] === id)
    if (d) {
      if (home.own.includes(id) || home.wheat < d[3]) return
      if (id === 'car' && !garage()) return
      home.wheat -= d[3]
      home.own.push(id)
      save()
      purse()
      shelf()
      return snd('score')
    }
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
        `<div><span><b>${name}</b><small>${note}</small></span><button data-buy="${id}" ${state || home.wheat < cost ? 'disabled' : ''}>${state || coins(cost)}</button></div>`
    $('purse').textContent = `You have ${coins(home.wheat)}. Every 50 points on a job earns 1.`
    const head = (k, note = '') => `<div><span><b>${k}</b><small>${note}</small></span></div>`
    $('list').innerHTML =
      (n < FLOOR.length
        ? row('floor', `Build the ${ROOMS[n]}`, 'One floor higher, for good', FLOOR[n])
        : '') +
      ROOMS.map((room, f) =>
        f > n
          ? ''
          : head(room, f === n ? 'Not built yet' : '') +
            (SHOP.some(i => i[4] === f) ? '' : head('', 'Nothing to buy for this room yet')) +
            SHOP.filter(i => i[4] === f)
              .map(([id, a, b, c]) =>
                row(
                  id,
                  a,
                  f >= n ? `Needs the ${room}` : b,
                  c,
                  home.own.includes(id) ? 'Owned' : f >= n ? 'Locked' : ''
                )
              )
              .join('')
      ).join('') +
      head('Decor') +
      DECOR.map(([id, a, b, c]) => row(id, a, b, c, home.own.includes(id) ? 'Owned' : '')).join(
        ''
      ) +
      head('Garden') +
      GARDEN.map(([id, a, b, c]) => row(id, a, b, c, home.own.includes(id) ? 'Owned' : '')).join(
        ''
      ) +
      head('Garage') +
      MOTOR.map(([id, a, b, c]) =>
        row(
          id,
          a,
          id === 'car' && !garage() ? 'Needs the garage' : b,
          c,
          home.own.includes(id) ? 'Owned' : id === 'car' && !garage() ? 'Locked' : ''
        )
      ).join('') +
      ['Animals', 'Weapons', 'Masks']
        .map(
          (k, i) =>
            `<div><span><b>${k}</b><small>${i ? '' : 'Upgrades change a chapter. They stay home on tonight\'s job.'}</small></span></div>` +
            UP.filter(u => u[4] === k)
              .map(([id, a, b, c]) =>
                row(
                  id,
                  a,
                  usable(id) ? b : 'Needs the falcon, owl, lynx or pangolin',
                  c,
                  owns(id) ? 'Owned' : usable(id) ? '' : 'Locked'
                )
              )
              .join('')
        )
        .join('')
  }
  const box = (x, y, w, h, f = '#fff') => {
    g.fillStyle = f
    g.fillRect(x, y, w, h)
    g.strokeRect(x, y, w, h)
  }
  // A drawn piece, standing on the floor with its left edge at x. It is fetched the first time it is wanted
  function pic(name, x, w, top) {
    const i = IMG[name] || (IMG[name] = Object.assign(new Image(), { src: IMGDIR + name + '.png' }))
    if (!i.complete || !i.naturalWidth) return 0
    const h = (w * i.naturalHeight) / i.naturalWidth
    // top: the piece hangs from this height instead of standing on the floor
    g.drawImage(i, x, top === undefined ? -h : top, w, h)
    return h
  }
  const ART = {
    petbed: () => pic('petbed', 46, 96),
    canopy: () => home.own.includes('fourpost') || pic('canopy', 8, 190),
    fourpost: () => pic('fourpost', 6, 196),
    nightstand: () => pic('nightstand', 204, 50),
    fire: () => pic('fire', 148, 100),
    vanity: () => pic('vanity', 14, 104),
    towels: () => pic('towels', 130, 80),
    gram: () => pic('gram', 24, 78),
    screen: () => pic('screen', 112, 124),
    chand: () => pic('chand', 150, 112, -246),
    pantry: () => pic('pantry', 8, 70),
    kitchen: () => pic('counter', 84, 150) && pic('cupboards', 84, 150, -152),
    stool: () => pic('stool', 196, 22) && pic('stool', 222, 22),
    sewing: () => pic('sewing', 12, 100),
    hatbox: () => pic('hatbox', 122, 46),
    horse: () => pic('horse', 172, 78),
    gatling: () => pic('gatling', 252, 150),
    sofa: () => pic('sofa', 212, 168),
    armchair: () => pic('armchair', 12, 78),
    lowtable: () => pic('lowtable', 98, 106),
    cage: () => pic('cage', 388, 46),
    lamp: () => pic('lamp2', 6, 46),
    vane() {},
  }
  function homeDraw() {
    const base = H - (H < 480 ? 66 : H < W ? 104 : Math.max(112, H * 0.2))
    S = Math.max(
      0.5,
      // a narrow screen still shows the house from wall to wall
      Math.min(
        H / (H < 480 ? 410 : 560),
        W / (ROOM + 60),
        (base - 122) / (home.floors * TALL + 108)
      )
    )
    const vw = W / S,
      gy = base / S,
      ox = houseX(vw),
      n = home.floors,
      ease = 1 - (1 - rise) ** 3
    // a tall house scrolls. At the top it stops with the roof clear of the buttons
    const want = Math.max(0, Math.min(n * TALL + 130 + 124 / S - gy, lift(P) - gy * 0.35))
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
    const lawn = garden() ? 200 : 0
    cypress(-62 - lawn, 250, 56)
    cypress(-104 - lawn, 190, 48)
    for (const [id, , , , x, w] of GARDEN) if (home.own.includes(id)) pic(id, x, w)
    cypress(ROOM + 64 + (garage() ? GAR : 0), 280, 60)
    cypress(ROOM + 110 + (garage() ? GAR : 0), 200, 48)
    garageDraw()
    g.fillStyle = '#000'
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
      if (home.own.includes('stripe')) {
        g.fillStyle = '#ececec'
        for (let x = 8; x < ROOM; x += 32) g.fillRect(x, -TALL + 8, 14, TALL - 68)
      }
      if (home.own.includes('check')) {
        g.fillStyle = '#000'
        for (let x = 0; x < ROOM; x += 22) if ((x / 22) % 2 < 1) g.fillRect(x, -9, 22, 5)
      }
      g.strokeStyle = '#000'
      g.lineWidth = 3
      box(f % 2 ? 74 : 250, -196, 60, 74, '#cfcfcf')
      if (home.own.includes('drape')) {
        const cx = f % 2 ? 74 : 250
        g.fillStyle = '#000'
        g.fillRect(cx - 12, -206, 84, 6)
        for (const d of [0, 1]) {
          g.beginPath()
          g.moveTo(cx - 8 + d * 76, -200)
          g.quadraticCurveTo(cx + 16 + d * 28, -170, cx - 6 + d * 72, -112)
          g.lineTo(cx - 8 + d * 76, -112)
          g.fill()
        }
      }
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
          g.translate(110 + (nudge[id] ? nudge[id][0] : 0), 0)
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
    g.fillRect(ROOM - 110, -92, 34, 70)
    g.beginPath()
    g.moveTo(-44, 4)
    g.lineTo(ROOM / 2, -104)
    g.lineTo(ROOM + 44, 4)
    g.fill()
    if (!calm)
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.22 + i / 4) % 1
        g.globalAlpha = (1 - u) * 0.35
        g.beginPath()
        g.arc(ROOM - 93 + Math.sin(u * 5 + i) * 12, -98 - u * 90, 6 + u * 16, 0, 7)
        g.fill()
      }
    g.restore()
    const hopOf = o => (o.hop ? Math.sin((o.hop / 0.4) * 3.14) * 24 : 0)
    // the octopus lives in the wash bucket until there is a bathtub, and climbs out to look round
    const octo = herd.find(o => o.k === 'octopus'),
      tub = octo && octo.st === 'nap' && !octo.plan.length && !octo.climb
    if (tub) octoArt(338, -40 + Math.sin(t * 1.7) * 2 - hopOf(octo), 0.045, -1)
    if (octo) {
      g.fillStyle = '#fff'
      g.strokeStyle = '#000'
      g.lineWidth = 2.5
      g.beginPath()
      g.moveTo(314, -34)
      g.lineTo(362, -34)
      g.lineTo(356, 0)
      g.lineTo(320, 0)
      g.closePath()
      g.fill()
      g.stroke()
    }
    // the owl's bar, in the highest room
    if (has('owl')) {
      g.fillStyle = '#000'
      g.fillRect(36, roost()[1] - 12, 60, 5)
    }
    for (const o of wings) {
      const y = o.y - hopOf(o) + (o.air ? Math.sin(o.go * 9) * 5 : 0)
      if (o.k === 'beetle') beetleArt(o.x, y, 0.03, o.air ? o.dir * 1.2 : 0, o.air)
      else if (o.k === 'falcon') falconArt(o.x, y, 0.075, o.dir)
      else petArt('owl', o.x, y, 0.034, o.dir)
    }
    if (home.diane || (TK && TK.in))
      dianeArt({ x: 196, dir: -1, v: 0, ph: 0, h: 0, ear: 0, dead: 0 })
    if (home.dot && (!TK || TK.id !== 'crate' || TK.dot))
      dotArt({ x: 150, dir: 1, v: 0, ph: 0, h: 0, ear: 0, dead: 0, aim: 0 })
    for (const o of pet ? [...herd, pet] : herd) {
      if (o === octo && tub) continue
      const m = MATE[o.k],
        by = -lift(o) - hopOf(o),
        mv = o.plan.length || o.climb,
        nap = o.st === 'nap' && !mv,
        // on the stairs each of them leans the way the stairs run
        lean = o.climb ? -0.35 : mv ? Math.sin(o.go * 0.5) * 0.025 : 0,
        bob = mv ? -Math.abs(Math.sin(o.go * 0.5)) * 4 : Math.sin(t * 2 + o.x) * 0.8
      if (BEAST[o.k])
        beast(
          o.k,
          o.x,
          by + (nap ? 17 + Math.sin(t * 1.8) * 1.5 : bob),
          o.dir,
          m.s,
          o.go,
          mv ? 0.38 : 0,
          lean * o.dir,
          nap
        )
      else {
        g.save()
        g.translate(o.x, by + bob)
        g.rotate(lean)
        if (o.k === 'octopus') octoArt(0, -30, m.s, o.dir)
        else petArt(o.k, 0, 0, m.s, o.dir)
        g.restore()
      }
      if (nap) {
        g.fillStyle = '#000'
        g.font = '800 18px "Alegreya Sans",sans-serif'
        for (let i = 0; i < 3; i++) {
          const u = (t * 0.3 + i / 3) % 1
          g.globalAlpha = 1 - u
          g.fillText('z', o.x + 70 + u * 22, by - 70 - u * 42)
        }
        g.globalAlpha = 1
      }
    }
    g.save()
    g.translate(0, -lift(P))
    rabbit(P)
    g.restore()
    if (bird) {
      const fly = Math.hypot(bird.tx - bird.x, bird.ty - bird.y) > 3
      crowArt(
        bird.x,
        bird.y - 20 + (fly ? Math.sin(bird.go * 9) * 5 : 0) - hopOf(bird),
        bird.dir,
        0.06,
        fly ? Math.sin(bird.go * 22) * 0.6 - 0.25 : 0.1,
        fly ? 0.5 : 0
      )
    }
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
    if (docked()) dockDraw(ox)
    veil(base)
  }
  // ---------- the wardrobe: things Joey wears. They change how he looks and nothing else ----------
  // [id, name, note, price, where it is worn]
  const WEAR = [
    ['cap', 'Flat cap', 'Pulled low', 15, 'hat'],
    ['top', 'Top hat', 'His ears go through it', 30, 'hat'],
    ['crown', 'Crown', 'Black, with red stones', 60, 'hat'],
    ['bow', 'Red bow tie', 'Tied by the boar, badly', 12, 'neck'],
    ['scarf', 'Long red scarf', 'It flies out when he runs', 20, 'neck'],
    ['ruff', 'Lace ruff', 'Stolen from a portrait', 40, 'neck'],
    ['cape', 'Opera cape', 'Black, with a red lining', 80, 'neck'],
    ['mono', 'Monocle', 'He cannot see through it', 25, 'face'],
    ['wings', 'Butterfly mask', 'Like the one the countess wears', 45, 'face'],
  ]
  const SLOTS = { hat: 'Hats', neck: 'Neck', face: 'Face' }
  const closet = () => home.wear || (home.wear = { own: [], on: {} })
  const worn = (o, slot) => (o === P || o.me) && (home.wear ? home.wear.on[slot] : '')
  // white with a black edge, so a piece reads against a white wall and against a black shape
  const ink = (w = 7) => {
    g.fillStyle = '#fff'
    g.strokeStyle = '#000'
    g.lineWidth = w
    g.lineJoin = g.lineCap = 'round'
  }
  const both = () => {
    g.fill()
    g.stroke()
  }
  // Red is allowed at home. On a job color still belongs to the animals, so red cloth goes white there
  const RED = '#c8102d'
  // Where red may show: at home, on the drive, and, by the owner's word, on what Joey wears in a
  // chase. In a level and on tonight's job red cloth still goes white. plain: the saddle keeps to white
  let plain = 0
  const redOk = () => !plain && (mode === 'home' || mode === 'drive' || LV === RD)
  const cloth = () => (g.fillStyle = redOk() ? RED : '#fff')
  // behind his body
  // The owner's drawn clothes. On a job the red in a picture is turned white, once, and kept
  function wimg(name) {
    const k = 'wear-' + name,
      i = IMG[k] || (IMG[k] = Object.assign(new Image(), { src: IMGDIR + k + '.png' }))
    if (!i.complete || !i.naturalWidth) return null
    if (redOk()) return i
    if (!i.pale) {
      const c = document.createElement('canvas'),
        x = c.getContext('2d')
      c.width = i.naturalWidth
      c.height = i.naturalHeight
      x.drawImage(i, 0, 0)
      const d = x.getImageData(0, 0, c.width, c.height)
      for (let p = 0; p < d.data.length; p += 4) {
        const r = d.data[p],
          v = Math.max(d.data[p + 1], d.data[p + 2])
        // red, and the pink edge where red meets white, both go to grey or white
        if (r > v + 24) d.data[p] = d.data[p + 1] = d.data[p + 2] = r > 150 ? 255 : r
      }
      x.putImageData(d, 0, 0)
      i.pale = c
    }
    return i.pale
  }
  // x, y: where the picture's top left corner goes. px, py: the point it swings about, as a share of its size
  function wput(name, x, y, w, turn = 0, px = 0.5, py = 0.5) {
    const i = wimg(name)
    if (!i) return
    const h = (w * i.height) / i.width
    g.save()
    g.translate(x + w * px, y + h * py)
    g.rotate(turn)
    // the pictures are far bigger than they are drawn; without this they break into specks
    g.imageSmoothingQuality = 'high'
    g.drawImage(i, -w * px, -h * py, w, h)
    g.restore()
  }
  // The owner's pictures of Joey riding. Each is the animal, its saddle and Joey in one, so the
  // jointed animal, the saddle picture and the puppet are not drawn with it. The red blanket is
  // already white in these files: they are only used on a job, where red is not allowed.
  // run-<animal>.png is a strip of frames at the run. For each:
  //   n frames, each w wide and h high. ground: the row his animal's feet reach.
  //   mid: Joey's middle. size: how big to draw it.
  //   eye: where his eye is in each frame (x, y, x, y, ...). The wardrobe hangs from it:
  //   clothes are drawn over the picture, around his eye.
  //   head: how big his head is beside the jointed Joey's, whom the clothes were cut for.
  //   neck, hat: how far to tip what he wears at the neck, and on his head.
  // STAND is one picture of the animal standing, with one eye.
  const RUN = {
    wolf: {
      n: 9,
      w: 441,
      h: 306,
      ground: 303,
      mid: 241,
      size: 0.9,
      head: 0.25,
      neck: 0.3,
      hat: -0.12,
    },
    boar: {
      n: 9,
      w: 403,
      h: 305,
      ground: 302,
      mid: 194,
      size: 0.9,
      head: 0.25,
      neck: 0.3,
      hat: -0.12,
    },
    deer: { n: 14, w: 350, h: 341, ground: 337, mid: 160, size: 0.9, head: 0.2, neck: 0, hat: 0 },
  }
  RUN.wolf.eye = [277, 39, 277, 44, 277, 48, 279, 51, 282, 50, 282, 47, 280, 41, 278, 38, 277, 37]
  RUN.boar.eye = [242, 40, 241, 37, 238, 34, 233, 36, 231, 39, 229, 43, 229, 46, 234, 48, 241, 43]
  RUN.deer.eye = [
    168, 60, 168, 60, 167, 63, 167, 67, 169, 71, 171, 71, 172, 70, 175, 70, 176, 71, 173, 73, 171,
    75, 169, 75, 167, 71, 167, 67,
  ]
  const STAND = {
    wolf: { ground: 282, mid: 130, size: 1.25, eye: [136, 45], head: 0.16, neck: 0, hat: 0 },
  }
  // turns: how far through the run he is, in whole strides. Below 0 he stands.
  // Answers false until the picture has loaded, and the old drawing is used for that moment.
  function riderArt(kind, x, y, dir, turns, tilt) {
    const q = RUN[kind]
    if (!q) return false
    const st = turns < 0 && STAND[kind],
      name = st ? 'ride-' + kind : 'run-' + kind,
      i = IMG[name] || (IMG[name] = Object.assign(new Image(), { src: IMGDIR + name + '.png' }))
    q.on = !!(i.complete && i.naturalWidth)
    if (!q.on) return false
    const n = Math.floor((Math.max(0, turns) % 1) * q.n),
      a = st || q,
      e = st ? 0 : n * 2
    g.save()
    g.translate(x, y)
    g.scale(dir * q.size, q.size)
    g.rotate(tilt)
    if (P.hurt > 0 && Math.sin(t * 50) > 0.4) g.globalAlpha = 0.35
    if (st) {
      g.scale(st.size, st.size)
      g.drawImage(i, -st.mid, -st.ground)
    } else g.drawImage(i, n * q.w, 0, q.w, q.h, -q.mid, -q.ground, q.w, q.h)
    // what he wears. 170, 229 is the eye of the jointed Joey
    g.translate(a.eye[e] - a.mid, a.eye[e + 1] - a.ground)
    g.scale(a.head, a.head)
    for (const [turn, f] of [
      [a.neck, () => (wearBack(P, st ? 0 : 1), wearNeck(P, st ? 0 : 1))],
      [a.hat, () => wearHead(P)],
    ]) {
      g.save()
      g.rotate(turn)
      g.translate(-170, -229)
      f()
      g.restore()
    }
    g.restore()
    return true
  }
  // The saddle on the animal he rides: [how far behind its middle, how high, how wide]
  const SADDLE = { boar: [0, 128, 78], wolf: [40, 172, 84], deer: [12, 178, 70] }
  function saddle(kind, x, y, dir = 1) {
    const q = SADDLE[kind]
    if (!q) return
    g.save()
    g.translate(x, y)
    g.scale(dir, 1)
    plain = 1
    wput('saddle-' + kind, -q[0] - q[2] / 2, -q[1], q[2])
    plain = 0
    g.restore()
  }
  // behind him: the body of the cape, pinned at the neck. It hangs when he stands and flies when he runs
  function wearBack(o, go) {
    if (worn(o, 'neck') !== 'cape') return
    const f = Math.sin(t * 3 + o.ph) * 0.05 * (0.3 + go)
    wput('cape', -70, 256, 240, -0.42 * (1 - go) + f, 0.93, 0.08)
  }
  // around his neck, over the coat
  function wearNeck(o, go) {
    const k = worn(o, 'neck')
    if (!k) return
    g.save()
    ink()
    if (k === 'bow') {
      cloth()
      for (const s of [-1, 1]) {
        g.beginPath()
        g.moveTo(166, 290)
        g.lineTo(166 + s * 34, 272)
        g.lineTo(166 + s * 34, 310)
        g.closePath()
        both()
      }
      g.beginPath()
      g.arc(166, 290, 8, 0, 7)
      both()
    } else if (k === 'scarf') {
      const f = Math.sin(t * 5 + o.ph) * 0.08 * (0.25 + go)
      wput('tails', -44, 262, 170, -0.5 * (1 - go) + f, 0.95, 0.2)
      wput('knot', 96, 258, 92)
    } else if (k === 'ruff') wput('ruff', 86, 250, 112)
    else if (k === 'cape') wput('collar', 88, 222, 110)
    g.restore()
  }
  // on his head and over his eyes. Drawn with the head, so it tips and bobs with it
  function wearHead(o) {
    const hat = worn(o, 'hat'),
      face = worn(o, 'face')
    if (face === 'wings') wput('wings', 78, 157, 120)
    else if (face === 'mono') wput('mono', 85, 191, 110)
    if (hat === 'top') wput('top', 84, 70, 136)
    else if (hat === 'cap') wput('cap', 90, 144, 136)
    else if (hat === 'crown') wput('crown', 96, 118, 116)
  }
  // buy it and put it on, or put on and take off what he already has
  function dress(id) {
    const it = WEAR.find(i => i[0] === id),
      w = closet()
    if (!it) return
    if (!w.own.includes(id)) {
      if (home.wheat < it[3]) return
      home.wheat -= it[3]
      w.own.push(id)
      w.on[it[4]] = id
      snd('score')
    } else w.on[it[4]] = w.on[it[4]] === id ? '' : id
    save()
    purse()
    hangers()
  }
  function hangers() {
    const w = closet()
    $('wpurse').textContent =
      `You have ${coins(home.wheat)}. Clothes change how Joey looks, nothing else.`
    $('wlist').innerHTML = Object.keys(SLOTS)
      .map(
        s =>
          `<div><span><b>${SLOTS[s]}</b><small></small></span></div>` +
          WEAR.filter(i => i[4] === s)
            .map(([id, name, note, cost]) => {
              const has = w.own.includes(id),
                on = w.on[s] === id
              return `<div><span><b>${name}</b><small>${note}</small></span><button data-wear="${id}" aria-pressed="${on}" ${!has && home.wheat < cost ? 'disabled' : ''}>${on ? 'Take off' : has ? 'Wear' : coins(cost)}</button></div>`
            })
            .join('')
      )
      .join('')
  }
  // Joey in the mirror, on the wardrobe card
  const mirror = puppet(0, 0, 1, { me: 1 })
  function mirrorDraw() {
    const c = $('wsee'),
      keep = g
    if ($('closet').hidden || !c.getContext) return
    g = c.getContext('2d')
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#fff'
    g.fillRect(0, 0, c.width, c.height)
    // from his ears to his waist
    g.setTransform(2.4, 0, 0, 2.4, c.width / 2 + 6, c.height + 150)
    rabbit(mirror)
    g = keep
  }

  // ---------- the garage, the car, and a drive by the sea ----------
  const GAR = 250 // how far the garage reaches past the house wall
  const garage = () => home.own.includes('garage')
  const garden = () => GARDEN.some(i => home.own.includes(i[0]))
  let panX = 30
  // where the house's left wall sits on screen. With a garage on a narrow screen, the view follows Joey
  function houseX(vw) {
    const left = (garden() ? 230 : 0) + (docked() ? DOCK : 0),
      right = garage() ? GAR : 0,
      world = left + ROOM + right
    const want =
      vw >= world + 60
        ? (vw - world) / 2 + left
        : Math.max(
            vw - ROOM - right - 30,
            Math.min(
              30 + left,
              // near the left wall the view runs on ahead, far enough to bring the dock in
              vw * (left ? 0.52 : 0.38) - P.x + (docked() ? Math.max(0, 200 - P.x) * 1.3 : 0)
            )
          )
    panX = left || right ? panX + (want - panX) * 0.12 : want
    return panX
  }
  // The owner's long black car, nose to the right, with its wheels turning in the arches.
  // x, y: the ground under its middle. The picture is 330 wide.
  function car(x, y, tilt, roll, k = 1) {
    g.save()
    g.translate(x, y)
    g.rotate(tilt)
    g.scale(k, k)
    const h = pic('car', -165, 330),
      w =
        IMG.carwheel ||
        (IMG.carwheel = Object.assign(new Image(), { src: IMGDIR + 'carwheel.png' }))
    if (h && w.complete && w.naturalWidth)
      for (const [wx, wy] of [
        [-116, -18.5],
        [76.5, -17],
      ]) {
        g.save()
        g.translate(wx, wy)
        g.rotate(roll)
        g.drawImage(w, -18.5, -18.5, 37, 37)
        g.restore()
      }
    g.restore()
  }
  // the garage against the house's right wall, door open
  function garageDraw() {
    if (!garage()) return
    const x = ROOM,
      h = 168
    g.save()
    g.lineJoin = 'round'
    g.fillStyle = '#fff'
    g.strokeStyle = '#000'
    g.lineWidth = 6
    g.fillRect(x, -h, GAR - 8, h)
    g.strokeRect(x, -h, GAR - 8, h)
    // the roof, and the dark inside
    g.fillStyle = '#000'
    g.beginPath()
    g.moveTo(x - 6, -h)
    g.lineTo(x + GAR + 4, -h)
    g.lineTo(x + GAR - 20, -h - 34)
    g.lineTo(x + 14, -h - 34)
    g.closePath()
    g.fill()
    g.fillStyle = '#e9e9e9'
    g.fillRect(x + 14, -h + 26, GAR - 36, h - 26)
    g.strokeRect(x + 14, -h + 26, GAR - 36, h - 26)
    // the rolled-up door
    g.fillStyle = '#000'
    for (let i = 0; i < 3; i++) g.fillRect(x + 14, -h + 26 + i * 7, GAR - 36, 3)
    if (home.own.includes('car')) car(x + GAR / 2 - 6, -3, 0, 0, 0.62)
    g.restore()
  }
  // ---------- water and the boat ----------
  const BLUE = ['#74bbef', '#3f9fe6', '#2c84cf', '#1c67af'],
    GREY = ['#dedede', '#c2c2c2', '#a2a2a2', '#828282']
  const mixc = (a, b, u) => {
    const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16)
    return `rgb(${[0, 1, 2].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * u)).join(',')})`
  }
  // Water: bands of scalloped waves, each rolling its own way, each with a white crest.
  // x1, w: its left edge and width. y: the surface. deep: how far down it is filled.
  // sc: how far the view has scrolled. u: 0 grey, 1 blue. Grey is for the estate, where colour
  // belongs to the animals. from, to: which bands, so a hull can sit between back and front.
  function water(x1, w, y, deep, sc, u, from = 0, to = 4) {
    g.save()
    g.beginPath()
    g.rect(x1, y - 30, w, deep + 30)
    g.clip()
    g.strokeStyle = '#fff'
    g.lineWidth = 2
    for (let i = from; i < to; i++) {
      const top = y + i * 15,
        L = 44 + i * 16,
        amp = 3.5 + i * 1.2,
        ph = sc + (calm ? 0 : t * (14 + i * 10) * (i % 2 ? -1 : 1)),
        x0 = x1 - ((((x1 + ph) % L) + L) % L)
      const crest = () => {
        g.moveTo(x0, top - amp)
        for (let x = x0; x < x1 + w + L; x += L)
          g.quadraticCurveTo(x + L / 2, top + amp * 1.6, x + L, top - amp)
      }
      g.fillStyle = mixc(GREY[i], BLUE[i], u)
      g.beginPath()
      crest()
      g.lineTo(x1 + w + L * 2, y + deep)
      g.lineTo(x0, y + deep)
      g.fill()
      g.beginPath()
      crest()
      g.stroke()
    }
    g.restore()
  }
  // The countess's launch, the owner's picture, nose to the right. A black and white copy is
  // made the first time it is wanted, for the estate.
  let BOAT = null
  function boatPic() {
    if (BOAT) return BOAT.ok ? BOAT : null
    const i = new Image()
    BOAT = { i, ok: 0 }
    i.onload = () => {
      const c = document.createElement('canvas')
      c.width = i.width
      c.height = i.height
      const x = c.getContext('2d')
      x.drawImage(i, 0, 0)
      try {
        const d = x.getImageData(0, 0, c.width, c.height)
        for (let k = 0; k < d.data.length; k += 4)
          d.data[k] =
            d.data[k + 1] =
            d.data[k + 2] =
              d.data[k] * 0.3 + d.data[k + 1] * 0.59 + d.data[k + 2] * 0.11
        x.putImageData(d, 0, 0)
      } catch {}
      BOAT.grey = c
      BOAT.ok = 1
    }
    i.src = IMGDIR + 'boat.png'
    return null
  }
  const BW = 260, // the boat is 260 units long
    BH = (BW * 302) / 1040,
    SUNK = 9 // how much of the hull is under the water
  // x, y: the water under its middle. u: 0 black and white, 1 in its own red.
  // man: Joey is at the wheel. He is drawn behind the side of the boat.
  function boatArt(x, y, tilt, u, man, k = 1) {
    const b = boatPic()
    g.save()
    g.translate(x, y)
    g.rotate(tilt)
    g.scale(k, k)
    if (b) {
      g.drawImage(b.grey, -BW / 2, SUNK - BH, BW, BH)
      if (u > 0) {
        g.globalAlpha = u
        g.drawImage(b.i, -BW / 2, SUNK - BH, BW, BH)
        g.globalAlpha = 1
      }
    }
    // the pennant on the stern: white on the estate, red away from it
    const fx = -99,
      fy = SUNK - 37,
      f = calm ? 0 : Math.sin(t * 7) * 3
    g.strokeStyle = '#000'
    g.lineJoin = 'round'
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(fx, fy)
    g.lineTo(fx - 7, fy - 30)
    g.stroke()
    g.fillStyle = mixc('#ffffff', RED, u)
    g.lineWidth = 1.5
    g.beginPath()
    g.moveTo(fx - 7, fy - 30)
    g.quadraticCurveTo(fx - 18, fy - 34 + f, fx - 31, fy - 28 - f)
    g.lineTo(fx - 23, fy - 22)
    g.lineTo(fx - 30, fy - 16 + f)
    g.quadraticCurveTo(fx - 17, fy - 21 + f, fx - 4.6, fy - 19.5)
    g.closePath()
    g.fill()
    g.stroke()
    if (man) {
      g.beginPath()
      g.rect(-BW, -600, BW * 2, 600 + SUNK - 44)
      g.clip()
      rabbit({ ...P, x: -8, h: -47, dir: 1, sit: 1, v: 0, dead: 0, hurt: 0, aim: 0, vy: 0 })
    }
    g.restore()
  }
  // a channel buoy. On the lake it is what a fence is on land: something to jump
  function buoyArt(x) {
    g.save()
    g.translate(x, calm ? 0 : Math.sin(t * 2.4 + x) * 2.5)
    g.rotate(calm ? 0 : Math.sin(t * 1.7 + x) * 0.08)
    g.fillStyle = '#000'
    g.strokeStyle = '#fff'
    g.lineWidth = 3
    g.lineJoin = 'round'
    g.beginPath()
    g.moveTo(-24, 8)
    g.lineTo(-9, -40)
    g.lineTo(9, -40)
    g.lineTo(24, 8)
    g.closePath()
    g.fill()
    g.stroke()
    g.fillStyle = '#fff'
    g.beginPath()
    g.moveTo(-17, -14)
    g.lineTo(-13.5, -25)
    g.lineTo(13.5, -25)
    g.lineTo(17, -14)
    g.fill()
    g.fillStyle = '#000'
    g.fillRect(-2, -54, 4, 14)
    g.beginPath()
    g.arc(0, -57, 5.5, 0, 7)
    g.fill()
    g.stroke()
    g.restore()
  }
  // the punt a guard stands in, out on the water
  function puntArt(x) {
    g.save()
    g.translate(x, calm ? 0 : Math.sin(t * 2 + x) * 1.5)
    g.fillStyle = '#000'
    g.strokeStyle = '#fff'
    g.lineWidth = 3
    g.lineJoin = 'round'
    g.beginPath()
    g.moveTo(-78, -12)
    g.lineTo(78, -12)
    g.lineTo(60, 12)
    g.lineTo(-60, 12)
    g.closePath()
    g.fill()
    g.stroke()
    g.restore()
  }
  // a jetty on posts, from a to b, its deck h above the water
  function jettyArt(a, b, h = 14) {
    g.fillStyle = '#000'
    for (let x = b - 10; x > a; x -= 58) g.fillRect(x - 5, -h, 10, h + 60)
    g.fillRect(a, -h - 8, b - a, 9)
    g.fillStyle = '#fff'
    g.fillRect(a, -h - 8, b - a, 2)
    g.fillStyle = '#000'
  }
  // how blue the lake is. Grey at the estate; the colour comes in as the estate drops behind
  const lake = () => (LV === RD && RD.water ? Math.max(0, Math.min(1, (P.x - 1700) / 3000)) : 0)
  // The dock at home, on the left of the grounds, once the boat has been brought back.
  const docked = () => !!(home.boat || (TK && TK.id === 'moored'))
  const DOCK = 300
  function dockDraw(ox) {
    const xr = -150 - (garden() ? 200 : 0),
      left = -ox - 20,
      deep = H / S + camY + 30
    if (xr <= left) return
    water(left, xr - left, 6, deep, 0, 1, 0, 1)
    jettyArt(xr - 150, xr + 12, 40)
    // a ladder down to the boat, and a lamp at the end
    g.fillRect(xr - 146, -84, 5, 44)
    g.beginPath()
    g.arc(xr - 143.5, -90, 9, 0, 7)
    g.fill()
    g.fillStyle = '#fff'
    g.beginPath()
    g.arc(xr - 143.5, -90, 4.5, 0, 7)
    g.fill()
    boatArt(
      xr - 150,
      20 + (calm ? 0 : Math.sin(t * 1.3) * 1.8),
      calm ? 0 : Math.sin(t * 1.1) * 0.012,
      1
    )
    water(left, xr - left, 6, deep, 0, 1, 1, 4)
  }

  // The drive. Nothing to win, nothing to lose, nobody to hide from.
  let DR = null
  const road = x => Math.sin(x / 310) * 30 + Math.sin(x / 113 + 1.3) * 12
  // sea: the same evening from the boat, out on blue water
  function drive(sea) {
    sea = sea === true
    if (sea ? !home.boat : !home.own.includes('car')) return
    clear()
    size()
    mode = 'drive'
    document.body.classList.remove('home')
    document.body.classList.add('drive')
    DR = { x: 0, v: 60, roll: 0, t: 0, sea }
    key.left = key.right = 0
    $('park').textContent = sea ? 'Sail home' : 'Drive home'
    $('tip').textContent = sea
      ? 'Hold right to open her up, left to drift. There is nothing to win here.'
      : 'Hold right to go faster, left to slow down. There is nothing to win here.'
    tune()
  }
  const sail = () => drive(true)
  function park() {
    document.body.classList.remove('drive')
    DR = null
    goHome()
    tune()
  }
  function driveStep(dt) {
    const want = key.right ? 250 : key.left ? 24 : 80
    DR.v += (want - DR.v) * Math.min(1, dt * 0.9)
    DR.x += DR.v * dt
    DR.roll += (DR.v * dt) / 16
    DR.t += dt
    if (DR.t > 9) $('tip').textContent = ''
  }
  function driveDraw() {
    const vw = W / S,
      vh = H / S,
      hz = vh * 0.5, // the horizon
      base = vh * (H < 480 ? 0.74 : 0.7),
      x0 = DR.x,
      sx = vw * 0.66,
      at = vw * 0.36 // where the car sits on screen
    g.setTransform(DPR * S, 0, 0, DPR * S, 0, 0)
    // the evening sky, darker overhead
    const sky = g.createLinearGradient(0, 0, 0, hz)
    sky.addColorStop(0, '#8d8d8d')
    sky.addColorStop(0.7, '#c9c9c9')
    sky.addColorStop(1, '#e4e4e4')
    g.fillStyle = sky
    g.fillRect(0, 0, vw, hz)
    // long thin clouds
    g.fillStyle = '#efefef'
    for (let i = 0; i < 5; i++) {
      const w = 150 + rnd(i * 7) * 170,
        x = ((i * 260 - x0 * 0.012 * (1 + i * 0.2)) % (vw + 400)) - 200,
        cx = x < -200 ? x + vw + 400 : x
      g.beginPath()
      g.ellipse(cx, hz * (0.2 + rnd(i * 3) * 0.45), w / 2, 5 + rnd(i) * 4, 0, 0, 7)
      g.fill()
    }
    // the sun, low and wide, cut by bands of sky where it meets the sea
    const r = Math.min(110, vw * 0.2),
      sy = hz - r * 0.35
    g.fillStyle = '#fff'
    g.beginPath()
    g.arc(sx, sy, r, 0, 7)
    g.fill()
    g.fillStyle = '#d6d6d6'
    for (let i = 0; i < 4; i++) g.fillRect(sx - r, hz - 8 - i * 15, r * 2, 2 + i * 1.2)
    // the sea
    const sea = g.createLinearGradient(0, hz, 0, vh)
    sea.addColorStop(0, DR.sea ? '#8cc8f2' : '#9c9c9c')
    sea.addColorStop(1, DR.sea ? '#2c84cf' : '#5a5a5a')
    g.fillStyle = sea
    g.fillRect(0, hz, vw, vh - hz)
    // the sun's path on the water, and glints either side of it
    g.fillStyle = '#fff'
    for (let i = 0; i < 16; i++) {
      const y = hz + 5 + i * i * 0.9 + i * 5,
        w = r * (1.5 - i * 0.07) * (0.7 + 0.3 * Math.sin(t * 1.6 + i * 1.9))
      g.fillRect(sx - w / 2 + Math.sin(t * 0.9 + i) * 6, y, w, 2 + i * 0.22)
    }
    g.fillStyle = '#e2e2e2'
    for (let i = 0; i < 26; i++) {
      const y = hz + 8 + rnd(i * 5 + 1) * (base - hz - 30),
        px = (rnd(i * 9 + 2) * (vw + 80) - x0 * 0.03 * (1 + (y - hz) * 0.012)) % (vw + 80),
        gx = px < 0 ? px + vw + 80 : px
      if (Math.sin(t * 1.4 + i * 2.4) > 0.1) g.fillRect(gx - 40, y, 10 + rnd(i) * 22, 1.6)
    }
    // a far headland with a lighthouse
    const far = x => hz + 4 - Math.max(0, 46 - Math.abs(x - (vw * 0.2 - x0 * 0.004)) * 0.16)
    g.fillStyle = '#b4b4b4'
    g.beginPath()
    g.moveTo(0, hz + 5)
    for (let x = 0; x <= vw * 0.6; x += 12) g.lineTo(x, far(x))
    g.lineTo(vw * 0.6, hz + 5)
    g.fill()
    const lx = vw * 0.2 - x0 * 0.004
    g.fillRect(lx - 4, hz - 72, 8, 32)
    g.fillRect(lx - 7, hz - 78, 14, 7)
    // gulls
    g.strokeStyle = '#000'
    g.lineWidth = 2
    for (let i = 0; i < 4; i++) {
      const gx =
          ((((i * 331 + t * (9 + i * 3) - x0 * 0.02) % (vw + 100)) + vw + 100) % (vw + 100)) - 50,
        gy = hz * (0.3 + i * 0.12) + Math.sin(t * 0.7 + i) * 8,
        f = Math.sin(t * 5 + i * 2) * 4
      g.beginPath()
      g.moveTo(gx - 9, gy - f)
      g.quadraticCurveTo(gx - 4, gy - 5, gx, gy)
      g.quadraticCurveTo(gx + 4, gy - 5, gx + 9, gy - f)
      g.stroke()
    }
    if (DR.sea) {
      // no road and no hills: waves, the boat among them, and its wake
      const y = base - 44,
        go = DR.v / 250,
        bob = calm ? 0 : Math.sin(t * 1.6) * 2.5
      water(0, vw, y, vh - y, x0, 1, 0, 2)
      g.fillStyle = '#fff'
      for (let i = 0; i < 7; i++) {
        const u = i / 7
        g.globalAlpha = (1 - u) * (0.35 + go * 0.6)
        g.beginPath()
        g.ellipse(
          at - 150 - i * 44 * (0.5 + go),
          y + 26 + Math.sin(t * 5 + i) * 2,
          30 - i * 2.5,
          5 + go * 5 * (1 - u),
          0,
          0,
          7
        )
        g.fill()
      }
      g.globalAlpha = 1
      boatArt(at, y + 26 + bob, (calm ? 0 : Math.sin(t * 1.3) * 0.015) - go * 0.07, 1, true, 1.2)
      water(0, vw, y + 4, vh - y, x0 * 1.25, 1, 2, 4)
      veil(H)
      return
    }
    // hills behind the road
    for (const [p, c, h, l, up] of [
      [0.18, '#7b7b7b', 60, 520, 46],
      [0.42, '#4a4a4a', 40, 330, 18],
    ]) {
      g.fillStyle = c
      g.beginPath()
      g.moveTo(0, vh)
      for (let x = 0; x <= vw + 16; x += 16)
        g.lineTo(x, base - up - h * (0.5 + 0.5 * Math.sin((x + x0 * p) / l + p * 9)))
      g.lineTo(vw + 16, vh)
      g.fill()
    }
    // the road, along the top of the nearest hill
    const top = x => base + road(x + x0 - at)
    g.fillStyle = '#000'
    g.beginPath()
    g.moveTo(0, vh)
    for (let x = 0; x <= vw + 10; x += 10) g.lineTo(x, top(x))
    g.lineTo(vw + 10, vh)
    g.fill()
    // its far edge as a thin white line, and white posts along it
    g.strokeStyle = '#fff'
    g.lineWidth = 2
    g.beginPath()
    for (let x = 0; x <= vw + 10; x += 10) g.lineTo(x, top(x) + 16)
    g.stroke()
    g.setLineDash([26, 30])
    g.lineDashOffset = x0
    g.lineWidth = 3
    g.beginPath()
    for (let x = 0; x <= vw + 10; x += 10) g.lineTo(x, top(x) + 34)
    g.stroke()
    g.setLineDash([])
    g.fillStyle = '#000'
    for (let i = Math.floor((x0 - at) / 150) - 1; i * 150 - x0 + at < vw + 60; i++) {
      const x = i * 150 - x0 + at
      if (rnd(i * 13 + 5) < 0.3) {
        g.save()
        g.translate(x, top(x) + 4)
        cypress(0, 90 + rnd(i) * 70, 20)
        g.restore()
      } else g.fillRect(x - 2, top(x) - 20, 4, 24)
    }
    const slope = (road(x0 + 8) - road(x0 - 8)) / 16
    car(at, top(at) + 2 + Math.sin(DR.roll * 0.7) * 0.6, Math.atan(slope), DR.roll)
    veil(H)
  }

  cv.addEventListener('pointerdown', e => {
    if (mode !== 'home') return
    const base = H - (H < 480 ? 66 : H < W ? 104 : Math.max(112, H * 0.2))
    petAt(e.clientX / S - panX, e.clientY / S - base / S - camY)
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
    } else if (['play', 'ride', 'home', 'room'].includes(mode) && !e.repeat) {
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
    story()
  }
  $('redo').onclick = () => {
    wake()
    rerun = false
    go(0)
  }
  $('job1').onclick = () => {
    wake()
    job()
  }
  $('chs').onclick = e => {
    const b = e.target.closest('[data-ch]')
    if (!b) return
    wake()
    rerun = true
    const i = CHAPTERS[+b.dataset.ch].at
    i ? go(i) : film()
  }
  $('night').onclick = () => job()
  $('pa').onclick = e => {
    const b = e.target.closest('button')
    if (!b || !picked) return
    wake()
    $('pick').hidden = true
    picked(b.dataset.k)
  }
  $('pk-joey').onclick = () => whoSet('joey')
  $('pk-diane').onclick = () => whoSet('diane')
  $('pk-dot').onclick = () => whoSet('dot')
  $('fate-cage').onclick = () => fate('cage')
  $('fate-home').onclick = () => fate('home')
  $('again').onclick = () => (flow < 0 ? job(pal) : go(flow + 1))
  $('house1').onclick = () => {
    wake()
    goHome()
  }
  $('house2').onclick = () => (flow < 0 ? goHome() : go(flow))
  // from the house, back to the first screen: chapters, settings, the leaderboard
  $('main').onclick = () => {
    TK = null
    clear()
    flow = -1
    mode = 'start'
    menu()
    $('start').hidden = false
    $('go').focus()
  }
  $('out').onclick = story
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
  $('wear').onclick = () => {
    key.left = key.right = 0
    hangers()
    $('closet').hidden = false
    $('wshut').focus()
  }
  $('wshut').onclick = () => {
    $('closet').hidden = true
    $('wshut').blur()
  }
  $('wlist').onclick = e => {
    const b = e.target.closest('[data-wear]')
    if (b) dress(b.dataset.wear)
  }
  $('drive').onclick = drive
  $('sail').onclick = sail
  $('park').onclick = park
  $('shut').onclick = () => {
    $('store').hidden = true
    $('shut').blur()
  }
  $('list').onclick = e => {
    const b = e.target.closest('[data-buy]')
    if (b) buy(b.dataset.buy)
  }
  // the settings card on the first screen shows the same two switches and the text size
  const opts = () => {
    $('o-snd').textContent = $('snd').textContent
    $('o-mus').textContent = $('mus').textContent
    $('o-mus').hidden = mute
    $('o-txt').textContent =
      `Text size: ${['small', 'medium', 'large'][home.text || 0] || home.text + 1}`
    $('o-say').style.fontSize = SIZES[home.text || 0] + 'px'
  }
  $('snd').onclick = () => {
    mute = !mute
    A.setMute(mute)
    $('snd').textContent = mute ? 'Sound off' : 'Sound on'
    $('snd').classList.toggle('off', mute)
    $('mus').hidden = mute
    $('snd').blur()
  }
  $('set').onclick = () => {
    opts()
    $('o-new').dataset.sure = ''
    $('o-new').textContent = 'Start a new game'
    $('o-new').hidden = !(home.done || home.ch)
    $('start').hidden = true
    $('opts').hidden = false
    $('o-x').focus()
  }
  $('o-x').onclick = () => {
    $('opts').hidden = true
    $('start').hidden = false
    $('set').focus()
  }
  $('o-snd').onclick = () => {
    $('snd').onclick()
    opts()
  }
  $('o-mus').onclick = () => {
    $('mus').onclick()
    opts()
  }
  $('o-txt').onclick = () => {
    biggerText()
    opts()
  }
  // Start a new game: everything saved on this device goes. Asked twice, because it cannot be undone
  $('o-new').onclick = () => {
    if ($('o-new').dataset.sure !== '1') {
      $('o-new').dataset.sure = '1'
      $('o-new').textContent = 'Tap again. Chapters, coins and animals are erased'
      return
    }
    window.WB_WIPED = true
    for (const k of ['warbunny-home', 'warbunny-best']) localStorage.removeItem(k)
    location.reload()
  }
  // Install app. Chrome and Edge offer a prompt; Safari and Firefox need the browser's own menu
  let offer = null
  const alone =
    matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
    navigator.standalone
  $('inst').hidden = !!alone
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault()
    offer = e
  })
  addEventListener('appinstalled', () => ($('inst').hidden = true))
  $('inst').onclick = async () => {
    if (offer) {
      offer.prompt()
      offer = null
      return
    }
    $('insay').hidden = false
    $('insay').textContent = /iphone|ipad|ipod/i.test(navigator.userAgent)
      ? 'In Safari, tap Share, then Add to Home Screen.'
      : 'Open your browser\'s menu and choose Install app or Add to Home screen.'
  }
  // music can be switched off on its own, and the choice is kept with the save
  const music = () => {
    A.setMusic(!home.quiet)
    $('mus').textContent = home.quiet ? 'Music off' : 'Music on'
    $('mus').classList.toggle('off', !!home.quiet)
  }
  $('mus').onclick = () => {
    wake()
    home.quiet = home.quiet ? 0 : 1
    save()
    music()
    $('mus').blur()
  }

  // Joey and the guards are both black rabbits in black coats. The guards get a white cross-belt
  // and waist belt, painted once onto their coat, so the two never read as the same figure.
  function uniform() {
    const i = IMG.gtorso,
      c = document.createElement('canvas')
    c.width = i.width
    c.height = i.height
    const x = c.getContext('2d')
    x.drawImage(i, 0, 0)
    x.globalCompositeOperation = 'source-atop'
    x.strokeStyle = '#fff'
    x.lineCap = 'butt'
    x.lineWidth = 15
    x.beginPath()
    x.moveTo(i.width * 0.2, i.height * 0.04)
    x.lineTo(i.width * 0.98, i.height * 0.6)
    x.stroke()
    x.lineWidth = 12
    x.beginPath()
    x.moveTo(0, i.height * 0.57)
    x.lineTo(i.width, i.height * 0.6)
    x.stroke()
    IMG.gtorso = c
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
      if (!window.WB_HEADLESS) uniform()
      addEventListener('resize', size)
      size()
      reset(true)
      ready = 1
      menu()
      music()
      let last = performance.now(),
        acc = 0
      const TICK = 1 / 60
      const loop = n => {
        acc += Math.min(0.1, (n - last) / 1000)
        last = n
        // whatever goes wrong in one frame, the next one is still asked for, so the game cannot freeze
        try {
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
            mirrorDraw()
          } else acc = 0
        } finally {
          requestAnimationFrame(loop)
        }
      }
      requestAnimationFrame(loop)
      if (location.hash === '#test' || window.WB_HEADLESS)
        window.__wb = {
          NIGHT,
          petAt,
          get mates() {
            return mates().map(m => m[0])
          },
          // each of them with the point under its feet
          get reach() {
            return mates()
          },
          // where a point of the house is on the page, for a test that taps it
          spot: (x, y) => {
            const base = H - (H < 480 ? 66 : H < W ? 104 : Math.max(112, H * 0.2))
            return [(x + panX) * S, (y + camY) * S + base]
          },
          replay,
          dress,
          drive,
          sail,
          park,
          get dr() {
            return DR
          },
          get rec() {
            return rec && { v: 1, date: rec.date, feat: rec.feat, who, pal, n: rec.n, ev: rec.ev }
          },
          step,
          draw,
          get home() {
            return home
          },
          goHome,
          go,
          job,
          named,
          story,
          unveil: () => (iris = 0),
          film,
          filmAt: v => (FT = v),
          nextLine,
          prevLine,
          endTalk,
          buy,
          shoot,
          boar,
          jump,
          total,
          hidden,
          key,
          get s() {
            return {
              P,
              G,
              B,
              C,
              wall: walls[0],
              walls,
              picks,
              carts,
              D,
              Hp,
              who,
              glare,
              aid,
              pal,
              mode,
              stats,
              splats,
              shots,
              tally,
              R,
              TK,
              flow,
              LV,
              eye: eye && eyeAt(),
              RM,
              loot,
              shut,
            }
          },
        }
    })
    .catch(e => {
      console.error(e)
      $('go').textContent = 'The art did not load. Reload the page.'
    })
})()
