/* global module */
// Bunny Warren's rules, and nothing else: no screen, no sound, no storage.
// The page, the computer player and the tests all run this one file.
// docs/bunnywarren/RULES.md says in words what this file does.
const BW = (() => {
  const COLORS = ['red', 'blue', 'green', 'orange']
  const ANIMALS = ['Horse', 'Pig', 'Sheep', 'Alpaca', 'Chicken', 'Cow']
  // a player may hold any number of carrots, but only two bonds
  const MAX_BONDS = 2

  const shuffle = (a, rand) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }

  // 53 cards: 16 bunnies, 8 carrots, 4 bonds, 1 fox, 24 farm animals
  const fullDeck = () => {
    const d = []
    for (const c of COLORS) for (let v = 1; v <= 4; v++) d.push({ t: 'bunny', c, v })
    for (let i = 0; i < 8; i++) d.push({ t: 'carrot' })
    for (let i = 0; i < 4; i++) d.push({ t: 'bond' })
    d.push({ t: 'fox' })
    for (const a of ANIMALS) for (let i = 0; i < 4; i++) d.push({ t: 'animal', a })
    return d
  }

  const seat = () => ({
    b: { red: [], blue: [], green: [], orange: [] },
    bonded: { red: false, blue: false, green: false, orange: false },
    carrots: 0,
    bonds: 0,
  })

  // The whole game is this one plain object, so it can be saved and loaded as it is.
  const newGame = (seats, rand = Math.random) => ({
    seats: Array.from({ length: seats }, seat),
    deck: shuffle(fullDeck(), rand),
    discard: [],
    turn: 0,
    phase: 'draw', // 'draw', 'ask' or 'over'
    drawn: null,
    ask: null,
    skipPre: false,
    winner: null,
    winColor: null,
    draws: 0,
  })

  // every group seat i could steal: other players' groups that are not bonded
  const targets = (s, i) => {
    const out = []
    s.seats.forEach((p, j) => {
      if (j === i) return
      for (const c of COLORS)
        if (p.b[c].length && !p.bonded[c]) out.push({ seat: j, color: c, n: p.b[c].length })
    })
    return out
  }
  // every group seat i could bond: two or more bunnies, not bonded yet
  const bondable = (s, i) =>
    COLORS.filter(c => s.seats[i].b[c].length >= 2 && !s.seats[i].bonded[c])

  const endTurn = (s, ev) => {
    s.drawn = null
    s.ask = null
    s.phase = 'draw'
    s.turn = (s.turn + 1) % s.seats.length
    ev.push({ t: 'turn', seat: s.turn })
  }
  const win = (s, ev, color) => {
    s.drawn = null
    s.ask = null
    s.phase = 'over'
    s.winner = s.turn
    s.winColor = color
    ev.push({ t: 'win', seat: s.turn, color })
  }

  // the drawn card takes effect
  const resolve = (s, ev) => {
    const i = s.turn,
      me = s.seats[i],
      card = s.drawn
    if (card.t === 'bunny') {
      me.b[card.c].push(card.v)
      const n = me.b[card.c].length
      ev.push({ t: 'bunny', seat: i, color: card.c, n })
      return n >= 4 ? win(s, ev, card.c) : endTurn(s, ev)
    }
    if (card.t === 'carrot') {
      if (targets(s, i).length) {
        s.phase = 'ask'
        s.ask = { kind: 'carrot' }
        return
      }
      me.carrots++
      ev.push({ t: 'saved', seat: i, card: 'carrot', auto: true })
      return endTurn(s, ev)
    }
    if (card.t === 'bond') {
      if (bondable(s, i).length) {
        s.phase = 'ask'
        s.ask = { kind: 'bond' }
        return
      }
      if (me.bonds < MAX_BONDS) {
        me.bonds++
        ev.push({ t: 'saved', seat: i, card: 'bond', auto: true })
      } else {
        s.discard.push(card)
        ev.push({ t: 'discarded', seat: i, card: 'bond' })
      }
      return endTurn(s, ev)
    }
    // the fox: every other player loses each group that is not bonded
    const lost = []
    s.seats.forEach((p, j) => {
      if (j === i) return
      for (const c of COLORS) {
        if (!p.b[c].length || p.bonded[c]) continue
        lost.push({ seat: j, color: c, n: p.b[c].length })
        // scattered bunnies go to the discard pile, so they come back when it is shuffled
        for (const v of p.b[c]) s.discard.push({ t: 'bunny', c, v })
        p.b[c] = []
      }
    })
    s.discard.push(card)
    ev.push({ t: 'fox', seat: i, lost })
    endTurn(s, ev)
  }

  // Before the drawn card takes effect, a saved carrot or bond may be played first.
  const prompt = (s, ev) => {
    const i = s.turn,
      me = s.seats[i],
      card = s.drawn
    if (!s.skipPre) {
      const carrot = me.carrots > 0 && card.t !== 'carrot' && targets(s, i).length > 0
      const bond = me.bonds > 0 && card.t !== 'bond' && bondable(s, i).length > 0
      if (carrot || bond) {
        s.phase = 'ask'
        s.ask = { kind: 'pre', carrot, bond }
        return
      }
    }
    resolve(s, ev)
  }

  const draw = (s, ev, rand) => {
    if (!s.deck.length) {
      s.deck = shuffle(s.discard, rand)
      s.discard = []
      ev.push({ t: 'reshuffle' })
    }
    const card = s.deck.pop()
    s.drawn = card
    s.draws++
    s.skipPre = false
    ev.push({ t: 'drew', seat: s.turn, card })
    if (card.t === 'animal') {
      s.discard.push(card)
      return endTurn(s, ev)
    }
    prompt(s, ev)
  }

  const answer = (s, a, ev) => {
    const i = s.turn,
      me = s.seats[i],
      ask = s.ask
    if (ask.kind === 'pre') {
      if (a.type === 'saved' && a.card === 'carrot' && ask.carrot)
        s.ask = { kind: 'steal', from: 'saved' }
      else if (a.type === 'saved' && a.card === 'bond' && ask.bond)
        s.ask = { kind: 'protect', from: 'saved' }
      else if (a.type === 'play') {
        s.skipPre = true
        s.ask = null
        resolve(s, ev)
      }
    } else if (ask.kind === 'carrot') {
      if (a.type === 'use') s.ask = { kind: 'steal', from: 'drawn' }
      else if (a.type === 'save') {
        me.carrots++
        ev.push({ t: 'saved', seat: i, card: 'carrot' })
        endTurn(s, ev)
      }
    } else if (ask.kind === 'steal') {
      if (a.type === 'back') {
        if (ask.from === 'saved') {
          s.ask = null
          prompt(s, ev)
        } else s.ask = { kind: 'carrot' }
        return
      }
      if (a.type !== 'pick') return
      const hit = targets(s, i).find(t => t.seat === a.seat && t.color === a.color)
      if (!hit) return
      const from = s.seats[hit.seat]
      me.b[hit.color] = me.b[hit.color].concat(from.b[hit.color])
      from.b[hit.color] = []
      s.discard.push({ t: 'carrot' })
      if (ask.from === 'saved') me.carrots--
      ev.push({ t: 'stole', seat: i, from: hit.seat, color: hit.color, n: hit.n })
      if (me.b[hit.color].length >= 4) {
        // the card that was waiting behind a saved carrot is never played
        if (ask.from === 'saved') s.discard.push(s.drawn)
        return win(s, ev, hit.color)
      }
      if (ask.from === 'saved') {
        s.ask = null
        prompt(s, ev)
      } else endTurn(s, ev)
    } else if (ask.kind === 'bond') {
      if (a.type === 'use') s.ask = { kind: 'protect', from: 'drawn' }
      else if (a.type === 'save') {
        if (me.bonds < MAX_BONDS) {
          me.bonds++
          ev.push({ t: 'saved', seat: i, card: 'bond' })
        } else {
          s.discard.push({ t: 'bond' })
          ev.push({ t: 'discarded', seat: i, card: 'bond' })
        }
        endTurn(s, ev)
      }
    } else if (ask.kind === 'protect') {
      if (a.type === 'back') {
        if (ask.from === 'saved') {
          s.ask = null
          prompt(s, ev)
        } else s.ask = { kind: 'bond' }
        return
      }
      if (a.type !== 'pick' || !bondable(s, i).includes(a.color)) return
      // the bond card stays on the group for the rest of the game
      me.bonded[a.color] = true
      if (ask.from === 'saved') me.bonds--
      ev.push({ t: 'bonded', seat: i, color: a.color })
      if (ask.from === 'saved') {
        s.ask = null
        prompt(s, ev)
      } else endTurn(s, ev)
    }
  }

  // One move. It changes the game and returns what happened, in order, for the screen to tell.
  // A move that is not allowed changes nothing and returns an empty list.
  const step = (s, a, rand = Math.random) => {
    const ev = []
    if (s.phase === 'draw') {
      if (a.type === 'draw') draw(s, ev, rand)
    } else if (s.phase === 'ask') answer(s, a, ev)
    return ev
  }

  // The computer player: given the game on its turn, the move it makes.
  const ai = (s, rand = Math.random) => {
    if (s.phase === 'draw') return { type: 'draw' }
    const i = s.turn,
      me = s.seats[i],
      ask = s.ask
    // the best group to steal: one that wins outright, else the biggest
    const best = () => {
      let top = null
      for (const t of targets(s, i)) {
        const wins = me.b[t.color].length + t.n >= 4
        if (!top || (wins && !top.wins) || (wins === top.wins && t.n > top.n)) top = { ...t, wins }
      }
      return top
    }
    const biggest = () =>
      bondable(s, i).reduce((a, c) => (!a || me.b[c].length > me.b[a].length ? c : a), null)
    if (ask.kind === 'pre') {
      const t = ask.carrot ? best() : null
      if (t && (t.wins || t.n >= 3 || (t.n >= 2 && rand() < 0.5)))
        return { type: 'saved', card: 'carrot' }
      if (ask.bond && (s.drawn.t === 'fox' || rand() < 0.6)) return { type: 'saved', card: 'bond' }
      return { type: 'play' }
    }
    if (ask.kind === 'carrot') {
      const t = best()
      return t.wins || t.n >= 3 || (t.n >= 2 && rand() < 0.55) ? { type: 'use' } : { type: 'save' }
    }
    if (ask.kind === 'steal') {
      const t = best()
      return { type: 'pick', seat: t.seat, color: t.color }
    }
    if (ask.kind === 'bond') return { type: 'use' }
    return { type: 'pick', color: biggest() }
  }

  // how many cards the game holds, wherever they are. It is always 53.
  const count = s =>
    s.deck.length +
    s.discard.length +
    (s.drawn && s.drawn.t !== 'animal' ? 1 : 0) +
    s.seats.reduce(
      (n, p) =>
        n +
        p.carrots +
        p.bonds +
        COLORS.reduce((m, c) => m + p.b[c].length + (p.bonded[c] ? 1 : 0), 0),
      0
    )

  return { COLORS, ANIMALS, MAX_BONDS, fullDeck, newGame, targets, bondable, step, ai, count }
})()

if (typeof module !== 'undefined') module.exports = BW
