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
