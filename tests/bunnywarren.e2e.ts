import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import fs from 'fs'
import path from 'path'

// With #test in the address the computer does not wait, there is no sound and no offline copy.
const open = async (page: any) => {
  await page.goto('/game.html#test')
  await expect(page.locator('#go-cpu')).toBeVisible()
}
// Tap whatever the game offers until it is over: draw, or the first answer on the sheet.
const playOut = async (page: any) => {
  for (let n = 0; n < 1500; n++) {
    if (await page.locator('#sheet [data-ui=again]').count()) return
    if (await page.locator('#sheet:not([hidden])').count())
      await page.locator('#sheet button').first().click()
    // the computer can end the game between the check above and this tap, so a miss is not a failure
    else await page.click('#draw:enabled', { timeout: 1000 }).catch(() => {})
  }
  throw new Error('the game did not end')
}
const kept = (page: any, key: string) =>
  page.evaluate((k: string) => JSON.parse(localStorage.getItem(k) || 'null'), key)

test('a whole game against the computer plays to the end and is counted', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await open(page)
  await page.click('#go-cpu')
  await expect(page.locator('#left')).toHaveText('53 cards left')
  await playOut(page)
  await expect(page.locator('#sheet h2')).toHaveText(/built a warren/)
  const stats = await kept(page, 'bw-stats')
  expect(stats.games).toBe(1)
  expect(stats.wins + stats.last.filter((r: string) => r === 'L').length).toBe(1)
  expect(stats.streak).toBe(stats.wins)
  // the count is still there after the page is opened again
  await open(page)
  await expect(page.locator('#st-of')).toHaveText('Wins of 1')
  await expect(page.locator('#last li.w, #last li.l')).toHaveCount(1)
  expect(errors).toEqual([])
})

test('a game half played is kept, and leaving it for a new one is a loss', async ({ page }) => {
  await open(page)
  await page.click('#go-cpu')
  await page.click('#draw')
  // whatever the first card asked, the game has moved on from its first line
  await expect(page.locator('#say')).not.toHaveText('Your turn. Draw a card.')
  // the computer answers a moment after the player's card. Read the count once it is the
  // player's turn again, or the count read here can be one card ahead of the game that is kept
  await expect.poll(async () => (await kept(page, 'bw-game')).s.turn).toBe(0)
  const left = await page.locator('#left').textContent()
  await open(page)
  await expect(page.locator('#go-resume')).toBeVisible()
  await page.click('#go-resume')
  await expect(page.locator('#left')).toHaveText(left!)
  await page.click('#back')
  await page.click('#go-cpu')
  await expect(page.locator('#sheet')).toContainText('counts it as a loss')
  await page.click('#sheet [data-ui=new-cpu]')
  const stats = await kept(page, 'bw-stats')
  expect(stats).toMatchObject({ games: 1, wins: 0, streak: 0, last: ['L'] })
  await expect(page.locator('#left')).toHaveText('53 cards left')
})

test('two players share one phone, and their games are not counted as streaks', async ({
  page,
}) => {
  await open(page)
  await page.click('#go-pass')
  await expect(page.locator('#draw')).toHaveText('Player 1: draw a card')
  await expect(page.locator('#seat1 h2')).toHaveText('Player 2')
  await playOut(page)
  await expect(page.locator('#sheet h2')).toHaveText(/Player [12] built a warren!/)
  const game = await kept(page, 'bw-game')
  expect(game.score[0] + game.score[1]).toBe(1)
  expect(await kept(page, 'bw-stats')).toBeNull()
  await page.click('#sheet [data-ui=again]')
  await expect(page.locator('#chip')).toHaveText(/^(1 : 0|0 : 1)$/)
})

