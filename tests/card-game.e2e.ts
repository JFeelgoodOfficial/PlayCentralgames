import { test, expect } from '@playwright/test'

test.describe('Bunny Warren — Online Card Game', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#play')
  })

  test('play section is present', async ({ page }) => {
    await expect(page.locator('#play')).toBeVisible()
  })

  test('online game UI renders on desktop', async ({ page }) => {
    await page.locator('#play').scrollIntoViewIfNeeded()
    await expect(page.getByRole('heading', { name: /Bunny Warren.*Online/i })).toBeVisible()
  })

  test('online game UI renders on mobile touch viewport', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Mobile-only test')
    await page.locator('#play').scrollIntoViewIfNeeded()
    await expect(page.locator('#play')).toBeVisible()
  })

  test('no interactive element inside play section has href="#"', async ({ page }) => {
    const anchors = page.locator('#play a')
    const count = await anchors.count()
    for (let i = 0; i < count; i++) {
      const href = await anchors.nth(i).getAttribute('href')
      expect(href).not.toBe('#')
    }
  })

  // the game is in two places: inside the homepage and on its own page
  for (const where of ['/#play', '/game']) {
    test(`the opponent has a name at ${where}`, async ({ page }) => {
      await page.goto(where)
      const root = page.locator('#game-root')
      await expect(root.locator('.game-area-label').first()).toContainText("Clover's Warren")
      await expect(root).not.toContainText(/\bAI\b/)
      // she says something when a game starts
      await expect(root.locator('.bw-say')).toHaveCount(1)
    })

    test(`a drawn card slides off the deck at ${where}`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', e => errors.push(e.message))
      await page.goto(where)
      await page.locator('#game-root').scrollIntoViewIfNeeded()
      const seen = await page.evaluate(async () => {
        ;(window as any).deckTap()
        // a copy of the card is in the air within a few frames of the draw
        for (let i = 0; i < 200; i++) {
          if (document.querySelector('.bw-ghost')) return true
          await new Promise(r => setTimeout(r, 16))
        }
        return false
      })
      expect(seen).toBe(true)
      // once both turns are over nothing is left in the air and no card is left hidden
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const G = (window as any).eval('G')
              if (G.turn !== 'player' || G.phase !== 'waiting') {
                const b = document.querySelector<HTMLButtonElement>(
                  '.actions-area button:not([disabled])'
                )
                if (b) b.click()
                return -1
              }
              return (
                document.querySelectorAll('.bw-ghost').length +
                [...document.querySelectorAll<HTMLElement>('#game-root img')].filter(
                  e => e.style.visibility === 'hidden'
                ).length
              )
            }),
          { timeout: 20000 }
        )
        .toBe(0)
      expect(errors).toEqual([])
    })
  }

  test('a whole game plays out with moving cards and no error', async ({ page }) => {
    test.setTimeout(120000)
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto('/game')
    // every wait in the game is made 20 times shorter, so a game takes seconds
    const r = await page.evaluate(async () => {
      const w = window as any
      const real = w.setTimeout.bind(w)
      w.setTimeout = (f: any, ms: number, ...a: any[]) => real(f, (ms || 0) / 20, ...a)
      w.startGame()
      let flew = 0
      const t0 = Date.now()
      let stuck = ''
      while (Date.now() - t0 < 90000) {
        const G = w.eval('G')
        stuck = G.phase + '/' + G.turn + '/' + G.deck.length + '/' + G.discard.length
        if (G.winner) return { winner: G.winner, flew, stuck }
        if (document.querySelector('.bw-ghost')) flew++
        if (G.phase === 'waiting' && G.turn === 'player') w.deckTap()
        else {
          const b = document.querySelector<HTMLButtonElement>(
            '.actions-area button:not([disabled])'
          )
          if (b) b.click()
        }
        await new Promise(res => real(res, 10))
      }
      return { winner: null, flew, stuck }
    })
    expect(r.winner, 'stopped at ' + r.stuck).toMatch(/player|ai/)
    expect(r.flew).toBeGreaterThan(5)
    await expect(page.locator('.win-banner')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('a Carrot with nothing to steal never leaves the player without a move', async ({
    page,
  }) => {
    await page.goto('/game')
    const r = await page.evaluate(() => {
      const w = window as any
      const G = w.eval('G')
      // a saved Carrot, an empty warren across the table, and a bunny on top of the deck
      G.player.carrot = true
      G.deck.push({ type: 'bunny', color: 'red', variant: 1 })
      w.playerDraw()
      const first = G.phase
      // then a second Carrot while the first is still saved
      w.startGame()
      const H = w.eval('G')
      H.player.carrot = true
      H.deck.push({ type: 'carrot' })
      w.playerDraw()
      return { first, second: H.phase, kept: H.player.carrot }
    })
    // neither stops at a choice whose every button is switched off
    expect(r.first).toBe('auto')
    expect(r.second).toBe('auto')
    expect(r.kept).toBe(true)
  })

  test('with reduced motion asked for, no card moves', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/game')
    const seen = await page.evaluate(async () => {
      ;(window as any).deckTap()
      for (let i = 0; i < 40; i++) {
        if (document.querySelector('.bw-ghost')) return true
        await new Promise(r => setTimeout(r, 16))
      }
      return false
    })
    expect(seen).toBe(false)
    await expect(page.locator('#game-root .game-area-label').first()).toContainText('Clover')
  })
})
