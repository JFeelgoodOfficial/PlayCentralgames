import { test, expect } from '@playwright/test'

// The game exposes window.__wb only when the address ends in #test.
const open = async (page: any) => {
  await page.goto('/warbunny.html#test')
  await page.waitForFunction(() => (window as any).__wb)
}

test('chapter 1 opens with a conversation and reaches the first level', async ({ page }) => {
  await open(page)
  await page.click('#go')
  await expect(page.locator('#talk')).toBeVisible()
  await page.click('#skip')
  expect(await page.evaluate(() => (window as any).__wb.s.mode)).toBe('play')
})

test('every step of the chapter runs and draws without an error', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await open(page)
  const steps = await page.evaluate(() => {
    const w = window as any
    w.__stop = 1
    const seen: string[] = []
    for (let i = 0; i < w.FLOW.length; i++) {
      w.__wb.go(i)
      seen.push(w.__wb.s.mode)
      const end = w.__wb.s.LV ? w.__wb.s.LV.end : 0
      // walk the camera over the whole level, so every object is drawn at least once
      for (let x = 100; w.__wb.s.mode === 'play' && x < end; x += 60) {
        w.__wb.s.P.x = x
        w.__wb.s.P.hp = 3
        w.__wb.step(1 / 60)
        for (let k = 0; k < 6; k++) w.__wb.draw()
      }
      for (let k = 0; k < 120; k++) { w.__wb.step(1 / 60); w.__wb.draw() }
    }
    return seen
  })
  expect(steps).toEqual(['talk', 'play', 'play', 'talk', 'ride', 'talk', 'home'])
  expect(errors).toEqual([])
})

test('wheat buys something for the house and is remembered', async ({ page }) => {
  await open(page)
  await page.evaluate(() => { const w = (window as any).__wb; w.home.wheat = 10; w.goHome() })
  await page.click('#shop')
  await page.click('[data-buy=rug]')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('warbunny-home') || '{}'))
  expect(saved.wheat).toBe(7)
  expect(saved.own).toContain('rug')
})

test('conversations show one line at a time, with a speaker, Back and a goal', async ({ page }) => {
  await open(page)
  await page.click('#go')
  await expect(page.locator('#count')).toHaveText('1 of 13')
  await expect(page.locator('#back')).toBeDisabled()
  await page.click('#next')
  await expect(page.locator('#who')).toHaveText('Florian')
  await expect(page.locator('#face')).toBeVisible()
  await page.click('#back')
  await expect(page.locator('#count')).toHaveText('1 of 13')
  for (let i = 0; i < 12; i++) await page.click('#next')
  await expect(page.locator('#who')).toHaveText('Your goal')
  await expect(page.locator('#say')).toHaveClass('goal')
  await page.click('#next')
  expect(await page.evaluate(() => (window as any).__wb.s.mode)).toBe('play')
})

test('dialog text is at least 20px and the chosen size is remembered', async ({ page }) => {
  await open(page)
  await page.click('#go')
  const px = () => page.locator('#say').evaluate(e => parseFloat(getComputedStyle(e).fontSize))
  const first = await px()
  expect(first).toBeGreaterThanOrEqual(20)
  await page.click('#bigger')
  expect(await px()).toBeGreaterThan(first)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('warbunny-home') || '{}'))
  expect(saved.text).toBe(1)
})

test('every line of dialog is short enough to read at a glance', async ({ page }) => {
  await open(page)
  const long = await page.evaluate(() =>
    Object.values((window as any).TALKS as Record<string, string[][]>)
      .flat()
      .filter(l => l[1].length > 80 || l[1].split(/[.!?]+\s/).length > 3)
      .map(l => l[1])
  )
  expect(long).toEqual([])
})

test('a level replays the same way from the same inputs', async ({ page }) => {
  await open(page)
  const run = () =>
    page.evaluate(() => {
      const w = window as any
      w.__stop = 1
      w.__wb.job()
      w.__wb.key.right = 1
      for (let i = 0; i < 900; i++) {
        if (i === 200 || i === 420) w.__wb.jump()
        if (i === 300) w.__wb.shoot()
        if (i === 500) w.__wb.boar()
        w.__wb.step(1 / 60)
      }
      w.__wb.key.right = 0
      const s = w.__wb.s
      return JSON.stringify([s.P.x, s.P.hp, s.tally, s.splats.map((q: any) => [q.x, q.y, q.life])])
    })
  const a = await run()
  expect(await run()).toBe(a)
})