test('any number of carrots can be saved', async ({ page }) => {
  await open(page)
  await page.click('#go-pass')
  // put three carrots in Player 1's hand and one bunny in front of Player 2
  await page.evaluate(() => {
    const g = JSON.parse(localStorage.getItem('bw-game')!)
    const take = (t: string) =>
      g.s.deck.splice(
        g.s.deck.findIndex((c: any) => c.t === t),
        1
      )[0]
    for (let i = 0; i < 3; i++) take('carrot')
    g.s.seats[0].carrots = 3
    g.s.seats[1].b.red.push(take('bunny').v)
    g.s.deck.push(take('carrot'))
    localStorage.setItem('bw-game', JSON.stringify(g))
  })
  await open(page)
  await page.click('#go-resume')
  await expect(page.locator('#seat0')).toContainText('3 carrots saved')
  await page.click('#draw')
  await expect(page.locator('#sheet h2')).toHaveText('Player 1 drew a Carrot')
  await page.click('#sheet button:has-text("Save it")')
  await expect(page.locator('#seat0')).toContainText('4 carrots saved')
})

test('the table fits a small phone and the rules can be read', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await open(page)
  await page.click('#go-rules')
  await expect(page.locator('#rules')).toContainText('as many carrots as you like')
  await page.keyboard.press('Escape')
  await expect(page.locator('#rules')).toBeHidden()
  await page.click('#go-cpu')
  const box = await page.locator('#draw').boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(360)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})

test('the menu and the table pass the accessibility check', async ({ page }) => {
  await open(page)
  const check = async () =>
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
    ).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(', ')}`)
  expect(await check()).toEqual([])
  await page.click('#go-cpu')
  await page.click('#draw')
  expect(await check()).toEqual([])
})

test('Bunny Warren can be put on a home screen with its own name and icon', async ({ page }) => {
  await open(page)
  const href = await page.locator('link[rel=manifest]').getAttribute('href')
  const m = await page.evaluate(h => fetch(h!).then(r => r.json()), href)
  expect(m.name).toBe('Bunny Warren')
  // its own id, so a phone keeps it apart from War Bunny on the same site
  expect(m.id).toBe('/game')
  expect(m.start_url).toBe('/game')
  expect(m.display).toBe('standalone')
  expect(m.icons.map((i: any) => i.sizes)).toEqual(['192x192', '512x512', '512x512'])
  expect(m.icons.some((i: any) => i.purpose === 'maskable')).toBe(true)
  const touch = await page.locator('link[rel=apple-touch-icon]').getAttribute('href')
  const icons = [...m.icons.map((i: any) => [i.src, i.sizes]), [touch, '180x180']]
  for (const [src, sizes] of icons) {
    const got = await page.evaluate(
      s =>
        new Promise<string>(done => {
          const im = new Image()
          im.onload = () => done(`${im.naturalWidth}x${im.naturalHeight}`)
          im.onerror = () => done('missing')
          im.src = s
        }),
      src
    )
    expect(got, src).toBe(sizes)
  }
})

test('the offline copy lists every picture Bunny Warren has', async () => {
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8')
  const listed = sw
    .match(/const BW_ART =\s*'([^']+)'/)![1]
    .split(' ')
    .sort()
  const have = fs
    .readdirSync(path.join(__dirname, '..', 'images', 'bunnywarren'))
    .filter(f => f.endsWith('.png') && !f.startsWith('icon-'))
    .map(f => f.slice(0, -4))
    .sort()
  expect(listed).toEqual(have)
})

test('after one visit Bunny Warren opens and plays with no connection', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'Only Chromium can cut the connection under a service worker here'
  )
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('/game')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          // whatever the cache is called this week: sw.js renames it whenever a picture changes
          const name = (await caches.keys()).find(k => k.startsWith('warbunny-v'))
          if (!name) return 0
          const keys = await (await caches.open(name)).keys()
          return keys.filter(k => k.url.includes('/images/bunnywarren/')).length
        }),
      { timeout: 20000 }
    )
    .toBeGreaterThan(26)
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 10000 })
    .toBe(true)
  await context.setOffline(true)
  await page.reload()
  await page.click('#go-cpu')
  await page.click('#draw')
  await expect(page.locator('#drawn img')).toBeVisible()
  const ok = await page.evaluate(() =>
    Promise.all(
      [...document.querySelectorAll('#table img')].map(
        im => (im as HTMLImageElement).complete && (im as HTMLImageElement).naturalWidth > 0
      )
    )
  )
  expect(ok.every(Boolean)).toBe(true)
  expect(errors).toEqual([])
})
