import { test, expect } from '@playwright/test'

test.describe('Play Central Games — Homepage', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('page title contains Play Central Games', async ({ page }) => {
    await expect(page).toHaveTitle(/Play Central Games/i)
  })

  test('the welcome names the site and each logo goes to its game', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: 'Play Central Games' })).toBeVisible()
    for (const [name, id] of [
      ['War Bunny', 'warbunny'],
      ['Bunny Warren', 'bunny-warren'],
      ['Grocery Run', 'grocery-run'],
    ]) {
      await page.locator('.game-logos').getByRole('link', { name }).click()
      await expect(page).toHaveURL(new RegExp(`#${id}$`))
      await expect(page.locator(`#${id}`)).toBeInViewport()
    }
  })

  test('War Bunny is the first game, with a 13+ label and a link to play', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 2, name: 'War Bunny' })).toBeVisible()
    await expect(page.locator('#warbunny .wb-age')).toHaveText(/13\+/)
    await expect(page.locator('#warbunny a.wb-play')).toHaveAttribute('href', '/warbunny')
  })

  test('Bunny Warren sits below War Bunny', async ({ page }) => {
    const wb = await page.locator('#warbunny').boundingBox()
    const bw = await page.locator('#bunny-warren').boundingBox()
    expect(bw!.y).toBeGreaterThan(wb!.y + wb!.height - 1)
  })

  test('Grocery Run sits below Bunny Warren with a 13+ label and a link', async ({ page }) => {
    const bw = await page.locator('#bunny-warren').boundingBox()
    const gr = await page.locator('#grocery-run').boundingBox()
    expect(gr!.y).toBeGreaterThan(bw!.y + bw!.height - 1)
    await expect(page.locator('#grocery-run .section-label')).toHaveText(/13\+/)
    await expect(page.locator('#grocery-run a.play-btn')).toHaveAttribute('href', '/groceryrun/')
  })

  test('the sold-out card game offers no buy button', async ({ page }) => {
    await expect(page.locator('#buy .btn-buy')).toBeDisabled()
    await expect(page.getByText(/Buy Bunny Warren/i)).toHaveCount(0)
  })

  test('Bunny Warren section heading renders', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Bunny Warren Card Game/i })).toBeVisible()
  })

  test('nav links are present and not broken', async ({ page }) => {
    const navLinks = page.locator('nav a')
    const count = await navLinks.count()
    expect(count).toBeGreaterThan(0)

    for (let i = 0; i < count; i++) {
      const href = await navLinks.nth(i).getAttribute('href')
      expect(href).not.toBe('#')
      expect(href).not.toBeNull()
    }
  })

  test('no image has a broken src', async ({ page }) => {
    const images = page.locator('img')
    const count = await images.count()
    for (let i = 0; i < count; i++) {
      const src = await images.nth(i).getAttribute('src')
      expect(src).not.toBeNull()
      expect(src).not.toBe('')
    }
  })

  test('zero console errors on load', async ({ page }) => {
    const errors: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await page.goto('/')
    expect(errors).toHaveLength(0)
  })

  test('rules section is visible', async ({ page }) => {
    await page.locator('#rules').scrollIntoViewIfNeeded()
    await expect(page.locator('#rules')).toBeVisible()
    await expect(page.getByRole('heading', { name: /How to Play/i })).toBeVisible()
  })

  test('buy section renders', async ({ page }) => {
    await page.locator('#buy').scrollIntoViewIfNeeded()
    await expect(page.locator('#buy')).toBeVisible()
  })

  test('about section renders', async ({ page }) => {
    await page.locator('#about').scrollIntoViewIfNeeded()
    await expect(page.locator('#about')).toBeVisible()
    await expect(page.getByRole('heading', { name: /Why We Make Games/i })).toBeVisible()
  })
})
