// Bunny Warren's rules, played by the rules file itself with no browser.
const test = require('node:test')
const assert = require('node:assert')
const BW = require('../../bunnywarren-game/rules.js')

// the same numbers every run, so a failure can be played again
const dice = seed => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}
// every move the player whose turn it is may make
const moves = s => {
  if (s.phase === 'draw') return [{ type: 'draw' }]
  const a = s.ask
  if (a.kind === 'pre')
    return [
      ...(a.carrot ? [{ type: 'saved', card: 'carrot' }] : []),
      ...(a.bond ? [{ type: 'saved', card: 'bond' }] : []),
      { type: 'play' },
    ]
  if (a.kind === 'carrot' || a.kind === 'bond') return [{ type: 'use' }, { type: 'save' }]
  if (a.kind === 'steal')
    return [
      ...BW.targets(s, s.turn).map(t => ({ type: 'pick', seat: t.seat, color: t.color })),
      { type: 'back' },
    ]
  return [...BW.bondable(s, s.turn).map(color => ({ type: 'pick', color })), { type: 'back' }]
}

test('the deck is 16 bunnies, 8 carrots, 4 bonds, 1 fox and 24 animals', () => {
  const by = {}
  for (const c of BW.fullDeck()) by[c.t] = (by[c.t] || 0) + 1
  assert.deepStrictEqual(by, { bunny: 16, carrot: 8, bond: 4, fox: 1, animal: 24 })
})

test('500 games of random moves all end, and no card is ever lost or made', () => {
  for (let g = 0; g < 500; g++) {
    const rand = dice(g + 1)
    const s = BW.newGame(2, rand)
    let n = 0
    while (s.phase !== 'over') {
      assert.ok(++n < 20000, `game ${g} did not end`)
      const m = moves(s)
      // "back" is taken rarely, or two players could go round for ever
      const pick = m.length > 1 && rand() < 0.9 ? m.slice(0, -1) : m
      BW.step(s, pick[Math.floor(rand() * pick.length)], rand)
      assert.strictEqual(BW.count(s), 53, `game ${g}, move ${n}`)
    }
    assert.ok(s.seats[s.winner].b[s.winColor].length >= 4)
  }
})

test('the computer player finishes 300 games against itself', () => {
  const wins = [0, 0]
  for (let g = 0; g < 300; g++) {
    const rand = dice(9000 + g)
    const s = BW.newGame(2, rand)
    let n = 0
    while (s.phase !== 'over') {
      assert.ok(++n < 20000, `game ${g} did not end`)
      assert.notStrictEqual(BW.step(s, BW.ai(s, rand), rand).length + (s.phase === 'ask'), 0)
      assert.strictEqual(BW.count(s), 53)
    }
    wins[s.winner]++
  }
  assert.ok(wins[0] > 60 && wins[1] > 60, `one seat nearly always wins: ${wins}`)
})

// a game with the next cards to be drawn chosen by the test
const rigged = (...next) => {
  const s = BW.newGame(2, dice(1))
  for (const card of [...next].reverse()) {
    const at = s.deck.findIndex(d => JSON.stringify(d) === JSON.stringify(card))
    s.deck.push(s.deck.splice(at, 1)[0])
  }
  return s
}
const give = (s, seat, color, ...vs) => {
  for (const v of vs) {
    s.deck.splice(
      s.deck.findIndex(d => d.t === 'bunny' && d.c === color && d.v === v),
      1
    )
    s.seats[seat].b[color].push(v)
  }
}

test('a player can save as many carrots as they draw', () => {
  const s = rigged(
    { t: 'carrot' },
    { t: 'animal', a: 'Cow' },
    { t: 'carrot' },
    { t: 'animal', a: 'Pig' },
    { t: 'carrot' }
  )
  give(s, 1, 'red', 1)
  for (let k = 0; k < 3; k++) {
    BW.step(s, { type: 'draw' })
    assert.strictEqual(s.ask.kind, 'carrot')
    BW.step(s, { type: 'save' })
    if (k < 2) BW.step(s, { type: 'draw' })
  }
  assert.strictEqual(s.seats[0].carrots, 3)
  assert.strictEqual(BW.count(s), 53)
})

test('a saved carrot can be played before the drawn card, and can win', () => {
  const s = rigged({ t: 'bunny', c: 'blue', v: 1 })
  give(s, 0, 'red', 1, 2)
  give(s, 1, 'red', 3, 4)
  s.seats[0].carrots = 1
  s.deck.splice(
    s.deck.findIndex(d => d.t === 'carrot'),
    1
  )
  BW.step(s, { type: 'draw' })
  assert.deepStrictEqual(s.ask, { kind: 'pre', carrot: true, bond: false })
  BW.step(s, { type: 'saved', card: 'carrot' })
  const ev = BW.step(s, { type: 'pick', seat: 1, color: 'red' })
  assert.strictEqual(s.phase, 'over')
  assert.strictEqual(s.winner, 0)
  assert.strictEqual(ev.at(-1).t, 'win')
  assert.strictEqual(BW.count(s), 53)
})

test('the fox scatters every group that is not bonded, back to the discard pile', () => {
  const s = rigged({ t: 'fox' })
  give(s, 1, 'red', 1, 2)
  give(s, 1, 'blue', 1, 2, 3)
  s.seats[1].bonded.blue = true
  s.deck.splice(
    s.deck.findIndex(d => d.t === 'bond'),
    1
  )
  const ev = BW.step(s, { type: 'draw' })
  assert.deepStrictEqual(s.seats[1].b.red, [])
  assert.deepStrictEqual(s.seats[1].b.blue, [1, 2, 3])
  assert.strictEqual(s.discard.filter(d => d.t === 'bunny' && d.c === 'red').length, 2)
  assert.deepStrictEqual(ev.find(e => e.t === 'fox').lost, [{ seat: 1, color: 'red', n: 2 }])
  assert.strictEqual(BW.count(s), 53)
})

test('a bonded group cannot be stolen, and only two bonds can be saved', () => {
  const s = rigged({ t: 'carrot' })
  give(s, 1, 'green', 1, 2)
  s.seats[1].bonded.green = true
  assert.deepStrictEqual(BW.targets(s, 0), [])
  const ev = BW.step(s, { type: 'draw' })
  // nothing to steal, so the carrot is saved without asking
  assert.strictEqual(s.seats[0].carrots, 1)
  assert.strictEqual(ev[1].auto, true)

  const t = rigged({ t: 'bond' })
  t.seats[0].bonds = 2
  const got = BW.step(t, { type: 'draw' })
  assert.strictEqual(t.seats[0].bonds, 2)
  assert.strictEqual(got[1].t, 'discarded')
})

test('a move that is not allowed changes nothing', () => {
  const s = BW.newGame(2, dice(3))
  const before = JSON.stringify(s)
  assert.deepStrictEqual(BW.step(s, { type: 'pick', color: 'red' }), [])
  assert.deepStrictEqual(BW.step(s, { type: 'save' }), [])
  assert.strictEqual(JSON.stringify(s), before)
})
