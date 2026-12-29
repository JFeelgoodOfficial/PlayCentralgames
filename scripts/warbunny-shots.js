// Saves a sheet of War Bunny's main screens at desktop and phone size, for looking over by eye.
// Start the site first (npx serve . -l 3000), then: node scripts/warbunny-shots.js
/* eslint-env node */
/* global window */
const { chromium } = require('@playwright/test')
const fs = require('fs')

const BASE = process.env.BASE_URL || 'http://localhost:3000'
const pickFirst = 'document.querySelector("#pick:not([hidden]) #pa button")?.click()'
// [name, what to run in the page, how long to wait]
const SHOTS = [
  ['start', '', 300],
  ['film', 'document.getElementById("go").click()', 800],
  ['field', '__wb.go(1); __wb.s.P.x = 900', 900],
  ['fence', '__wb.go(1); __wb.s.P.x = 1450', 900],
  ['boar ride', '__wb.go(4)', 2000],
  ['sunrise', '__wb.go(15)', 2000],
  ['ballroom', `__wb.go(34); ${pickFirst}; __wb.s.P.x = 1500`, 900],
  ['gallery', `__wb.go(51); ${pickFirst}; __wb.s.P.x = 1500`, 900],
  ['boathouse', '__wb.go(58)', 900],
  ['lake', '__wb.go(59); __wb.s.P.x = 5000', 900],
  [
    'house',
    '__wb.home.wheat = 9999; __wb.home.floors = 7; __wb.home.boat = 1; __wb.home.own.push("garage", "car", "gbench"); __wb.goHome(); __wb.s.P.x = 40',
    1800,
  ],
  ['shop', 'document.getElementById("shop").click()', 600],
  [
    'wardrobe',
    'document.getElementById("shut").click(); document.getElementById("wear").click()',
    600,
  ],
  ['sail', 'document.getElementById("wshut").click(); __wb.sail()', 2000],
]

;(async () => {
  const browser = await chromium.launch(
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}
  )
  fs.mkdirSync('test-results', { recursive: true })
  for (const [tag, w, h, cols] of [
    ['desktop', 1280, 720, 3],
    ['phone', 390, 844, 7],
  ]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } })
    page.on('pageerror', e => console.log(tag, 'error:', String(e)))
    const pics = []
    for (const [name, run, wait] of SHOTS) {
      // each screen starts from a fresh page, so one cannot leave something behind for the next
      if (!['shop', 'wardrobe', 'sail'].includes(name)) {
        await page.goto(BASE + '/warbunny.html#test')
        await page.waitForFunction(() => window.__wb)
      }
      if (run) await page.evaluate(run)
      await page.waitForTimeout(wait)
      pics.push([name, (await page.screenshot()).toString('base64')])
    }
    const k = tag === 'phone' ? 0.6 : 0.5
    const sheet = await browser.newPage({
      viewport: {
        width: Math.ceil(cols * w * k),
        height: Math.ceil(Math.ceil(SHOTS.length / cols) * (h * k + 24)),
      },
    })
    await sheet.setContent(
      '<body style="margin:0;display:flex;flex-wrap:wrap;font:14px sans-serif">' +
        pics
          .map(
            ([n, p]) =>
              `<figure style="margin:0"><figcaption style="height:24px;line-height:24px;padding-left:6px">${n}</figcaption><img src="data:image/png;base64,${p}" width="${w * k}" height="${h * k}"></figure>`
          )
          .join('')
    )
    await sheet.screenshot({ path: `test-results/warbunny-${tag}.png` })
    console.log(`test-results/warbunny-${tag}.png`)
    await page.close()
  }
  await browser.close()
})()
