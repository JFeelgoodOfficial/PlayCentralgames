// Bunny Warren: cards that move, and Clover, the rabbit across the table.
// Loaded after the game's own script by both copies of the game (index.html and game.html).
// It changes no rule. It wraps render(): it looks at where the cards were before a redraw and
// where they are after, and flies a copy of each card that moved. The game's timers are untouched,
// so a turn takes exactly as long as it did. With reduced motion on, nothing moves.
/* global G, COLORS, render:writable */
;(() => {
  const NAME = 'Clover'
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const base = render
  const SIDES = ['ai', 'player']
  let prev = null
  const hidden = {} // a card that is still in the air: its place stays empty until it lands
  let line = '',
    lineUntil = 0,
    lineTimer = 0,
    popped = ''

  const css = document.createElement('style')
  css.textContent =
    '.bw-ghost{position:fixed;z-index:9999;pointer-events:none;border-radius:6px;object-fit:contain;' +
    'box-shadow:0 8px 20px rgba(0,0,0,.45);transform-origin:0 0;will-change:transform}' +
    '.bw-say{display:inline-block;margin-left:.5rem;padding:.12rem .55rem;border-radius:12px 12px 12px 2px;' +
    'background:#fff;color:#3a2a1a;font-size:.72rem;font-weight:800;text-transform:none;letter-spacing:0;' +
    'vertical-align:middle;box-shadow:0 2px 6px rgba(0,0,0,.25)}' +
    '@media(prefers-reduced-motion:no-preference){.bw-say.bw-new{animation:bwSay .25s ease-out}}' +
    '@keyframes bwSay{from{transform:scale(.6);opacity:0}to{transform:none;opacity:1}}'
  document.head.appendChild(css)

  // ---------- where things are ----------
  const root = () => document.getElementById('game-root')
  const blocks = side => {
    const r = root()
    const area =
      r &&
      r.querySelector(
        side === 'ai' ? '.warren-area:not(.warren-area--player)' : '.warren-area--player'
      )
    return area ? [...area.querySelectorAll(side === 'ai' ? '.warren-row' : '.warren-col')] : []
  }
  const cardsIn = block => [...block.querySelectorAll('img.ws-card--ai, img.wc-card')]
  const drawnEl = () => root() && root().querySelector('.drawn-card-img-wrap')
  const box = el => (el ? el.getBoundingClientRect() : null)
  function measure() {
    const r = root()
    const m = {
      deck: box(r && r.querySelector('.deck-card-img')),
      drawn: box(drawnEl()),
      cards: {},
    }
    if (!m.drawn) m.drawn = box(r && r.querySelector('.drawn-card-empty'))
    for (const side of SIDES)
      blocks(side).forEach((b, i) => {
        m.cards[side + '-' + COLORS[i]] = cardsIn(b).map(el => ({ el, rect: box(el), src: el.src }))
      })
    return m
  }
  const snap = () => ({
    game: G,
    drawn: G.drawn,
    winner: G.winner,
    ai: { ...G.ai.bunnies },
    player: { ...G.player.bunnies },
    aiBonds: { ...G.ai.bonds },
    playerBonds: { ...G.player.bonds },
  })

  // ---------- a card in the air ----------
  function ghost(src, from, to, delay, time, frames) {
    if (!from || !to) return
    if (delay > 0) return void setTimeout(() => ghost(src, from, to, 0, time, frames), delay)
    const g = document.createElement('img')
    g.className = 'bw-ghost'
    g.alt = ''
    g.src = src
    g.style.cssText = `left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px`
    document.body.appendChild(g)
    const start = `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})`
    const a = g.animate(frames || [{ transform: start }, { transform: 'none' }], {
      duration: time,
      easing: 'cubic-bezier(.2,.8,.2,1)',
      fill: 'both',
    })
    a.onfinish = a.oncancel = () => g.remove()
  }
  const find = key => {
    if (key === 'drawn') return drawnEl()
    const [side, color, i] = key.split('-')
    const b = blocks(side)[COLORS.indexOf(color)]
    return b ? cardsIn(b)[+i] : null
  }
  // keeps a card's place empty until its copy has landed, however often the game redraws meanwhile
  function hide(key, ms, then) {
    hidden[key] = performance.now() + ms
    setTimeout(() => {
      if (performance.now() < hidden[key] - 5) return
      delete hidden[key]
      const el = find(key)
      if (!el) return
      el.style.visibility = ''
      if (then) then(el)
    }, ms)
  }
  function keepHidden() {
    const now = performance.now()
    for (const key in hidden) {
      const el = find(key)
      if (el && hidden[key] > now) el.style.visibility = 'hidden'
    }
  }

  function animate(old, now, before, after) {
    let wait = 0
    // a new card: its back slides off the deck, then it turns over
    if (now.drawn && now.drawn !== old.drawn && after.deck && after.drawn) {
      ghost('images/Back.png', after.deck, after.drawn, 0, 300)
      hide('drawn', 300, el =>
        el.animate(
          [
            { transform: 'rotateY(90deg) scale(.85)', opacity: 0.4 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 240, easing: 'ease-out' }
        )
      )
      wait = 700
    }
    for (const side of SIDES) {
      const other = side === 'ai' ? 'player' : 'ai'
      COLORS.forEach((c, ci) => {
        const d = now[side][c] - old[side][c]
        const there = after.cards[side + '-' + c] || []
        if (d > 0) {
          // bunnies arrive: carried over from the other warren, or down from the card just drawn
          const stolen = old[other][c] - now[other][c] === d
          const from = stolen ? before.cards[other + '-' + c] || [] : []
          for (let i = 0; i < d; i++) {
            const at = there[old[side][c] + i]
            if (!at) continue
            const start = stolen ? from[i] && from[i].rect : after.drawn || before.drawn
            if (!start) continue
            const delay = wait + i * 110
            ghost(at.src, start, at.rect, delay, 460)
            at.el.style.visibility = 'hidden'
            hide(`${side}-${c}-${old[side][c] + i}`, delay + 460)
          }
        } else if (d < 0 && now[other][c] === old[other][c]) {
          // the fox: they scatter
          ;(before.cards[side + '-' + c] || []).forEach((card, i) => {
            const dx = (Math.random() - 0.5) * 160,
              turn = (Math.random() - 0.5) * 70
            ghost(card.src, card.rect, card.rect, wait + i * 60, 620, [
              { transform: 'none', opacity: 1 },
              { transform: `translate(${dx}px,90px) rotate(${turn}deg) scale(.7)`, opacity: 0 },
            ])
          })
        }
        // a bond: the group it protects gives a little jump
        if (now[side + 'Bonds'][c] && !old[side + 'Bonds'][c]) {
          const b = blocks(side)[ci]
          if (b)
            b.animate(
              [{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }],
              { duration: 420, delay: wait, easing: 'ease-out' }
            )
        }
      })
    }
  }

  // ---------- Clover ----------
  const pick = a => a[Math.floor(Math.random() * a.length)]
  function say(text, ms = 3800) {
    line = text
    popped = ''
    lineUntil = performance.now() + ms
    clearTimeout(lineTimer)
    lineTimer = setTimeout(bubble, ms + 30)
  }
  function react(old, now) {
    if (!old || old.game !== now.game)
      return say(pick(['Your draw. Good luck!', 'Ready when you are.']))
    if (now.winner && !old.winner)
      return say(
        now.winner === 'ai'
          ? pick(['Four of a kind. Good game!', 'A full warren. Again?'])
          : pick(['Well played. Again?', 'You earned that one.']),
        60000
      )
    for (const c of COLORS) {
      const a = now.ai[c] - old.ai[c],
        p = now.player[c] - old.player[c]
      if (a > 0 && p === -a) return say(pick(['Mine now, thank you.', 'I will look after these.']))
      if (p > 0 && a === -p) return say(pick(['Hey! I was saving those.', 'Rude.']))
    }
    const lost = side => COLORS.some(c => now[side][c] < old[side][c])
    if (lost('ai')) return say(pick(['My bunnies!', 'That fox again.']))
    if (lost('player')) return say(pick(['Sorry about the fox.', 'They will come back.']))
    if (COLORS.some(c => now.aiBonds[c] && !old.aiBonds[c])) return say('Safe and sound.')
    if (COLORS.some(c => now.ai[c] === 3 && old.ai[c] < 3)) return say('One more…')
    if (COLORS.some(c => now.player[c] === 3 && old.player[c] < 3)) return say('Don\'t you dare.')
  }
  // what she says sits beside her name. The log already tells the same events to a screen reader
  function bubble() {
    const r = root()
    const label = r && r.querySelector('.game-area-label')
    if (!label) return
    const old = label.querySelector('.bw-say')
    const show = line && performance.now() < lineUntil
    if (old && (!show || old.textContent !== line)) old.remove()
    if (show && !label.querySelector('.bw-say')) {
      const s = document.createElement('span')
      // it pops in once, however often the game redraws while it is up
      s.className = line === popped ? 'bw-say' : 'bw-say bw-new'
      popped = line
      s.setAttribute('aria-hidden', 'true')
      s.textContent = line
      label.appendChild(s)
    }
  }

  // eslint-disable-next-line no-global-assign
  render = function () {
    if (!G) return base()
    const same = prev && prev.game === G
    const before = same && !calm ? measure() : null
    base()
    const now = snap()
    if (before && document.visibilityState === 'visible') animate(prev, now, before, measure())
    react(prev, now)
    prev = now
    keepHidden()
    bubble()
  }
  window.bunnyWarrenOpponent = NAME
})()
