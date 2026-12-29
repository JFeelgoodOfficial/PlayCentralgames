/* global BW, gaEvent */
// Bunny Warren's screen: what is shown, what is tapped, and what is kept on this device.
// The rules themselves are in rules.js. This file never decides what a card does.
;(() => {
  const $ = id => document.getElementById(id)
  // tests open the page with #test: no waiting, no sound, no offline copy
  const TEST = location.hash.includes('test')
  const WAIT = TEST ? 0 : 1400
  const NAMES = { red: 'Red', blue: 'Blue', green: 'Green', orange: 'Orange' }
  const PRE = { red: 'rb', blue: 'pb', green: 'gb', orange: 'ob' }
  const ART = '/images/bunnywarren/'

  // What is kept in this browser: the counts, the game in progress and the sound switch.
  // Nothing is sent anywhere. privacy.html says so, and must change if this does.
  const read = (key, or) => {
    try {
      const v = JSON.parse(localStorage.getItem(key))
      return v === null ? or : v
    } catch {
      return or
    }
  }
  const write = (key, v) => {
    try {
      localStorage.setItem(key, JSON.stringify(v))
    } catch {
      // storage is off or full: the game still plays, it just is not kept
    }
  }
  const stats = Object.assign(
    { games: 0, wins: 0, streak: 0, best: 0, last: [] },
    read('bw-stats', {})
  )
  let game = read('bw-game', null)
  if (game && !(game.s && game.s.seats && game.s.deck)) game = null
  let sound = read('bw-sound', true)
  let timer = null
  let asking = null // a question from the menu, not from the rules

  const track = (name, more) => {
    if (typeof gaEvent === 'function') gaEvent(name, more)
  }

  // ── sound ──
  let ac = null
  const TUNES = {
    draw: [[520, 0, 0.07]],
    bunny: [
      [660, 0, 0.09],
      [880, 0.09, 0.12],
    ],
    animal: [[220, 0, 0.12]],
    stole: [
      [440, 0, 0.08],
      [330, 0.08, 0.08],
      [550, 0.16, 0.14],
    ],
    bonded: [
      [523, 0, 0.1],
      [659, 0.1, 0.1],
      [784, 0.2, 0.16],
    ],
    fox: [
      [180, 0, 0.25, 'sawtooth'],
      [140, 0.2, 0.3, 'sawtooth'],
    ],
    win: [
      [523, 0, 0.12],
      [659, 0.12, 0.12],
      [784, 0.24, 0.12],
      [1047, 0.36, 0.3],
    ],
    lose: [
      [392, 0, 0.2],
      [330, 0.2, 0.2],
      [262, 0.4, 0.35],
    ],
  }
  const play = name => {
    if (!sound || TEST) return
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)()
      for (const [hz, at, len, type] of TUNES[name]) {
        const o = ac.createOscillator(),
          g = ac.createGain(),
          t = ac.currentTime + at
        o.type = type || 'triangle'
        o.frequency.value = hz
        g.gain.setValueAtTime(0.001, t)
        g.gain.linearRampToValueAtTime(0.12, t + 0.015)
        g.gain.exponentialRampToValueAtTime(0.001, t + len)
        o.connect(g)
        g.connect(ac.destination)
        o.start(t)
        o.stop(t + len + 0.05)
      }
    } catch {
      // no sound on this device
    }
  }

  // ── words ──
  const solo = () => game.mode === 'cpu'
  const who = i => (solo() ? (i === 0 ? 'You' : 'The computer') : `Player ${i + 1}`)
  const whose = i => (solo() ? (i === 0 ? 'your' : 'the computer\'s') : `Player ${i + 1}'s`)
  const seatName = i => (solo() ? (i === 0 ? 'You' : 'Computer') : `Player ${i + 1}`)
  const cap = t => t[0].toUpperCase() + t.slice(1)
  const many = n => (n === 1 ? '1 bunny' : `${n} bunnies`)
  const label = c =>
    c.t === 'bunny'
      ? `${NAMES[c.c]} Bunny`
      : c.t === 'carrot'
        ? 'Carrot'
        : c.t === 'bond'
          ? 'Bunny Bond'
          : c.t === 'fox'
            ? 'Fox'
            : c.a
  const a = c =>
    c.t === 'fox' ? 'the Fox' : `${/^[AEIOU]/.test(label(c)) ? 'an' : 'a'} ${label(c)}`
  const pic = c =>
    ART + (c.t === 'bunny' ? PRE[c.c] + c.v : c.t === 'animal' ? c.a.toLowerCase() : c.t) + '.png'
  const list = names =>
    names.length < 3
      ? names.join(' and ')
      : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`

  // Turn what the rules say happened into the line under the cards, and the sounds.
  const tell = events => {
    for (const e of events) {
      if (e.t === 'reshuffle') game.pre = 'The discard pile was shuffled back in. '
      else if (e.t === 'drew') {
        game.say = `${game.pre || ''}${who(e.seat)} drew ${a(e.card)}.`
        game.pre = ''
        game.show = { seat: e.seat, card: e.card }
        game.fresh = true
        if (e.card.t === 'animal') game.say += ' Nothing happens.'
        play(e.card.t === 'animal' ? 'animal' : 'draw')
      } else if (e.t === 'bunny') {
        game.say += ` That makes ${e.n} ${NAMES[e.color]}.${e.n === 3 ? ' One more wins.' : ''}`
        play('bunny')
      } else if (e.t === 'saved')
        game.say += e.auto
          ? e.card === 'carrot'
            ? ' Nothing to steal yet, so it is saved.'
            : ' No group of two yet, so it is saved.'
          : ' Saved for later.'
      else if (e.t === 'discarded') game.say += ' Two bonds are already saved, so it is discarded.'
      else if (e.t === 'stole') {
        game.say += ` ${who(e.seat)} stole ${many(e.n)} from ${whose(e.from)} ${NAMES[e.color]} group.`
        play('stole')
      } else if (e.t === 'bonded') {
        game.say += ` ${cap(whose(e.seat))} ${NAMES[e.color]} bunnies are bonded.`
        play('bonded')
      } else if (e.t === 'fox') {
        const seats = [...new Set(e.lost.map(l => l.seat))]
        game.say += e.lost.length
          ? seats
              .map(
                j =>
                  ` ${cap(whose(j))} ${list(e.lost.filter(l => l.seat === j).map(l => NAMES[l.color]))} bunnies scatter.`
              )
              .join('')
          : ' It found nothing to take.'
        play('fox')
      }
    }
  }

  // ── the menu ──
  const unfinished = () => game && game.s.phase !== 'over'
  const home = () => {
    clearTimeout(timer)
    $('table').hidden = true
    $('home').hidden = false
    $('sheet').hidden = true
    $('st-streak').textContent = stats.streak
    $('st-best').textContent = stats.best
    $('st-wins').textContent = stats.wins
    $('st-of').textContent = `Wins of ${stats.games}`
    const last = stats.last.slice(-10)
    $('last').innerHTML = Array.from({ length: 10 }, (_, i) => {
      const r = last[i - (10 - last.length)]
      return r
        ? `<li class="${r === 'W' ? 'w' : 'l'}"><span class="sr-only">${r === 'W' ? 'Won' : 'Lost'}</span><span aria-hidden="true">${r}</span></li>`
        : '<li class="none"><span class="sr-only">Not played yet</span></li>'
    }).join('')
    $('go-resume').hidden = !unfinished()
    $('go-resume').textContent =
      unfinished() && !solo() ? 'Continue your two-player game' : 'Continue your game'
    $('go-cpu').className = unfinished() ? 'btn' : 'btn main'
  }

  const record = won => {
    stats.games++
    if (won) {
      stats.wins++
      stats.streak++
      stats.best = Math.max(stats.best, stats.streak)
    } else stats.streak = 0
    stats.last = [...stats.last, won ? 'W' : 'L'].slice(-10)
    write('bw-stats', stats)
  }

  const start = (mode, score) => {
    game = {
      mode,
      s: BW.newGame(2),
      say: mode === 'cpu' ? 'Your turn. Draw a card.' : 'Player 1 goes first. Draw a card.',
      show: null,
      counted: false,
      score: score || [0, 0],
    }
    track('game_start', { mode })
    open()
  }
  // Leaving a game against the computer half played counts as a loss, or closing the page
  // would be a way to keep a streak. The player is told before it happens.
  const begin = mode => {
    if (!unfinished()) return start(mode)
    const losing = solo() && game.s.draws > 0
    asking = {
      title: 'Start a new game?',
      body: losing
        ? 'You have a game against the computer in progress. Starting a new one counts it as a loss.'
        : 'You have a game in progress. Starting a new one ends it.',
      opts: [
        { label: 'Continue that game', main: true, ui: 'resume' },
        { label: 'Start new', ui: `new-${mode}` },
      ],
    }
    sheet()
  }
  const open = () => {
    asking = null
    $('home').hidden = true
    $('table').hidden = false
    settle()
  }

  // ── the table ──
  const seat = i => {
    const p = game.s.seats[i]
    const chips =
      (p.carrots
        ? `<span class="chipx"><img src="${ART}carrot.png" alt="">${p.carrots === 1 ? '1 carrot saved' : `${p.carrots} carrots saved`}</span>`
        : '') +
      (p.bonds
        ? `<span class="chipx">${p.bonds === 1 ? '1 bond saved' : `${p.bonds} bonds saved`}</span>`
        : '')
    const cols = BW.COLORS.map(c => {
      const n = p.b[c].length,
        bonded = p.bonded[c],
        hot = n === 3
      const pips = [0, 1, 2, 3]
        .map(j =>
          j < n
            ? `<span class="pip"><img src="${ART}${PRE[c]}${p.b[c][j]}.png" alt=""></span>`
            : '<span class="pip"><i></i></span>'
        )
        .join('')
      return `<li class="col c-${c}${bonded ? ' bonded' : ''}${hot ? ' hot' : ''}"><span class="colhead"><i></i>${NAMES[c]}<span class="n">${n}/4</span></span><span class="pips">${pips}</span><span class="note">${bonded ? 'Bonded' : hot ? 'One more' : ''}</span></li>`
    }).join('')
    const el = $(`seat${i}`)
    el.className = `seat${game.s.phase !== 'over' && game.s.turn === i ? ' on' : ''}`
    el.innerHTML = `<div class="seathead"><h2>${seatName(i)}</h2>${chips}</div><ul class="cols">${cols}</ul>`
  }

  const waiting = () => solo() && game.s.phase === 'draw' && game.s.turn === 1
  const table = () => {
    const s = game.s
    $('mode').textContent = solo() ? 'Against the computer' : 'Two players'
    $('turn').textContent =
      s.phase === 'over'
        ? 'Game over'
        : solo()
          ? s.turn === 0
            ? 'Your turn'
            : 'Computer\'s turn'
          : `Player ${s.turn + 1}'s turn`
    $('chip').textContent = solo()
      ? `Streak ${stats.streak}`
      : `${game.score[0]} : ${game.score[1]}`
    $('chip').setAttribute(
      'aria-label',
      solo()
        ? `Win streak ${stats.streak}`
        : `Player 1 has won ${game.score[0]}, Player 2 has won ${game.score[1]}`
    )
    seat(1)
    seat(0)
    $('left').textContent = s.deck.length === 1 ? '1 card left' : `${s.deck.length} cards left`
    const d = $('drawn')
    if (game.show) {
      d.className = `face${game.fresh ? ' flip' : ''}`
      d.innerHTML = `<small>${who(game.show.seat)} drew</small><span><img src="${pic(game.show.card)}" alt=""></span><b>${label(game.show.card)}</b>`
    } else {
      d.className = 'none'
      d.textContent = 'Your card lands here'
    }
    game.fresh = false
    $('say').textContent = game.say
    const b = $('draw'),
      can = s.phase === 'draw' && !waiting()
    b.disabled = !can && !waiting()
    b.className = waiting() ? 'wait' : ''
    b.textContent = waiting()
      ? 'Computer\'s turn. Tap to skip.'
      : s.phase === 'over'
        ? 'Game over'
        : s.phase === 'ask'
          ? 'Choose below'
          : solo()
            ? 'Draw a card'
            : `Player ${s.turn + 1}: draw a card`
    $('deck').disabled = !can
    $('snd').setAttribute('aria-pressed', String(sound))
    $('snd-on').toggleAttribute('hidden', !sound)
    $('snd-off').toggleAttribute('hidden', sound)
    sheet()
  }

  // What the sheet asks: a question from the rules, the end of the game, or one from the menu.
  const question = () => {
    if (asking) return asking
    if (!game || $('table').hidden) return null
    const s = game.s,
      i = s.turn
    if (s.phase === 'over') {
      const w = s.winner
      return {
        title: solo()
          ? w === 0
            ? 'You built a warren!'
            : 'The computer built a warren'
          : `Player ${w + 1} built a warren!`,
        body: `Four ${NAMES[s.winColor]} bunnies.${solo() ? (w === 0 ? ' Your streak grows.' : ' Your streak goes back to zero.') : ''}`,
        four: s.seats[w].b[s.winColor].slice(0, 4).map(v => `${ART}${PRE[s.winColor]}${v}.png`),
        nums: solo()
          ? [
              [stats.streak, 'Win streak'],
              [stats.best, 'Best streak'],
              [stats.wins, `Wins of ${stats.games}`],
            ]
          : [
              [game.score[0], 'Player 1'],
              [game.score[1], 'Player 2'],
            ],
        opts: [
          { label: 'Play again', main: true, ui: 'again' },
          { label: 'Menu', ui: 'home' },
        ],
      }
    }
    if (s.phase !== 'ask') return null
    const k = s.ask.kind,
      me = s.seats[i]
    const lead = solo() ? '' : `Player ${i + 1}: `
    const drew = solo() ? 'You drew' : `Player ${i + 1} drew`
    if (k === 'pre')
      return {
        title: `${drew} ${a(s.drawn)}`,
        body: `${lead}you have something saved. Play it first, or go straight to your card.`,
        opts: [
          ...(s.ask.carrot
            ? [
                {
                  label: 'Use a saved carrot',
                  sub: 'Steal a group first',
                  act: { type: 'saved', card: 'carrot' },
                },
              ]
            : []),
          ...(s.ask.bond
            ? [
                {
                  label: 'Use a saved bond',
                  sub: 'Protect a group first',
                  act: { type: 'saved', card: 'bond' },
                },
              ]
            : []),
          { label: 'Just play the card', main: true, act: { type: 'play' } },
        ],
      }
    if (k === 'carrot')
      return {
        title: `${drew} a Carrot`,
        body: 'Steal a whole colour group now, or keep the carrot for later. You can save as many as you like. Bonded groups can\'t be stolen.',
        opts: [
          { label: 'Steal now', main: true, act: { type: 'use' } },
          { label: 'Save it', act: { type: 'save' } },
        ],
      }
    if (k === 'steal')
      return {
        title: 'Steal which group?',
        body: `${lead}the whole group moves to your warren.`,
        opts: [
          ...BW.targets(s, i).map(t => ({
            label: NAMES[t.color],
            sub: many(t.n),
            color: t.color,
            act: { type: 'pick', seat: t.seat, color: t.color },
          })),
          { label: 'Back', act: { type: 'back' } },
        ],
      }
    if (k === 'bond')
      return {
        title: `${drew} a Bunny Bond`,
        body: 'Bond a group of two or more. A bonded group is safe from the Fox and from carrots.',
        opts: [
          { label: 'Bond now', main: true, act: { type: 'use' } },
          { label: me.bonds < BW.MAX_BONDS ? 'Save it' : 'Discard it', act: { type: 'save' } },
        ],
      }
    return {
      title: 'Protect which group?',
      body: `${lead}a bonded group stays bonded for the rest of the game.`,
      opts: [
        ...BW.bondable(s, i).map(c => ({
          label: NAMES[c],
          sub: many(me.b[c].length),
          color: c,
          act: { type: 'pick', color: c },
        })),
        { label: 'Back', act: { type: 'back' } },
      ],
    }
  }

  let shown = ''
  const sheet = () => {
    const q = question(),
      el = $('sheet')
    if (!q) {
      el.hidden = true
      shown = ''
      return
    }
    const opts = q.opts
      .map(
        (o, n) =>
          `<button type="button" class="opt${o.main ? ' main' : ''}${o.color ? ` c-${o.color}` : ''}${q.opts.length % 2 && n === q.opts.length - 1 ? ' wide' : ''}" ${o.ui ? `data-ui="${o.ui}"` : `data-act='${JSON.stringify(o.act)}'`}>${o.color ? '<i></i>' : ''}<span>${o.label}${o.sub ? `<small>${o.sub}</small>` : ''}</span></button>`
      )
      .join('')
    el.innerHTML =
      `<h2 id="sheet-h">${cap(q.title)}</h2><p>${cap(q.body)}</p>` +
      (q.four
        ? `<div class="four">${q.four.map(src => `<img src="${src}" alt="">`).join('')}</div>`
        : '') +
      (q.nums
        ? `<dl class="nums">${q.nums.map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join('')}</dl>`
        : '') +
      `<div class="opts">${opts}</div>`
    el.hidden = false
    // a new question takes the keyboard, so it can be answered without the mouse
    if (shown !== q.title) el.querySelector('button').focus({ preventScroll: true })
    shown = q.title
  }

  // After every move: count a finished game once, keep the game, draw it, and let the computer go.
  const settle = () => {
    const s = game.s
    if (s.phase === 'over' && !game.counted) {
      game.counted = true
      if (solo()) record(s.winner === 0)
      else game.score[s.winner]++
      play(solo() && s.winner !== 0 ? 'lose' : 'win')
      track('game_complete', {
        mode: game.mode,
        outcome: solo() ? (s.winner === 0 ? 'player_win' : 'ai_win') : `player_${s.winner + 1}_win`,
        draws: s.draws,
        winning_color: s.winColor,
      })
    }
    write('bw-game', game)
    table()
    clearTimeout(timer)
    if (waiting()) timer = setTimeout(computer, WAIT)
  }
  const move = act => {
    tell(BW.step(game.s, act))
    settle()
  }
  const computer = () => {
    clearTimeout(timer)
    if (!waiting()) return
    let guard = 0
    do tell(BW.step(game.s, BW.ai(game.s)))
    while (game.s.phase !== 'over' && game.s.turn === 1 && ++guard < 50)
    settle()
  }

  // ── taps ──
  const draw = () => {
    if (waiting()) return computer()
    if (game.s.phase === 'draw') move({ type: 'draw' })
  }
  $('draw').onclick = draw
  $('deck').onclick = draw
  $('back').onclick = home
  $('snd').onclick = () => {
    sound = !sound
    write('bw-sound', sound)
    table()
  }
  $('go-cpu').onclick = () => begin('cpu')
  $('go-pass').onclick = () => begin('pass')
  $('go-resume').onclick = open
  $('go-rules').onclick = () => {
    $('rules').hidden = false
    $('rules-ok').focus()
  }
  $('rules-ok').onclick = () => {
    $('rules').hidden = true
    $('go-rules').focus()
  }
  $('rules').onclick = e => {
    if (e.target === $('rules')) $('rules-ok').click()
  }
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('rules').hidden) $('rules-ok').click()
  })
  $('sheet').onclick = e => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.act) return move(JSON.parse(b.dataset.act))
    const ui = b.dataset.ui
    if (ui === 'home') home()
    else if (ui === 'resume') open()
    else if (ui === 'again') start(game.mode, game.score)
    else if (ui.startsWith('new-')) {
      if (solo() && game.s.draws > 0) record(false)
      start(ui.slice(4))
    }
  }

  // Install the app. Chrome and Edge offer a prompt; Safari and Firefox need the browser's own menu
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

  home()
})()
