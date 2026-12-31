import { test, expect } from '@playwright/test'
import fs from 'fs'
import path from 'path'

// The game exposes window.__wb only when the address ends in #test.
const open = async (page: any) => {
  await page.goto('/warbunny.html#test')
  await page.waitForFunction(() => (window as any).__wb)
}

test('chapter 1 opens with a conversation and reaches the first level', async ({ page }) => {
  await open(page)
  await page.click('#go')
  await expect(page.locator('#talk')).toBeVisible()
  // the first skip leaves the film, the second leaves the conversation
  await page.click('#skip')
  await page.click('#skip')
  expect(await page.evaluate(() => (window as any).__wb.s.mode)).toBe('play')
})

test('every step of the chapter runs and draws without an error', async ({ page }) => {
  // this walks every level of every chapter, so it grows with the game
  test.setTimeout(120000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await open(page)
  const steps = await page.evaluate(() => {
    const w = window as any
    w.__stop = 1
    const seen: string[] = []
    for (let i = 0; i < w.FLOW.length; i++) {
      w.__wb.go(i)
      // once Diane has joined, a mission first asks who goes
      if (!document.getElementById('pick')!.hidden)
        (document.querySelector('#pa button') as HTMLElement).click()
      seen.push(w.__wb.s.mode)
      const end = w.__wb.s.LV ? w.__wb.s.LV.end : 0
      // walk the camera over the whole level, so every object is drawn at least once
      for (let x = 100; w.__wb.s.mode === 'play' && x < end; x += 60) {
        w.__wb.s.P.x = x
        w.__wb.s.P.hp = 3
        w.__wb.step(1 / 60)
        w.__wb.draw()
      }
      for (let k = 0; k < 120; k++) {
        w.__wb.step(1 / 60)
        w.__wb.draw()
      }
    }
    return seen
  })
  expect(steps).toEqual([
    'talk',
    'play',
    'play',
    'talk',
    'ride',
    'talk',
    'home', // Chapter 1
    'home',
    'play',
    'talk',
    'talk',
    'home', // Chapter 2
    'home',
    'play',
    'talk',
    'ride',
    'home',
    'home', // Chapter 3
    'home',
    'ride',
    'play',
    'talk',
    'home', // Chapter 4
    'home',
    'play',
    'talk',
    'home', // Chapter 5
    'home',
    'play',
    'talk',
    'play',
    'home',
    'home', // Chapter 6
    'home',
    'play',
    'talk',
    'home', // Chapter 7
    'home',
    'play',
    'talk',
    'home', // Chapter 8
    'home',
    'play',
    'talk',
    'home',
    'home', // Chapter 9
    'home',
    'play',
    'talk',
    'home', // Chapter 10
    'home',
    'play',
    'talk',
    'end', // the choice
    'home',
    'home', // Chapter 11
    'home',
    'play',
    'talk',
    'ride',
    'home',
    'home', // Chapter 12
  ])
  expect(errors).toEqual([])
})

test('coins buy something for the house and are remembered', async ({ page }) => {
  await open(page)
  await page.evaluate(() => {
    const w = (window as any).__wb
    w.home.wheat = 10
    w.goHome()
  })
  await page.click('#shop')
  // the money is coins on screen: wheat is what the job is about, not what Joey is paid in
  await expect(page.locator('#purse')).toHaveText(
    'You have 10 coins. Every 50 points on a job earns 1.'
  )
  await expect(page.locator('[data-buy=lamp]')).toHaveText('6 coins')
  await expect(page.locator('#score svg')).toHaveAttribute('aria-label', 'Coins')
  expect(await page.locator('#shop-list, #board, #purse, #score').allInnerTexts()).not.toContain(
    'wheat'
  )
  await page.click('[data-buy=lamp]')
  await expect(page.locator('#purse')).toContainText('You have 4 coins.')
  // a save made before the rename still holds its money under the old name
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('warbunny-home') || '{}'))
  expect(saved.wheat).toBe(4)
  expect(saved.own).toContain('lamp')
})

test('conversations show one line at a time, with a speaker, Back and a goal', async ({ page }) => {
  await open(page)
  await page.click('#go')
  await page.click('#skip')
  await expect(page.locator('#count')).toHaveText('1 of 15')
  await expect(page.locator('#back')).toBeDisabled()
  await page.click('#next')
  await expect(page.locator('#who')).toHaveText('Florian')
  await expect(page.locator('#face')).toBeVisible()
  await page.click('#back')
  await expect(page.locator('#count')).toHaveText('1 of 15')
  // one of the lines says what Joey is paid in
  for (let i = 0; i < 13; i++) {
    await page.click('#next')
    if (i === 10)
      await expect(page.locator('#say')).toHaveText('We pay in coin. A cleaner job pays more.')
  }
  await page.click('#next')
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

// ---------- Chapters 2 and 3 ----------
// The automated players live in warbunny-bots.js. They press the same buttons a person would.
const bots = async (page: any) => {
  await open(page)
  await page.addScriptTag({ path: 'tests/warbunny-bots.js' })
  await page.evaluate(() => ((window as any).__stop = 1))
}
const LEVELS: [string, string][] = [
  ['The White Field', 'w.go(1)'],
  ['The Kitchen Yard', 'w.go(2)'],
  ['The East Tower', 'w.go(8)'],
  ['The Kennels', 'w.go(13)'],
  ['The Long Gate', 'w.go(20)'],
  ['The Waterworks', 'w.go(24)'],
  ['The Vault', 'w.go(28)'],
  ['The Cellar', 'w.go(30)'],
  ['The Masked Ball', 'w.go(34)'],
  ['The Quarry', 'w.go(38)'],
  ['The Bell Tower', 'w.go(42)'],
  ['The Convoy', 'w.go(47)'],
  ['The Gallery', 'w.go(51)'],
  ['The Boathouse', 'w.go(57)'],
  ["Tonight's job with the boar", "w.job('boar')"],
  ["Tonight's job with the crow", "w.home.pals = ['crow']; w.job('crow')"],
]

for (const [name, start] of LEVELS)
  test(`${name} can be finished without being seen`, async ({ page }) => {
    await bots(page)
    const r = await page.evaluate(start => {
      const w = (window as any).__wb
      new Function('w', start)(w)
      return (window as any).wbGhost(w)
    }, start)
    expect(r.done).toBe(true)
    expect(r.stats.seen).toBe(0)
    expect(r.stats.hits).toBe(0)
    expect(r.tally.ghost).toBe(1)
  })

for (const [name, start] of LEVELS.slice(2, 14))
  test(`${name} can be finished untouchable`, async ({ page }) => {
    await bots(page)
    const r = await page.evaluate(start => {
      const w = (window as any).__wb
      new Function('w', start)(w)
      return (window as any).wbDare(w)
    }, start)
    expect(r.done).toBe(true)
    expect(r.stats.hits).toBe(0)
    expect(r.tally.daring).toBe(1)
  })

test('the crow fetches a key, and its paint spoils the dark it flies over', async ({ page }) => {
  await bots(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    w.go(13)
    w.s.P.x = 1160
    for (let i = 0; i < 30; i++) w.step(1 / 60)
    w.boar()
    let paint = 0
    for (let i = 0; i < 240; i++) {
      w.step(1 / 60)
      paint = Math.max(paint, w.s.splats.length)
    }
    return { keys: w.s.P.keys, paint, flying: !!w.s.C }
  })
  expect(r.keys).toBe(1)
  expect(r.paint).toBeGreaterThan(5)
  expect(r.flying).toBe(false)
})

test('a guard who is facing the crow keeps his key', async ({ page }) => {
  await bots(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    w.go(13)
    const turn = (dir: number) => {
      w.go(13)
      const g = w.s.G[3]
      w.s.P.x = 3240
      g.x = 3700
      g.dir = dir
      g.wait = 9
      w.boar()
      for (let i = 0; i < 200; i++) w.step(1 / 60)
      return [w.s.P.keys, g.key]
    }
    return { facing: turn(-1), away: turn(1) }
  })
  expect(r.facing).toEqual([0, 1])
  expect(r.away).toEqual([1, 0])
})

test('the sunrise is outrun by sprinting and catches a rider who does not', async ({ page }) => {
  await bots(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    w.go(15)
    const fast = (window as any).wbRide(w, true)
    w.go(15)
    const slow = (window as any).wbRide(w, false)
    return { fast, slow }
  })
  expect(r.fast.done).toBe(true)
  expect(r.fast.stats.falls).toBe(0)
  expect(r.slow.stats.falls).toBeGreaterThan(0)
})

test('finishing a chapter brings its animal home and opens the next chapter', async ({ page }) => {
  await open(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    const F = (window as any).FLOW
    w.go(F.findIndex((f: any) => f.pal === 'crow'))
    const mid = { ...w.home, pals: [...(w.home.pals || [])] }
    w.go(F.findIndex((f: any) => f.pal === 'wolf'))
    w.draw()
    return { mid, end: JSON.parse(localStorage.getItem('warbunny-home') || '{}'), mode: w.s.mode }
  })
  expect(r.mid.chap).toBe(2)
  expect(r.mid.pals).toEqual(['crow'])
  expect(r.mid.ch).toBe(12)
  expect(r.end.chap).toBe(3)
  expect(r.end.pals).toEqual(['crow', 'wolf'])
  expect(r.mode).toBe('home')
})

test('a save from before Chapter 2 existed continues at Chapter 2', async ({ page }) => {
  await page.goto('/warbunny.html')
  await page.evaluate(() =>
    localStorage.setItem(
      'warbunny-home',
      JSON.stringify({ wheat: 12, floors: 1, own: ['rug'], ch: 0, done: 1, boar: 'Biscuit' })
    )
  )
  await open(page)
  await page.reload()
  await page.waitForFunction(() => (window as any).__wb)
  await expect(page.locator('#go')).toHaveText('Start Chapter 2')
  await expect(page.locator('#chs button')).toHaveCount(1)
  const home = await page.evaluate(() => (window as any).__wb.home)
  // the rug was drawn in code and is gone: its 3 coins come back
  expect(home.wheat).toBe(15)
  expect(home.own).toEqual([])
})

test("with the crow at home, tonight's job asks which animal to bring", async ({ page }) => {
  await open(page)
  await page.evaluate(() => {
    const w = (window as any).__wb
    w.home.done = 1
    w.home.chap = 3
    w.home.ch = 99
    w.home.pals = ['crow', 'wolf']
    w.job()
  })
  await expect(page.locator('#pick')).toBeVisible()
  await page.click('#pk-crow')
  const s = await page.evaluate(() => {
    const s = (window as any).__wb.s
    return { mode: s.mode, pal: s.pal, bars: s.walls.filter((q: any) => q.bars).length }
  })
  expect(s).toEqual({ mode: 'play', pal: 'crow', bars: 1 })
})

test('the gate is beaten by sprinting and shuts on a rider who does not', async ({ page }) => {
  await bots(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    w.go(19)
    const fast = (window as any).wbRide(w, true)
    w.go(19)
    const slow = (window as any).wbRide(w, false)
    return { fast, slow }
  })
  expect(r.fast.done).toBe(true)
  expect(r.fast.stats.falls).toBe(0)
  expect(r.slow.stats.falls).toBeGreaterThan(0)
})

test('jumping at a lamp drops its hood, and a cart can be pushed along', async ({ page }) => {
  await bots(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    w.go(20)
    const z = w.s.LV.zones[1]
    w.s.P.x = (z[0] + z[1]) / 2
    w.s.G.forEach((e: any) => (e.dead = 1))
    w.step(1 / 60)
    w.jump()
    for (let i = 0; i < 60; i++) w.step(1 / 60)
    const out = [...w.s.LV.out]
    const c = w.s.carts[0],
      from = c.x
    w.s.P.x = c.x + 75
    w.key.right = 1
    for (let i = 0; i < 240; i++) w.step(1 / 60)
    w.key.right = 0
    return { out, moved: c.x - from, inside: w.s.P.x > c.x && w.s.P.x < c.x + c.w }
  })
  expect(r.out).toEqual([1])
  expect(r.moved).toBeGreaterThan(200)
  expect(r.inside).toBe(true)
})

test('the deer leaps him on to a roof, where nobody below can see him', async ({ page }) => {
  await bots(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    w.go(24)
    const roof = w.s.LV.roofs[0]
    w.s.G.forEach((e: any) => (e.dead = 1))
    w.s.P.x = roof[0] - 340
    w.key.right = 1
    w.step(1 / 60)
    w.key.right = 0
    w.boar()
    let paint = 0
    for (let i = 0; i < 90; i++) {
      w.step(1 / 60)
      paint = Math.max(paint, w.s.splats.length)
    }
    const on = w.s.P.on
    // a guard right below, looking his way
    const g = w.s.G[1]
    g.dead = 0
    g.x = roof[0] - 200
    g.a = g.x - 5
    g.b = g.x + 5
    g.dir = 1
    g.wait = 99
    for (let i = 0; i < 120; i++) w.step(1 / 60)
    return { on, h: roof[2], paint, seen: w.s.stats.seen, aware: g.aware, x: w.s.P.x > roof[0] }
  })
  expect(r.on).toBe(r.h)
  expect(r.x).toBe(true)
  expect(r.paint).toBeGreaterThan(5)
  expect(r.seen).toBe(0)
  expect(r.aware).toBe(0)
})

test('the octopus opens the vault and the bear lifts the heavy gate', async ({ page }) => {
  await bots(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    const open = (i: number, kind: string) => {
      w.go(i)
      w.s.G.forEach((e: any) => (e.dead = 1))
      const q = w.s.walls.find((q: any) => q.kind === kind)
      w.s.P.x = q.x - 380
      w.key.right = 1
      w.step(1 / 60)
      w.key.right = 0
      const shut = q.up
      w.boar()
      let paint = 0
      for (let i = 0; i < 420; i++) {
        w.step(1 / 60)
        paint = Math.max(paint, w.s.splats.length)
      }
      return { shut, up: q.up, paint }
    }
    return { vault: open(28, 'vault'), gate: open(30, 'heavy') }
  })
  for (const k of ['vault', 'gate'] as const) {
    expect(r[k].shut).toBe(true)
    expect(r[k].up).toBe(false)
    expect(r[k].paint).toBeGreaterThan(5)
  }
})

test('Diane can be chosen once she joins. She is noticed slower and her shots stun', async ({
  page,
}) => {
  await open(page)
  await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    w.home.diane = 1
    w.go(20)
  })
  await expect(page.locator('#pick')).toBeVisible()
  await expect(page.locator('#pw')).toBeVisible()
  await page.click('#pk-diane')
  await expect(page.locator('#pk-diane')).toHaveAttribute('aria-pressed', 'true')
  await page.click('#pa button')
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    const who = w.s.who,
      mode = w.s.mode
    // how long a guard takes to notice someone standing in the open in front of him
    const notice = (k: string) => {
      w.home.diane = k === 'diane' ? 1 : 0
      w.go(20)
      if (k === 'diane') {
        document.getElementById('pk-diane')!.click()
        ;(document.querySelector('#pa button') as HTMLElement).click()
      }
      const g = w.s.G[0]
      w.s.P.x = 200
      g.x = 420
      g.a = 415
      g.b = 425
      g.dir = -1
      g.wait = 99
      let n = 0
      while (w.s.stats.seen === 0 && n < 600) {
        w.step(1 / 60)
        n++
      }
      return [n, g]
    }
    const joey = notice('joey')[0]
    const [diane, g] = notice('diane')
    // her bullet puts him down for a while but does not finish him
    w.s.P.dir = 1
    w.shoot()
    for (let i = 0; i < 60; i++) w.step(1 / 60)
    return { who, mode, joey, diane, stun: g.stun > 0, dead: !!g.dead }
  })
  expect(r.who).toBe('diane')
  expect(r.mode).toBe('play')
  expect(r.diane).toBeGreaterThan(r.joey)
  expect(r.stun).toBe(true)
  expect(r.dead).toBe(false)
})

test('chapters 4 to 6 bring Diane, the deer, the octopus and the bear home', async ({ page }) => {
  await open(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    const F = (window as any).FLOW
    ;(window as any).__stop = 1
    w.go(F.findIndex((f: any) => f.pal === 'deer'))
    const mid = { diane: w.home.diane, pals: [...w.home.pals], chap: w.home.chap }
    w.go(F.findIndex((f: any) => f.pal === 'octopus'))
    w.go(F.findIndex((f: any) => f.pal === 'bear'))
    for (let i = 0; i < 30; i++) w.draw()
    return { mid, end: JSON.parse(localStorage.getItem('warbunny-home') || '{}') }
  })
  expect(r.mid.diane).toBe(1)
  expect(r.mid.pals).toContain('deer')
  expect(r.mid.chap).toBe(4)
  expect(r.end.chap).toBe(6)
  expect(r.end.pals).toEqual(expect.arrayContaining(['deer', 'octopus', 'bear']))
})

test('a fox among the guests gives him away, and a rabbit does not', async ({ page }) => {
  await bots(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    const beside = (n: number) => {
      w.go(34)
      w.s.G.forEach((e: any) => {
        e.x = e.a = e.b = 9000
      })
      const z = w.s.LV.zones[n]
      w.s.P.x = (z[0] + z[1]) / 2
      for (let i = 0; i < 90; i++) w.step(1 / 60)
      return { told: [...w.s.LV.told], hidden: w.hidden() }
    }
    w.go(34)
    const f = w.s.LV.foxes[0]
    return { rabbit: beside(0), vixen: beside(f), f }
  })
  expect(r.rabbit).toEqual({ told: [], hidden: true })
  expect(r.vixen).toEqual({ told: [r.f], hidden: false })
})

test('the ram shoves a boulder that rolls on, and the beetle cuts a bridge chain', async ({
  page,
}) => {
  await bots(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    const open = (i: number, kind: string) => {
      w.go(i)
      w.s.G.forEach((e: any) => (e.dead = 1))
      const q = w.s.walls.find((q: any) => q.kind === kind)
      w.s.P.x = q.x - 380
      w.key.right = 1
      w.step(1 / 60)
      w.key.right = 0
      const shut = q.up
      // a guard standing just past the boulder
      const g = w.s.G[0]
      g.dead = 0
      g.x = g.a = g.b = q.x + 200
      w.boar()
      let paint = 0
      for (let i = 0; i < 420; i++) {
        w.step(1 / 60)
        paint = Math.max(paint, w.s.splats.length)
      }
      return { shut, up: q.up, paint, rolled: q.roll ? q.roll.x - q.x : 0, flat: !!g.dead }
    }
    return { rock: open(38, 'rock'), chain: open(42, 'chain') }
  })
  for (const k of ['rock', 'chain'] as const) {
    expect(r[k].shut).toBe(true)
    expect(r[k].up).toBe(false)
    expect(r[k].paint).toBeGreaterThan(5)
  }
  expect(r.rock.rolled).toBeGreaterThan(200)
  expect(r.rock.flat).toBe(true)
  expect(r.chain.flat).toBe(false)
})

test('Dot has one rocket. It clears the guards near it and leaves nowhere to hide', async ({
  page,
}) => {
  await open(page)
  await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    w.home.dot = 1
    w.go(38)
  })
  await expect(page.locator('#pk-dot')).toBeVisible()
  await expect(page.locator('#pk-diane')).toBeHidden()
  await page.click('#pk-dot')
  await page.click('#pa button')
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    const G = w.s.G,
      ammo = w.s.P.ammo
    const z = w.s.LV.zones[1]
    w.s.P.x = (z[0] + z[1]) / 2
    G[0].x = G[0].a = G[0].b = w.s.P.x + 380
    G[1].x = G[1].a = G[1].b = w.s.P.x + 470
    G[2].x = G[2].a = G[2].b = w.s.P.x + 1100
    w.s.P.dir = 1
    w.shoot()
    for (let i = 0; i < 60; i++) w.step(1 / 60)
    const far = G[2].st
    w.s.P.x += 300
    for (let i = 0; i < 30; i++) w.step(1 / 60)
    return {
      who: w.s.who,
      ammo,
      left: w.s.P.ammo,
      dead: [!!G[0].dead, !!G[1].dead, !!G[2].dead],
      far,
      glare: w.s.glare.length,
      shot: w.s.tally.shot,
    }
  })
  expect(r.who).toBe('dot')
  expect(r.ammo).toBe(1)
  expect(r.left).toBe(0)
  expect(r.dead).toEqual([true, true, false])
  expect(r.far).toBe('search')
  expect(r.glare).toBe(1)
  expect(r.shot).toBe(2)
})

test('chapters 7 to 9 bring Dot, the ram, the beetle and the falcon home', async ({ page }) => {
  await open(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    const F = (window as any).FLOW
    ;(window as any).__stop = 1
    w.go(F.findIndex((f: any) => f.id === 'crate'))
    const dot = w.home.dot
    for (const k of ['ram', 'beetle', 'falcon']) w.go(F.findIndex((f: any) => f.pal === k))
    for (let i = 0; i < 30; i++) w.draw()
    return { dot, end: JSON.parse(localStorage.getItem('warbunny-home') || '{}') }
  })
  expect(r.dot).toBe(1)
  expect(r.end.chap).toBe(9)
  expect(r.end.pals).toEqual(expect.arrayContaining(['ram', 'beetle', 'falcon']))
})

test('the pangolin blocks the spring guns, and walks ahead as a shield when there are none', async ({
  page,
}) => {
  await open(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    const run = (n: number) => {
      for (let i = 0; i < n; i++) w.step(1 / 60)
    }
    w.go(51)
    w.s.G.forEach((e: any) => (e.dead = 1))
    const q = w.s.walls.find((q: any) => q.kind === 'fire')
    w.s.P.x = q.x - 300
    w.key.right = 1
    run(1)
    w.key.right = 0
    const shut = q.up
    w.boar()
    run(300)
    const door = { shut, up: q.up, paint: w.s.splats.length }
    // further on, with no guns in reach, it shields him from a guard in front
    w.go(51)
    const z = w.s.LV.zones[3]
    w.s.P.x = (z[0] + z[1]) / 2
    const e = w.s.G[1]
    e.x = e.a = e.b = w.s.P.x + 260
    e.dir = -1
    w.s.P.dir = 1
    run(20)
    const before = w.hidden()
    w.boar()
    const during = w.hidden()
    run(240)
    return { door, before, during, kind: w.s.aid && w.s.aid.k, hp: w.s.P.hp, seen: e.st }
  })
  expect(r.door.shut).toBe(true)
  expect(r.door.up).toBe(false)
  expect(r.door.paint).toBeGreaterThan(5)
  expect(r.before).toBe(true)
  expect(r.during).toBe(false)
  expect(r.kind).toBe('pangolin')
  expect(r.seen).toBe('alert')
  expect(r.hp).toBe(3)
})

test('the falcon drips paint ahead, and the lynx gives a longer jump nobody sees', async ({
  page,
}) => {
  await open(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    const run = (n: number) => {
      for (let i = 0; i < n; i++) w.step(1 / 60)
    }
    w.go(47)
    w.s.G.forEach((e: any) => (e.dead = 1))
    w.s.P.x = 600
    w.s.P.dir = 1
    w.boar()
    run(200)
    const falcon = {
      kind: w.s.aid && w.s.aid.k,
      ahead: w.s.splats.filter((q: any) => q.x > 700).length,
      behind: w.s.splats.filter((q: any) => q.x < 560).length,
    }
    // how high one jump goes, without the lynx and with it
    const peak = (pal: string) => {
      w.home.pals = ['lynx']
      w.job(pal)
      w.s.G.forEach((e: any) => (e.x = e.a = e.b = 9000))
      if (pal === 'lynx') w.boar()
      w.jump()
      let top = 0
      for (let i = 0; i < 90; i++) {
        w.step(1 / 60)
        top = Math.max(top, w.s.P.h)
      }
      return top
    }
    const plain = peak('boar'),
      lynx = peak('lynx')
    // a guard looking straight at him does not notice him while he is in the air
    w.job('lynx')
    const e = w.s.G[0]
    w.s.G.forEach((g: any) => (g.x = g.a = g.b = 9000))
    w.s.P.x = 300
    e.x = e.a = e.b = 520
    e.dir = -1
    w.boar()
    w.jump()
    // whatever he noticed before the jump left the ground is wiped: it must not grow in the air
    let aware = 0,
      up = false
    for (let i = 0; i < 30; i++) {
      w.step(1 / 60)
      if (w.s.P.h > 40 && !up) {
        up = true
        e.aware = 0
      } else if (w.s.P.h > 40) aware = Math.max(aware, e.aware)
    }
    return { falcon, plain, lynx, aware, paws: w.s.splats.length }
  })
  expect(r.falcon.kind).toBe('falcon')
  expect(r.falcon.ahead).toBeGreaterThan(5)
  expect(r.falcon.behind).toBe(0)
  expect(r.lynx).toBeGreaterThan(r.plain * 1.2)
  expect(r.aware).toBe(0)
  expect(r.paws).toBeGreaterThan(2)
})

test('the player decides what becomes of the countess, and the story ends either way', async ({
  page,
}) => {
  await open(page)
  await page.evaluate(() => {
    ;(window as any).__stop = 1
    ;(window as any).__wb.go(53)
  })
  await expect(page.locator('#fate')).toBeVisible()
  await page.click('#fate-home')
  const home = await page.evaluate(() => {
    const w = (window as any).__wb
    const id = w.s.TK.id
    w.go(55)
    for (let i = 0; i < 20; i++) w.draw()
    return { id, save: JSON.parse(localStorage.getItem('warbunny-home') || '{}') }
  })
  expect(home.id).toBe('endhome')
  expect(home.save.fox).toBe('home')
  expect(home.save.chap).toBe(11)
  await page.evaluate(() => (window as any).__wb.go(53))
  await page.click('#fate-cage')
  const cage = await page.evaluate(() => {
    const w = (window as any).__wb
    return { id: w.s.TK.id, fox: w.home.fox }
  })
  expect(cage).toEqual({ id: 'endcage', fox: 'cage' })
})

test('the owl comes for a thief nobody sees, and the lynx for one who dodges and stomps', async ({
  page,
}) => {
  await bots(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    w.home.ghosts = 3
    w.home.dodges = 25
    w.home.stomps = 0
    w.job('boar')
    ;(window as any).wbGhost(w)
    const first = [...(w.home.pals || [])]
    w.job('boar')
    ;(window as any).wbGhost(w)
    return {
      first,
      pals: w.home.pals,
      ghosts: w.home.ghosts,
      text: document.getElementById('es')!.textContent,
    }
  })
  expect(r.first).not.toContain('owl')
  expect(r.ghosts).toBe(5)
  expect(r.pals).toContain('owl')
  expect(r.text).toContain('An owl has moved into your house')
  // the unseen player stomps guards, so ten stomps arrive over the two runs or not at all
  expect(r.pals.includes('lynx')).toBe(
    r.text!.includes('A lynx has moved') || r.first.includes('lynx')
  )
})

test("coins buy upgrades, they change a mission, and tonight's job ignores them", async ({
  page,
}) => {
  await open(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    w.home.wheat = 100
    w.go(13)
    const four = w.s.P.ammo
    w.buy('round')
    w.buy('round')
    w.buy('thin')
    w.go(13)
    const five = w.s.P.ammo
    w.s.P.x = 400
    w.boar()
    for (let i = 0; i < 40; i++) w.step(1 / 60)
    const life = Math.max(...w.s.splats.map((q: any) => q.life))
    w.job('boar')
    return { four, five, wheat: w.home.wheat, up: w.home.up, life, job: w.s.P.ammo }
  })
  expect(r.four).toBe(4)
  expect(r.five).toBe(5)
  expect(r.wheat).toBe(30)
  expect(r.up).toEqual(['round', 'thin'])
  expect(r.life).toBeLessThan(14)
  expect(r.job).toBe(4)
})

test('the long stay, the small flash and the soft-step mask each change a chapter', async ({
  page,
}) => {
  await open(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    const once = () => {
      // a shot: how long he stays lit
      w.go(13)
      w.shoot()
      const lit = w.s.P.lit
      // walking inside cover with a guard 70 steps ahead, facing him
      w.go(13)
      const z = w.s.LV.zones[0]
      const e = w.s.G[0]
      for (const o of w.s.G) o.x = 99999
      w.s.P.x = z[0] + 20
      let aware = 0
      for (let i = 0; i < 20; i++) {
        e.x = w.s.P.x + 70
        e.dir = -1
        e.st = 'patrol'
        w.key.right = 1
        w.step(1 / 60)
        aware = Math.max(aware, e.aware)
      }
      w.key.right = 0
      // the falcon: how long it stays
      w.home.pals = ['falcon']
      w.job('falcon')
      const job = (w.boar(), w.s.aid.t)
      return { lit, aware, job }
    }
    const before = once()
    w.home.wheat = 500
    // the long stay is locked until one of the four animals lives in the house
    w.home.pals = []
    w.buy('long')
    const locked = !(w.home.up || []).includes('long')
    w.home.pals = ['falcon']
    for (const k of ['long', 'dim', 'soft']) w.buy(k)
    const after = once()
    // in a chapter the falcon now stays longer
    w.go(47)
    document.getElementById('pick')!.hidden ||
      (document.querySelector('#pa button[data-k="falcon"]') as HTMLElement).click()
    w.boar()
    return { before, after, locked, stay: w.s.aid ? w.s.aid.t : 0, wheat: w.home.wheat }
  })
  expect(r.locked).toBe(true)
  expect(r.wheat).toBe(500 - 35 - 30 - 45)
  expect(r.before.lit).toBeCloseTo(1.4, 5)
  expect(r.after.lit).toBeCloseTo(0.7, 5)
  expect(r.before.aware).toBeGreaterThan(0)
  expect(r.after.aware).toBe(0)
  // tonight's job ignores it: nine seconds either way
  expect(r.before.job).toBeCloseTo(9, 5)
  expect(r.after.job).toBeCloseTo(9, 5)
  expect(r.stay).toBeCloseTo(11.7, 5)
})

test('the house grows to seven rooms, and furniture waits for its room', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  // a save from before the kitchen and the workshop still loads
  await page.addInitScript(() =>
    localStorage.setItem(
      'warbunny-home',
      JSON.stringify({
        wheat: 2000,
        floors: 4,
        own: ['rug', 'tub', 'bed', 'four', 'range', 'pots'],
        ch: 0,
        done: 1,
        boar: 'Biscuit',
      })
    )
  )
  await open(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    w.goHome()
    const start = { floors: w.home.floors, own: [...w.home.own] }
    // the Gatling gun belongs in the workshop, which is not built yet
    w.buy('gatling')
    const early = w.home.own.includes('gatling')
    w.buy('floor')
    w.buy('kitchen')
    const kitchen = w.home.floors === 5 && w.home.own.includes('kitchen')
    w.buy('floor')
    w.buy('floor')
    w.buy('floor') // there is no eighth room
    for (const k of ['gatling', 'sofa', 'cage']) w.buy(k)
    for (const k of ['stripe', 'check', 'drape', 'drape']) w.buy(k)
    document.getElementById('shop')!.click()
    const rows = [...document.querySelectorAll('#list b')].map(b => b.textContent)
    for (let f = 0; f < 7; f++) {
      w.s.P.f = f
      for (let i = 0; i < 30; i++) {
        w.step(1 / 60)
        w.draw()
      }
    }
    return {
      start,
      early,
      kitchen,
      floors: w.home.floors,
      own: w.home.own,
      wheat: w.home.wheat,
      rows,
    }
  })
  // pieces drawn in code before the owner's pictures came are swapped for the pictures
  expect(r.start).toEqual({ floors: 4, own: ['petbed', 'canopy', 'kitchen'] })
  expect(r.early).toBe(false)
  expect(r.kitchen).toBe(true)
  expect(r.floors).toBe(7)
  expect(r.own).toEqual(expect.arrayContaining(['gatling', 'sofa', 'stripe', 'check', 'drape']))
  expect(r.own.filter((k: string) => k === 'drape')).toHaveLength(1)
  // the rug and the bathtub were drawn in code: their 19 coins come back
  expect(r.wheat).toBe(2000 + 19 - 45 * 3 - 305 - 60)
  for (const k of [
    'Hall',
    'Washroom',
    'Bedroom',
    'Attic',
    'Kitchen',
    'Workshop',
    'Lounge',
    'Decor',
  ])
    expect(r.rows).toContain(k)
  expect(r.rows.some((k: string) => k.startsWith('Build the'))).toBe(false)
  expect(errors).toEqual([])
})

test('a film plays before Chapter 1, one picture to a line, and leads into the first talk', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await open(page)
  await page.click('#go')
  await expect(page.locator('#talk')).toBeVisible()
  const lines = await page.evaluate(() => (window as any).TALKS.before)
  expect(lines).toHaveLength(5)
  for (const [who, text] of lines) {
    expect(who).toBe('')
    expect(text.length).toBeLessThan(80)
    expect(text.split(/[.!?]+\s/).length).toBeLessThanOrEqual(2)
  }
  // both houses are named in the first line, and on the ground under them
  expect(lines[0][1]).toContain('Parlaupar')
  expect(lines[0][1]).toContain('Venholm')
  const inked: number[] = []
  for (let i = 0; i < 5; i++) {
    await expect(page.locator('#say')).toHaveText(lines[i][1])
    await expect(page.locator('#count')).toHaveText(`${i + 1} of 5`)
    // each picture draws at its start, its middle and its end. Count the ink above the text box
    inked.push(
      await page.evaluate(() => {
        const w = (window as any).__wb
        ;(window as any).__stop = 1
        for (const v of [0, 0.4, 1.2, 2.5, 6]) {
          w.filmAt(v)
          w.step(1 / 60)
          w.draw()
        }
        const c = document.getElementById('c') as HTMLCanvasElement
        const d = c.getContext('2d')!.getImageData(0, 0, c.width, Math.floor(c.height * 0.62)).data
        let n = 0
        for (let k = 0; k < d.length; k += 16) if (d[k] < 200) n++
        ;(window as any).__stop = 0
        return n
      })
    )
    await page.click('#next')
  }
  for (const n of inked) expect(n).toBeGreaterThan(50)
  // every picture is different from the one before it
  expect(new Set(inked).size).toBe(5)
  // the film does not say who took the grain. The player learns that with Joey
  const told = lines.map((l: string[]) => l[1]).join(' ')
  for (const word of ['Wrena', 'Joey', 'grain', 'blame']) expect(told).not.toContain(word)
  // then the hill, and the first conversation
  await expect(page.locator('#say')).toHaveText(/A hill above the estate/)
  expect(errors).toEqual([])
})

test('the film can be skipped, and replaying Chapter 1 shows it again', async ({ page }) => {
  await open(page)
  await page.click('#go')
  await expect(page.locator('#say')).toHaveText(/Two great houses/)
  await page.click('#skip')
  await expect(page.locator('#say')).toHaveText(/A hill above the estate/)
  // a save with Chapter 1 finished has a button to replay it
  await page.evaluate(() => {
    const w = (window as any).__wb
    w.home.chap = 1
    w.home.done = 1
    localStorage.setItem('warbunny-home', JSON.stringify(w.home))
  })
  await open(page)
  await page.reload()
  await page.waitForFunction(() => (window as any).__wb)
  await page.click('#chs [data-ch="0"]')
  await expect(page.locator('#say')).toHaveText(/Two great houses/)
})

test('music plays, follows what is on screen, and can be switched off on its own', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  // count the notes the page starts, so a silent score would be caught
  await page.addInitScript(() => {
    ;(window as any).__notes = 0
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (...a: any[]) {
      ;(window as any).__notes++
      return start.apply(this, a as any)
    }
  })
  await open(page)
  const A = () => page.evaluate(() => (window as any).WBAudio.now)
  const notes = () => page.evaluate(() => (window as any).__notes)
  // the film and the first screen share the theme
  await page.click('#go')
  await expect.poll(A).toBe('theme')
  // A browser with no sound device never starts its audio clock, so no note can be scheduled.
  // The note counts below are checked only where the clock runs. If it runs and stays silent, they fail.
  await page.waitForTimeout(1500)
  const state = await page.evaluate(() => (window as any).WBAudio.state)
  expect(['running', 'suspended']).toContain(state)
  const live = state === 'running'
  test.info().annotations.push({ type: 'audio clock', description: state })
  console.log(`audio clock in ${test.info().project.name}: ${state}`)
  if (live) await expect.poll(notes, { timeout: 8000 }).toBeGreaterThan(20)
  await page.click('#skip')
  await expect.poll(A).toBe('talk')
  await page.click('#skip')
  await expect.poll(A).toBe('sneak')
  // every setting of the theme plays a full pass without an error
  const played = await page.evaluate(async () => {
    const W = (window as any).WBAudio
    const out: Record<string, number> = {}
    for (const k of ['theme', 'talk', 'ball', 'sneak', 'alert', 'ride', 'home']) {
      ;(window as any).__stop = 1
      W.mood(k)
      const before = (window as any).__notes
      await new Promise(r => setTimeout(r, 1500))
      out[k] = (window as any).__notes - before
    }
    ;(window as any).__stop = 0
    return out
  })
  if (live) for (const k of Object.keys(played)) expect(played[k], k).toBeGreaterThan(3)
  // being seen changes the music, and the house has its own
  await page.evaluate(() => {
    const w = (window as any).__wb
    w.go(1)
    w.s.G[0].st = 'alert'
  })
  await expect.poll(A).toBe('alert')
  await page.evaluate(() => (window as any).__wb.goHome())
  await expect.poll(A).toBe('home')
  // Music off stops the notes but leaves the sound button alone, and the choice is saved
  await page.click('#mus')
  await expect(page.locator('#mus')).toHaveText('Music off')
  await expect(page.locator('#snd')).toHaveText('Sound on')
  await page.waitForTimeout(400)
  const quiet = await notes()
  await page.waitForTimeout(1200)
  expect(await notes()).toBe(quiet)
  // and switching it back on starts them again
  if (live) {
    await page.click('#mus')
    await expect.poll(notes, { timeout: 8000 }).toBeGreaterThan(quiet)
    await page.click('#mus')
  }
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('warbunny-home')!)).quiet).toBe(
    1
  )
  await page.reload()
  await page.waitForFunction(() => (window as any).__wb)
  await expect(page.locator('#mus')).toHaveText('Music off')
  expect(errors).toEqual([])
})

// ---------- tonight's job, the recording and the board ----------

test("tonight's job is the same for everyone on a date and different the next night", async ({
  page,
}) => {
  await open(page)
  const r = await page.evaluate(() => {
    const n = (window as any).nightly
    const a = JSON.stringify(n('2027-03-04'))
    const all = []
    for (let i = 0; i < 60; i++) {
      const L = n(new Date(Date.UTC(2027, 0, 1) + i * 864e5).toISOString().slice(0, 10))
      // every guard walks a road that starts after one hiding place and ends past the next
      const fair = L.guards.every(
        (g: number[]) =>
          L.zones.some((z: any[]) => z[1] < g[0] + 60 && z[1] > g[0] - 60) && g[1] - g[0] >= 400
      )
      all.push(fair && L.guards.length >= 2 && L.guards.length <= 4 && L.goal.x < L.end)
    }
    return {
      same: a === JSON.stringify(n('2027-03-04')),
      other: a !== JSON.stringify(n('2027-03-05')),
      all,
    }
  })
  expect(r.same).toBe(true)
  expect(r.other).toBe(true)
  expect(r.all.every(Boolean)).toBe(true)
})

test('a run played again from its inputs gives the same score, and both routes work on a built night', async ({
  page,
}) => {
  test.setTimeout(120000)
  await open(page)
  await page.addScriptTag({ path: 'tests/warbunny-bots.js' })
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    const out: any[] = []
    for (const bot of ['wbGhost', 'wbDare']) {
      w.job('boar', '2027-03-04')
      const b = (window as any)[bot](w)
      const rec = JSON.parse(JSON.stringify(w.rec))
      const score = w.total()
      const wheat = w.home.wheat
      const again = w.replay(rec)
      // half the inputs: he never arrives
      const cut = w.replay({ ...rec, n: Math.floor(rec.n / 2) })
      out.push({
        done: b.done,
        hits: b.stats.hits,
        seen: b.stats.seen,
        score,
        again,
        cut,
        kept: w.home.wheat === wheat,
      })
    }
    const bad = [
      null,
      {},
      { date: 'x' },
      { date: '2027-03-04', who: 'joey', pal: 'boar', n: 1e9, ev: [] },
    ].map((x: any) => w.replay(x).done)
    return { out, bad }
  })
  for (const o of r.out) {
    expect(o.done).toBe(true)
    expect(o.again.done).toBe(true)
    expect(o.again.score).toBe(o.score)
    expect(o.cut.done).toBe(false)
    expect(o.kept).toBe(true)
  }
  expect(r.out[0].seen).toBe(0)
  expect(r.out[1].hits).toBe(0)
  expect(r.bad).toEqual([false, false, false, false])
})

const firebaseAsked = (page: any) => {
  const asked: string[] = []
  page.on('request', (q: any) => {
    if (
      /gstatic\.com\/firebasejs|googleapis\.com|firebaseapp\.com/.test(q.url()) &&
      !/fonts\./.test(q.url())
    )
      asked.push(q.url())
  })
  return asked
}

test('with no Firebase settings there is no board button and nothing is sent', async ({ page }) => {
  const asked = firebaseAsked(page)
  await page.route('**/online-config.json', r => r.fulfill({ json: { firebase: null } }))
  await page.goto('/warbunny.html')
  await page.waitForTimeout(1500)
  await expect(page.locator('#lb')).toBeHidden()
  expect(asked).toEqual([])
})

test('with settings the board button shows, and Firebase is not contacted until it is pressed', async ({
  page,
}) => {
  const asked = firebaseAsked(page)
  await page.goto('/warbunny.html')
  await expect(page.locator('#lb')).toBeVisible()
  await page.waitForTimeout(1500)
  expect(asked).toEqual([])
  // the settings carry no analytics id, because the privacy page says War Bunny has none
  const cfg = await page.evaluate(() =>
    fetch('warbunny-game/online-config.json').then(r => r.json())
  )
  expect(Object.keys(cfg.firebase).sort()).toEqual([
    'apiKey',
    'appId',
    'authDomain',
    'messagingSenderId',
    'projectId',
    'storageBucket',
  ])
})

// A stand-in for Firebase, so sign-in and the board can be tested without a network.
const fakeKit = () => {
  const w = window as any
  const S: any = (w.__fake = { user: null, docs: {}, sent: [], made: [], heard: [], asked: [] })
  w.WB_TEST_ONLINE = {
    kit: {
      initializeApp: () => ({}),
      getAuth: () => ({}),
      getFirestore: () => ({}),
      onAuthStateChanged: (_: any, f: any) => (S.heard.push(f), f(S.user)),
      createUserWithEmailAndPassword: async (_: any, email: string) => {
        S.made.push(email)
        S.user = { uid: 'u1', getIdToken: async () => 'token-u1' }
        S.heard.forEach((f: any) => f(S.user))
        return { user: S.user }
      },
      signInWithEmailAndPassword: async () => {
        throw { code: 'auth/invalid-credential' }
      },
      sendPasswordResetEmail: async () => {},
      signOut: async () => ((S.user = null), S.heard.forEach((f: any) => f(null))),
      doc: (_: any, ...p: string[]) => p.join('/'),
      getDoc: async (p: string) => ({ exists: () => p in S.docs, data: () => S.docs[p] }),
      setDoc: async (p: string, v: any) => void (S.docs[p] = v),
      collection: (_: any, ...p: string[]) => p.join('/'),
      query: (c: string) => c,
      orderBy: () => 0,
      limit: () => 0,
      getDocs: async (q: string) => (
        S.asked.push(q),
        {
          docs:
            q === 'nights/all/scores'
              ? [
                  { data: () => ({ uid: 'u1', name: 'Me', score: 9100, nights: 4 }) },
                  { data: () => ({ uid: 'u7', name: 'Calm Otter 12', score: 2400, nights: 1 }) },
                ]
              : [
                  { data: () => ({ uid: 'u9', name: 'Bold Wren 31<b>', score: 2850 }) },
                  { data: () => ({ uid: 'u1', name: 'Me', score: 2300 }) },
                ],
        }
      ),
    },
  }
}

test('an account asks for an age first, and under 13 is turned away with nothing sent', async ({
  page,
}) => {
  await page.addInitScript(fakeKit)
  await open(page)
  await page.click('#lb')
  await expect(page.locator('#board')).toBeVisible()
  // the board reads names as text, never as markup
  await expect(page.locator('#bl li').first()).toHaveText('Bold Wren 31<b> 2850')
  await page.click('#bsw')
  await expect(page.locator('#bage')).toBeVisible()
  await expect(page.locator('#bf')).toBeHidden()
  await page.selectOption('#bm', '1')
  await page.selectOption('#by', String(new Date().getFullYear() - 10))
  await page.click('#bok')
  await expect(page.locator('#bno')).toBeVisible()
  await expect(page.locator('#bf')).toBeHidden()
  // the answer is remembered, so trying again with another year is not offered
  await page.reload()
  await page.waitForFunction(() => (window as any).__wb)
  await page.click('#lb')
  await page.click('#bsw')
  await expect(page.locator('#bno')).toBeVisible()
  await expect(page.locator('#bage')).toBeHidden()
  expect(await page.evaluate(() => (window as any).__fake.made)).toEqual([])
})

test('13 and up can make an account, gets a made-up name, and a finished job is sent as inputs only', async ({
  page,
}) => {
  test.setTimeout(120000)
  const sent: any[] = []
  await page.route('**/api/submit-run', r => {
    sent.push({ auth: r.request().headers().authorization, body: r.request().postDataJSON() })
    return r.fulfill({ json: { score: 2300, best: 2300 } })
  })
  await page.addInitScript(fakeKit)
  await open(page)
  await page.addScriptTag({ path: 'tests/warbunny-bots.js' })
  await page.click('#lb')
  await page.click('#bsw')
  await page.selectOption('#bm', '1')
  await page.selectOption('#by', String(new Date().getFullYear() - 20))
  await page.click('#bok')
  await expect(page.locator('#bf')).toBeVisible()
  await page.fill('#be', 'someone@example.com')
  await page.fill('#bp', 'a long password')
  await page.click('#bgo')
  await expect(page.locator('#bname')).toContainText('Signed in as')
  const made = await page.evaluate(() => (window as any).__fake)
  expect(made.made).toEqual(['someone@example.com'])
  expect(made.docs['users/u1'].name).toMatch(/^[A-Z][a-z]{2,9} [A-Z][a-z]{2,9} [0-9]{2}$/)
  expect(Object.keys(made.docs['users/u1'])).toEqual(['name'])
  await page.click('#bx')
  await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    w.job('boar', '2027-03-04')
    ;(window as any).wbDare(w)
  })
  await expect(page.locator('#on')).toContainText('Checked. 2300')
  expect(sent.length).toBe(1)
  expect(sent[0].auth).toBe('Bearer token-u1')
  expect(Object.keys(sent[0].body)).toEqual(['run'])
  expect(Object.keys(sent[0].body.run).sort()).toEqual([
    'date',
    'ev',
    'feat',
    'n',
    'pal',
    'v',
    'who',
  ])
  // a chapter of the story is never sent
  await page.evaluate(() => {
    const w = (window as any).__wb
    w.go(1)
    ;(window as any).wbDare(w)
  })
  await page.waitForTimeout(300)
  expect(sent.length).toBe(1)
})

test('the leaderboard has a board for tonight and one for all time', async ({ page }) => {
  await page.addInitScript(fakeKit)
  await page.goto('/warbunny.html#test')
  await expect(page.locator('#lb')).toHaveText('Leaderboard')
  await page.click('#lb')
  await expect(page.locator('#board h2')).toHaveText('Leaderboard')
  // tonight first
  await expect(page.locator('#bt-now')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#bl li').first()).toHaveText('Bold Wren 31<b> 2850')
  // then every night added up, with how many nights that is
  await page.click('#bt-all')
  await expect(page.locator('#bt-all')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#bt-now')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('#bl li')).toHaveText([
    'Me 9100 4 nights',
    'Calm Otter 12 2400 1 night',
  ])
  await expect(page.locator('#bd')).toContainText('added up')
  expect(await page.evaluate(() => (window as any).__fake.asked.at(-1))).toBe('nights/all/scores')
  // and back
  await page.click('#bt-now')
  await expect(page.locator('#bl li')).toHaveCount(2)
  await expect(page.locator('#bl li').first()).toHaveText('Bold Wren 31<b> 2850')
  await expect(page.locator('#bd')).toContainText('midnight at Greenwich')
  // both buttons and the list fit on a phone
  const box = await page.locator('#board > div').boundingBox()
  const vp = page.viewportSize()!
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width)
})

test('the game can be put on a home screen with its own name and icon', async ({ page }) => {
  await page.goto('/warbunny.html#test')
  const href = await page.locator('link[rel=manifest]').getAttribute('href')
  const m = await page.evaluate(h => fetch(h!).then(r => r.json()), href)
  expect(m.name).toBe('War Bunny')
  expect(m.start_url).toBe('/warbunny')
  // no browser bars once it is installed
  expect(m.display).toBe('fullscreen')
  expect(m.icons.map((i: any) => i.sizes)).toEqual(['192x192', '512x512', '512x512'])
  expect(m.icons.some((i: any) => i.purpose === 'maskable')).toBe(true)
  // every icon is there and is the size it says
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
  await expect(page.locator('meta[name=apple-mobile-web-app-capable]')).toHaveAttribute(
    'content',
    'yes'
  )
})

test('the offline copy lists every picture the game has', async () => {
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8')
  const listed = sw
    .match(/const ART =\s*'([^']+)'/)![1]
    .split(' ')
    .sort()
  const have = fs
    .readdirSync(path.join(__dirname, '..', 'images', 'warbunny'))
    .filter(f => f.endsWith('.png') && !f.startsWith('icon-'))
    .map(f => f.slice(0, -4))
    .sort()
  expect(listed).toEqual(have)
})

test('after one visit the game opens and plays with no connection', async ({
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
  await page.goto('/warbunny')
  // the worker has taken over and stored the game
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const c = await caches.open('warbunny-v12')
          return (await c.keys()).length
        }),
      { timeout: 20000 }
    )
    .toBeGreaterThan(60)
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 10000 })
    .toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('#go')).not.toHaveText(/Loading|did not load/, { timeout: 15000 })
  await expect(page.locator('#go')).toBeEnabled()
  // every picture came from the stored copy
  const broken = await page.evaluate(async () => {
    const names = ['head', 'boar', 'lady', 'owl', 'wl4']
    const res = await Promise.all(
      names.map(n =>
        fetch(`images/warbunny/${n}.png`).then(
          r => r.ok,
          () => false
        )
      )
    )
    return names.filter((_, i) => !res[i])
  })
  expect(broken).toEqual([])
  // accounts and the board are not stored: they need the connection
  expect(
    await page.evaluate(() =>
      fetch('/api/submit-run').then(
        () => 'reached',
        () => 'no'
      )
    )
  ).toBe('no')
  await page.click('#go')
  await page.waitForTimeout(800)
  expect(errors).toEqual([])
  await context.setOffline(false)
})

test('the wardrobe sells clothes that change how Joey looks and nothing else', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await open(page)
  await page.evaluate(() => {
    const w = (window as any).__wb
    w.home.wheat = 100
    w.goHome()
  })
  await page.click('#wear')
  await expect(page.locator('#closet')).toBeVisible()
  // nine pieces in three places, priced in coins
  await expect(page.locator('#wlist [data-wear]')).toHaveCount(9)
  await expect(page.locator('[data-wear=top]')).toHaveText('30 coins')
  const ink = () =>
    page.locator('#wsee').evaluate((c: HTMLCanvasElement) => {
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
      let dark = 0,
        color = 0
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] < 60) dark++
        if (Math.abs(d[i] - d[i + 1]) > 12 || Math.abs(d[i + 1] - d[i + 2]) > 12) color++
      }
      return { dark, color }
    })
  await page.waitForTimeout(200)
  const bare = await ink()
  expect(bare.dark).toBeGreaterThan(2000)
  // buying puts it on
  await page.click('[data-wear=top]')
  await expect(page.locator('[data-wear=top]')).toHaveText('Take off')
  await expect(page.locator('#wpurse')).toContainText('You have 70 coins.')
  // too dear for now
  await expect(page.locator('[data-wear=cape]')).toBeDisabled()
  await page.evaluate(() => (window as any).__wb.dress('scarf'))
  // red is allowed at home: the scarf is red in the mirror, once its picture has come
  await expect.poll(async () => (await ink()).color, { timeout: 8000 }).toBeGreaterThan(200)
  const dressed = await ink()
  expect(dressed.dark).not.toBe(bare.dark)
  // one piece in each place: a second hat replaces the first, and both stay owned
  await page.click('[data-wear=cap]')
  await expect(page.locator('[data-wear=cap]')).toHaveText('Take off')
  await expect(page.locator('[data-wear=top]')).toHaveText('Wear')
  await page.click('[data-wear=cap]')
  await expect(page.locator('[data-wear=cap]')).toHaveText('Wear')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('warbunny-home') || '{}'))
  expect(saved.wheat).toBe(100 - 30 - 20 - 15)
  expect(saved.wear.own.sort()).toEqual(['cap', 'scarf', 'top'])
  expect(saved.wear.on).toEqual({ hat: '', neck: 'scarf' })
  await page.click('#wshut')
  // dressed, he hides, is seen and scores exactly as before
  const same = await page.evaluate(() => {
    const w = (window as any).__wb
    const run = () => {
      w.go(0)
      w.endTalk()
      const out = []
      for (let i = 0; i < 600; i++) {
        w.key.right = i > 30 ? 1 : 0
        w.step(1 / 60)
        if (i % 60 === 0) out.push([Math.round(w.s.P.x), w.hidden() ? 1 : 0, w.s.P.hp])
      }
      w.key.right = 0
      w.draw()
      // on a job color still belongs to the animals: red cloth is drawn white there
      const c = document.getElementById('c') as HTMLCanvasElement,
        d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
      let color = 0
      for (let i = 0; i < d.length; i += 4)
        if (Math.abs(d[i] - d[i + 1]) > 12 || Math.abs(d[i + 1] - d[i + 2]) > 12) color++
      out.push(['color', color])
      return JSON.stringify(out)
    }
    w.dress('top')
    w.dress('cape')
    const a = run()
    w.home.wear = { own: [], on: {} }
    return { same: a === run(), color: JSON.parse(a).pop()[1] }
  })
  expect(same.same).toBe(true)
  expect(same.color).toBe(0)
  expect(errors).toEqual([])
})

test('a garage and a car can be bought, and the car goes for a drive by the sea', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await open(page)
  await page.evaluate(() => {
    const w = (window as any).__wb
    w.home.wheat = 700
    w.goHome()
  })
  await expect(page.locator('#drive')).toBeHidden()
  await page.click('#shop')
  // the car needs somewhere to live
  await expect(page.locator('[data-buy=car]')).toBeDisabled()
  await expect(page.locator('[data-buy=car]')).toHaveText('Locked')
  await page.click('[data-buy=garage]')
  await expect(page.locator('[data-buy=car]')).toHaveText('400 coins')
  await page.click('[data-buy=car]')
  await expect(page.locator('#purse')).toContainText('You have 50 coins.')
  await page.click('#shut')
  await page.waitForTimeout(300)
  await expect(page.locator('#drive')).toBeVisible()
  await page.click('#drive')
  const w = () =>
    page.evaluate(() => {
      const b = (window as any).__wb
      return { mode: b.s.mode, x: b.dr && b.dr.x, v: b.dr && b.dr.v }
    })
  expect((await w()).mode).toBe('drive')
  await expect(page.locator('#park')).toBeVisible()
  await expect(page.locator('#bar')).toBeHidden()
  await expect(page.locator('#jump')).toBeHidden()
  // it rolls along by itself, and faster when asked
  await page.waitForTimeout(700)
  const slow = await w()
  expect(slow.x).toBeGreaterThan(10)
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(2500)
  const fast = await w()
  await page.keyboard.up('ArrowRight')
  expect(fast.v).toBeGreaterThan(slow.v + 40)
  // the evening itself is black, white and grey. Only the car has red in it
  const color = await page.locator('#c').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, Math.floor(c.height * 0.45)).data
    let n = 0
    for (let i = 0; i < d.length; i += 40)
      if (Math.abs(d[i] - d[i + 1]) > 12 || Math.abs(d[i + 1] - d[i + 2]) > 12) n++
    return n
  })
  expect(color).toBe(0)
  // nothing is won or lost on a drive
  await page.click('#park')
  expect((await w()).mode).toBe('home')
  await expect(page.locator('#park')).toBeHidden()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('warbunny-home') || '{}'))
  expect(saved.wheat).toBe(50)
  expect(saved.own).toEqual(expect.arrayContaining(['garage', 'car']))
  expect(errors).toEqual([])
})

test('the drawn furniture and the car are pictures that load, and each is sold in its room', async ({
  page,
}) => {
  await open(page)
  const r = await page.evaluate(async () => {
    const w = (window as any).__wb
    w.home.wheat = 5000
    w.home.floors = 7
    w.goHome()
    const ids = [
      'petbed',
      'canopy',
      'kitchen',
      'gatling',
      'sofa',
      'armchair',
      'lowtable',
      'cage',
      'garage',
      'car',
    ]
    for (const k of ids) w.buy(k)
    const names = [
      'petbed',
      'canopy',
      'counter',
      'gatling',
      'sofa',
      'armchair',
      'lowtable',
      'cage',
      'lamp2',
      'car',
      'carwheel',
    ]
    const sizes = await Promise.all(
      names.map(
        n =>
          new Promise<number>(done => {
            const i = new Image()
            i.onload = () => done(i.naturalWidth)
            i.onerror = () => done(0)
            i.src = `images/warbunny/${n}.png`
          })
      )
    )
    // every room is drawn with its pictures in place
    for (let f = 0; f < 7; f++) {
      w.s.P.f = f
      for (let i = 0; i < 20; i++) {
        w.step(1 / 60)
        w.draw()
      }
    }
    return { own: w.home.own, sizes, spent: 5000 - w.home.wheat }
  })
  expect(r.own).toEqual(
    expect.arrayContaining([
      'petbed',
      'canopy',
      'kitchen',
      'gatling',
      'sofa',
      'armchair',
      'lowtable',
      'car',
    ])
  )
  expect(r.sizes.every((n: number) => n > 100)).toBe(true)
  expect(r.spent).toBe(45 + 120 + 160 + 140 + 110 + 70 + 60 + 55 + 250 + 400)
  // the drawn stand-ins are gone from the shop
  await page.click('#shop')
  for (const k of ['bed', 'four', 'range', 'ktable', 'pots'])
    await expect(page.locator(`[data-buy=${k}]`)).toHaveCount(0)
  // red is allowed in the house: the sofa and the car show it
  await page.waitForTimeout(500)
  const red = await page.locator('#c').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    let n = 0
    for (let i = 0; i < d.length; i += 4) if (d[i] > 170 && d[i + 1] < 70 && d[i + 2] < 90) n++
    return n
  })
  expect(red).toBeGreaterThan(50)
})

test('the first screen has account, leaderboard, settings and install buttons', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.addInitScript(fakeKit)
  await open(page)
  for (const id of ['mk', 'si', 'lb', 'set', 'inst'])
    await expect(page.locator('#' + id)).toBeVisible()
  // Create account opens the card on the age check, Sign in on the sign-in form
  await page.click('#mk')
  await expect(page.locator('#bage')).toBeVisible()
  await page.click('#bx')
  await page.click('#si')
  await expect(page.locator('#bgo')).toHaveText('Sign in')
  await expect(page.locator('#bf')).toBeVisible()
  await page.click('#bx')
  // settings: sound, music and text size, kept in step with the game's own switches
  await page.click('#set')
  await expect(page.locator('#o-txt')).toHaveText('Text size: small')
  await page.click('#o-txt')
  await expect(page.locator('#o-txt')).toHaveText('Text size: medium')
  expect(await page.evaluate(() => (window as any).__wb.home.text)).toBe(1)
  await page.click('#o-mus')
  await expect(page.locator('#o-mus')).toHaveText('Music off')
  await expect(page.locator('#mus')).toHaveText('Music off')
  await page.click('#o-snd')
  await expect(page.locator('#o-snd')).toHaveText('Sound off')
  await page.click('#o-x')
  await expect(page.locator('#opts')).toBeHidden()
  // with no install prompt from the browser, the button says how to do it by hand
  await page.click('#inst')
  await expect(page.locator('#insay')).toContainText('Add to Home')
  expect(errors).toEqual([])
})

test('the second set of drawn furniture loads and is sold in its rooms', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await open(page)
  const r = await page.evaluate(async () => {
    const w = (window as any).__wb
    w.home.wheat = 5000
    w.home.floors = 7
    w.goHome()
    const ids = ['fire', 'vanity', 'towels', 'fourpost', 'nightstand', 'gram', 'screen', 'chand']
    const more = ['pantry', 'stool', 'sewing', 'hatbox', 'horse', 'fountain', 'gbench']
    for (const k of [...ids, ...more]) w.buy(k)
    const sizes = await Promise.all(
      [...ids, ...more, 'counter', 'cupboards'].map(
        n =>
          new Promise<number>(done => {
            const i = new Image()
            i.onload = () => done(i.naturalWidth)
            i.onerror = () => done(0)
            i.src = `images/warbunny/${n}.png`
          })
      )
    )
    for (let f = 0; f < 7; f++) {
      w.s.P.f = f
      for (let i = 0; i < 20; i++) {
        w.step(1 / 60)
        w.draw()
      }
    }
    return { own: w.home.own, sizes, spent: 5000 - w.home.wheat }
  })
  expect(r.own).toHaveLength(15)
  expect(r.sizes.every((n: number) => n > 100)).toBe(true)
  expect(r.spent).toBe(150 + 95 + 40 + 200 + 50 + 90 + 85 + 130 + 90 + 40 + 80 + 35 + 65 + 180 + 75)
  expect(errors).toEqual([])
})

// ---------- polish, saddles and the boat ----------
// counts pixels of the game's canvas that match a test, on a grid
const count = (page: any, test: string, box = [0, 0, 1, 1]) =>
  page.locator('#c').evaluate(
    (c: HTMLCanvasElement, [test, box]: [string, number[]]) => {
      const f = new Function('r', 'g', 'b', 'return ' + test)
      const x0 = Math.floor(c.width * box[0]),
        y0 = Math.floor(c.height * box[1]),
        w = Math.floor(c.width * (box[2] - box[0])),
        h = Math.floor(c.height * (box[3] - box[1]))
      const d = c.getContext('2d')!.getImageData(x0, y0, w, h).data
      let n = 0
      for (let i = 0; i < d.length; i += 28) if (f(d[i], d[i + 1], d[i + 2])) n++
      return n
    },
    [test, box] as [string, number[]]
  )
const BLUE = 'b > r + 40 && b > 150'
const RED = 'r > 150 && g < 80 && b < 90'

test('a fence is drawn where a level has one', async ({ page }) => {
  await open(page)
  // a fence is two rails 76 wide. Nothing else in the first level draws a bar that size
  const rails = await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    w.go(1)
    w.s.P.x = 1500
    for (let i = 0; i < 200; i++) {
      w.s.P.x = 1500
      w.step(1 / 60)
      w.draw()
    }
    const g = (document.getElementById('c') as HTMLCanvasElement).getContext('2d')!
    const fill = g.fillRect.bind(g)
    let n = 0
    g.fillRect = (x: number, y: number, a: number, b: number) => {
      if (a === 76 && b === 7) n++
      fill(x, y, a, b)
    }
    w.draw()
    g.fillRect = fill
    return n
  })
  expect(rails).toBeGreaterThanOrEqual(2)
  expect(rails % 2).toBe(0)
})

test('score pops and tips sit on a white plate', async ({ page }) => {
  await open(page)
  await page.evaluate(() => (window as any).__wb.go(1))
  const tip = page.locator('#tip')
  await expect(tip).toBeVisible()
  expect(await tip.evaluate(e => getComputedStyle(e).backgroundColor)).toBe('rgb(255, 255, 255)')
  // with nothing to say, the plate is gone
  await page.evaluate(() => ((window as any).__stop = 1))
  await tip.evaluate(e => (e.textContent = ''))
  await expect(tip).toBeHidden()
})

test('Chapter 12: the boat is black and white at the boathouse and the lake turns blue', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await bots(page)
  const F = await page.evaluate(() => (window as any).FLOW.map((f: any) => f.id || f.kind))
  const at = F.indexOf('boathouse')
  expect(F.slice(at - 1, at + 5)).toEqual([
    'launch',
    'boathouse',
    'aboard',
    'lake',
    'moored',
    'done',
  ])
  // the conversation at the jetty: nothing on the estate is in colour, the boat included
  await page.evaluate(at => {
    const w = (window as any).__wb
    w.go(at + 1)
    for (let i = 0; i < 30; i++) w.step(1 / 60)
    w.unveil()
    w.draw()
  }, at)
  await page.waitForFunction(() => {
    const w = (window as any).__wb
    w.draw()
    return true
  })
  await page.waitForTimeout(400)
  await page.evaluate(() => (window as any).__wb.draw())
  expect(await count(page, 'Math.abs(r - g) > 14 || Math.abs(g - b) > 14')).toBe(0)
  // the ride: grey water at the start
  await page.evaluate(at => {
    const w = (window as any).__wb
    w.go(at + 2)
    w.unveil()
    w.draw()
  }, at)
  expect(await count(page, BLUE)).toBe(0)
  // the automated rider crosses without a fall, and by then the water is blue and the boat red
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    const half = () => {
      for (let i = 0; i < 60 * 14 && w.s.mode === 'ride'; i++) {
        const P = w.s.P
        for (const q of w.s.R.things) {
          const d = q.x - P.x
          if (!q.off && P.h <= 0 && q.k === 'rail' && d > 0 && d < 62 + 43) w.jump()
        }
        for (const b of w.s.shots)
          if (!b.gone && P.h <= 0 && b.x - P.x > 0 && b.x - P.x < 40 + (430 + 680) * 0.2) w.jump()
        w.step(1 / 60)
      }
    }
    half()
    w.unveil()
    w.draw()
    return { x: w.s.P.x, hp: w.s.P.hp, splats: w.s.splats.length }
  })
  expect(r.x).toBeGreaterThan(5000)
  expect(r.hp).toBe(3)
  // a boat leaves no paint
  expect(r.splats).toBe(0)
  expect(await count(page, BLUE)).toBeGreaterThan(200)
  expect(await count(page, RED)).toBeGreaterThan(2)
  const done = await page.evaluate(() => (window as any).wbRide((window as any).__wb))
  expect(done.done).toBe(true)
  expect(done.stats.falls).toBe(0)
  await expect(page.locator('#et')).toHaveText('You brought her home')
  expect(errors).toEqual([])
})

test('finishing Chapter 12 builds a dock, moors the boat and offers a sail', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await open(page)
  // a save that had finished the story before Chapter 12 existed is offered it
  await page.evaluate(() => {
    const F = (window as any).FLOW
    const end = F.findIndex((f: any) => f.kind === 'done' && /story is finished/.test(f.tip)) + 1
    localStorage.setItem(
      'warbunny-home',
      JSON.stringify({ wheat: 0, floors: 1, own: [], ch: end, chap: 11, done: 1, boar: 'Biscuit' })
    )
  })
  await page.reload()
  await page.waitForFunction(() => (window as any).__wb)
  await expect(page.locator('#go')).toHaveText(/Chapter 12/)
  await page.evaluate(() => (window as any).__wb.goHome())
  await expect(page.locator('#sail')).toBeHidden()
  expect(await count(page, BLUE)).toBe(0)
  await page.evaluate(() => {
    const w = (window as any).__wb
    w.go((window as any).FLOW.findIndex((f: any) => f.boat))
  })
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('warbunny-home') || '{}'))
  expect(saved.boat).toBe(1)
  expect(saved.chap).toBe(12)
  await expect(page.locator('#sail')).toBeVisible()
  await expect(page.locator('#tip')).toHaveText(/dock/)
  // blue water and a red boat at the left of the grounds. On a phone he walks left to see them
  await page.evaluate(() => ((window as any).__wb.s.P.x = 40))
  await page.waitForTimeout(1500)
  expect(await count(page, BLUE, [0, 0.5, 0.5, 1])).toBeGreaterThan(50)
  expect(await count(page, RED, [0, 0.4, 0.5, 1])).toBeGreaterThan(0)
  await page.click('#sail')
  expect(await page.evaluate(() => (window as any).__wb.s.mode)).toBe('drive')
  await expect(page.locator('#park')).toHaveText('Sail home')
  await page.waitForTimeout(900)
  expect(await count(page, BLUE, [0, 0.5, 1, 1])).toBeGreaterThan(500)
  await page.click('#park')
  expect(await page.evaluate(() => (window as any).__wb.s.mode)).toBe('home')
  expect(errors).toEqual([])
})

test('the drawn clothes load, show red at home and turn white on a job', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await open(page)
  const names = ['top', 'cap', 'crown', 'knot', 'tails', 'ruff', 'collar', 'cape', 'mono', 'wings']
  const r = await page.evaluate(async names => {
    const w = (window as any).__wb
    w.home.wheat = 999
    w.goHome()
    for (const k of ['top', 'scarf', 'wings']) w.dress(k)
    const sizes = await Promise.all(
      names.map(
        (n: string) =>
          new Promise<number>(done => {
            const i = new Image()
            i.onload = () => done(i.naturalWidth)
            i.onerror = () => done(0)
            i.src = `images/warbunny/wear-${n}.png`
          })
      )
    )
    const c = document.getElementById('c') as HTMLCanvasElement
    const red = () => {
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
      let n = 0
      for (let i = 0; i < d.length; i += 4) if (d[i] > d[i + 1] + 40 && d[i] > d[i + 2] + 40) n++
      return n
    }
    // twice, a moment apart: the first draw asks for the pictures, the second has them
    // the game's own loop draws: the first frames ask for the pictures, later ones have them
    await new Promise(done => setTimeout(done, 1500))
    w.draw()
    const home = red()
    w.go(0)
    w.endTalk && w.s.mode === 'talk' && w.endTalk()
    await new Promise(done => setTimeout(done, 1500))
    w.draw()
    return { sizes, home, mode: w.s.mode, job: red() }
  }, names)
  expect(r.sizes.every((n: number) => n > 100)).toBe(true)
  expect(r.home).toBeGreaterThan(20)
  expect(r.mode).toBe('play')
  expect(r.job).toBe(0)
  expect(errors).toEqual([])
})

test('a fence Joey has to jump is drawn where it stops him', async ({ page }) => {
  await open(page)
  const r = await page.evaluate(async () => {
    const w = (window as any).__wb
    w.go(2)
    for (let j = 0; j < 80 && w.s.mode === 'talk'; j++) w.endTalk()
    const lv = (window as any).LEVELS.yard
    const calls: number[] = []
    const real = CanvasRenderingContext2D.prototype.fillRect
    // a fence is three posts 54 tall and 7 wide, standing on the ground
    CanvasRenderingContext2D.prototype.fillRect = function (x, y, a, b) {
      if (a === 7 && b === 54 && y === -54) calls.push(x)
      return real.call(this, x, y, a, b)
    }
    w.s.P.x = lv.fences[0] - 120
    for (const e of w.s.G) e.x = -9999
    // frames drawn here, so the test does not wait on the browser's own timing.
    // A second and a half of them, for the view to slide over to where he now stands
    for (let i = 0; i < 90; i++) {
      w.step(1 / 60)
      w.draw()
    }
    CanvasRenderingContext2D.prototype.fillRect = real
    ;(window as any).__stop = 1
    w.key.right = 1
    for (let i = 0; i < 120; i++) w.step(1 / 60)
    w.key.right = 0
    return { mode: w.s.mode, fence: lv.fences[0], posts: [...new Set(calls)], x: w.s.P.x }
  })
  expect(r.mode).toBe('play')
  expect(r.posts).toEqual([r.fence - 30, r.fence - 3, r.fence + 24])
  // and he is held on the near side of it until he jumps
  expect(Math.round(r.x)).toBe(r.fence - 24)
})

test('the drawn ball guests and the saddles load and are used', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await open(page)
  const r = await page.evaluate(async () => {
    const w = (window as any).__wb
    const names = ['guest-plain', 'guest-fan', 'guest-stick', 'guest-glass', 'guest-fox']
    const saddles = ['wear-saddle-boar', 'wear-saddle-wolf', 'wear-saddle-deer']
    const sizes = await Promise.all(
      [...names, ...saddles].map(
        n =>
          new Promise<number>(done => {
            const i = new Image()
            i.onload = () => done(i.naturalWidth)
            i.onerror = () => done(0)
            i.src = `images/warbunny/${n}.png`
          })
      )
    )
    const drawn: string[] = []
    const real = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (...a: any[]) {
      const src = (a[0] && a[0].src) || ''
      const m = /(guest-\w+|wear-saddle-\w+)\.png/.exec(src)
      if (m && !drawn.includes(m[1])) drawn.push(m[1])
      return (real as any).apply(this, a)
    }
    const frames = async () => {
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < 60; i++) {
          w.step(1 / 60)
          w.draw()
        }
        await new Promise(done => setTimeout(done, 400))
      }
    }
    // the ballroom, standing where a rabbit, a fox and another rabbit can all be seen
    w.go((window as any).FLOW.findIndex((f: any) => f.id === 'ball'))
    for (let j = 0; j < 80 && w.s.mode === 'talk'; j++) w.endTalk()
    ;(window as any).__stop = 1
    w.s.P.x = 1000
    for (const e of w.s.G) e.x = -9999
    await frames()
    const ball = [...drawn]
    CanvasRenderingContext2D.prototype.drawImage = real
    ;(window as any).__stop = 0
    return { sizes, ball, foxes: (window as any).LEVELS.ball.foxes }
  })
  expect(r.sizes.every((n: number) => n > 100)).toBe(true)
  // guest 2 is a fox, so her picture is the one with the fox's shadow
  expect(r.foxes).toContain(2)
  expect(r.ball).toContain('guest-fox')
  expect(r.ball.filter((n: string) => n !== 'guest-fox').length).toBeGreaterThan(0)
  expect(errors).toEqual([])
})

test('choosing Diane and the deer for the Waterworks does not freeze the game', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await open(page)
  // every level that asks who goes is drawn behind the card before it is reset
  const plays = await page.evaluate(() => {
    const w = (window as any).__wb
    Object.assign(w.home, { diane: 1, dot: 1, done: 1, chap: 11 })
    return (window as any).FLOW.map((f: any, i: number) => (f.kind === 'play' ? i : -1)).filter(
      (i: number) => i > 0
    )
  })
  for (const i of plays) {
    await page.evaluate(i => {
      const w = (window as any).__wb
      w.go(i)
      for (let j = 0; j < 80 && w.s.mode === 'talk'; j++) w.endTalk()
    }, i)
    await expect(page.locator('#pick')).toBeVisible()
    await page.waitForTimeout(120)
  }
  expect(errors).toEqual([])
  const works = await page.evaluate(() =>
    (window as any).FLOW.findIndex((f: any) => f.id === 'works')
  )
  await page.evaluate(i => (window as any).__wb.go(i), works)
  await page.click('#pk-diane')
  await page.click('#pk-deer')
  const from = await page.evaluate(() => {
    const w = (window as any).__wb
    w.key.right = 1
    return { mode: w.s.mode, who: w.s.who, pal: w.s.pal, x: w.s.P.x }
  })
  expect(from).toMatchObject({ mode: 'play', who: 'diane', pal: 'deer' })
  // the game's own loop is still running: she walks
  await expect
    .poll(() => page.evaluate(() => (window as any).__wb.s.P.x))
    .toBeGreaterThan(from.x + 30)
  expect(errors).toEqual([])
})

test('the countess sees Joey in her light only while she watches the road', async ({ page }) => {
  await open(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    const cross = (wait: (e: any) => boolean) => {
      w.job('boar')
      const s = w.s
      s.G.forEach((e: any) => (e.dead = 1))
      s.P.x = s.eye.a - 30
      for (let i = 0; i < 900 && !wait(w.s.eye); i++) w.step(1 / 60)
      w.key.right = 1
      for (let i = 0; i < 200 && w.s.P.x < w.s.eye.b + 5; i++) w.step(1 / 60)
      w.key.right = 0
      return { seen: w.s.stats.seen, x: w.s.P.x, past: w.s.eye.b, wall: w.s.wall.x }
    }
    return {
      // she has just turned away, and stays turned for longer than the walk across
      away: cross(e => !e.on && e.left > 2.5),
      // she has just turned to the road
      watching: cross(e => e.on && e.left > 2),
    }
  })
  expect(r.away.seen).toBe(0)
  expect(r.away.x).toBeGreaterThan(r.away.past)
  expect(r.watching.seen).toBe(1)
  // her light stops short of the wall, so calling the boar there is never seen
  expect(r.away.wall - 52).toBeGreaterThan(r.away.past)
})

test('an open door leads to a room, and a purse pays coins without changing the score', async ({
  page,
}) => {
  await open(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    w.go(1)
    for (let j = 0; j < 80 && w.s.mode === 'talk'; j++) w.endTalk()
    const run = (n: number) => {
      for (let i = 0; i < n; i++) w.step(1 / 60)
      w.draw()
    }
    w.s.G.forEach((e: any) => (e.dead = 1))
    const rooms = w.s.LV.rooms,
      zones = w.s.LV.zones
    // the purse
    const door = (zones[4][0] + zones[4][1]) / 2
    w.s.P.x = door
    run(30)
    const pts = w.total()
    w.jump()
    run(10)
    const inside = w.s.mode
    w.key.right = 1
    run(120)
    w.key.right = 0
    w.key.left = 1
    run(40)
    const got = w.s.loot
    for (let i = 0; i < 400 && w.s.mode === 'room'; i++) run(1)
    w.key.left = 0
    const back = { mode: w.s.mode, x: w.s.P.x, shut: !!w.s.shut[4], pts: w.total() - pts }
    // a second visit is refused: up is an ordinary jump again
    run(30)
    w.s.P.x = door
    run(30)
    w.jump()
    run(5)
    const again = w.s.mode
    run(120)
    // the sleeping guard: walking while his eye is open wakes him
    w.s.P.x = (zones[10][0] + zones[10][1]) / 2
    run(30)
    w.jump()
    run(1)
    const calm = w.s.mode
    run(135)
    w.key.right = 1
    run(30)
    w.key.right = 0
    return {
      rooms,
      inside,
      got,
      back,
      again,
      calm,
      woke: { mode: w.s.mode, seen: w.s.stats.seen, shut: !!w.s.shut[10], loot: w.s.loot },
      door,
    }
  })
  expect(r.rooms[4]).toEqual(['purse', 6])
  expect(r.inside).toBe('room')
  expect(r.got).toBe(6)
  expect(r.back).toEqual({ mode: 'play', x: r.door, shut: true, pts: 0 })
  expect(r.again).toBe('play')
  expect(r.calm).toBe('room')
  expect(r.woke).toEqual({ mode: 'play', seen: 1, shut: true, loot: 6 })
})

test('a sleeping guard can be passed by standing still while his eye is open', async ({ page }) => {
  await open(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    w.go(1)
    for (let j = 0; j < 80 && w.s.mode === 'talk'; j++) w.endTalk()
    w.s.G.forEach((e: any) => (e.dead = 1))
    const z = w.s.LV.zones[10]
    w.s.P.x = (z[0] + z[1]) / 2
    for (let i = 0; i < 30; i++) w.step(1 / 60)
    w.jump()
    // walk only in the first 1.9 s of each 3.4 s, when he is sound asleep
    let dir = 1
    for (let i = 0; i < 3000 && w.s.mode === 'room'; i++) {
      const calm = w.s.RM.t % 3.4 < 1.9
      if (w.s.RM.got) dir = -1
      w.key.right = calm && dir > 0 ? 1 : 0
      w.key.left = calm && dir < 0 ? 1 : 0
      w.step(1 / 60)
      w.draw()
    }
    w.key.left = w.key.right = 0
    return { mode: w.s.mode, seen: w.s.stats.seen, loot: w.s.loot }
  })
  expect(r).toEqual({ mode: 'play', seen: 0, loot: 12 })
})

test("a room visited on tonight's job plays back the same way", async ({ page }) => {
  await open(page)
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    // every night has its rooms, and the same night always has the same ones
    const nights = ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'].map(d => {
      const a = (window as any).nightly(d),
        b = (window as any).nightly(d)
      return {
        same: JSON.stringify(a.rooms) === JSON.stringify(b.rooms),
        doors: a.zones.filter((z: any) => z[2] === 'arch').length,
        rooms: Object.keys(a.rooms).length,
        arch: Object.keys(a.rooms).every(i => a.zones[i][2] === 'arch'),
      }
    })
    w.job('boar')
    const run = (n: number) => {
      for (let i = 0; i < n; i++) w.step(1 / 60)
    }
    // walk to the first open door, wait for a moment when no guard is after him, and go in
    const z = w.s.LV.zones[2],
      door = (z[0] + z[1]) / 2
    w.key.right = 1
    for (let i = 0; i < 2000 && w.s.P.x < door; i++) run(1)
    w.key.right = 0
    run(20)
    for (let i = 0; i < 2000 && w.s.mode === 'play'; i++) {
      w.jump()
      run(30)
    }
    const inside = w.s.mode
    w.key.right = 1
    run(120)
    w.key.right = 0
    w.key.left = 1
    for (let i = 0; i < 600 && w.s.mode === 'room'; i++) run(1)
    w.key.left = 0
    run(30)
    const was = { loot: w.s.loot, x: w.s.P.x, seen: w.s.stats.seen, n: w.rec.n, hp: w.s.P.hp }
    const out = w.replay(JSON.parse(JSON.stringify(w.rec)))
    return {
      nights,
      inside,
      was,
      now: { loot: w.s.loot, x: w.s.P.x, seen: w.s.stats.seen, n: out.steps, hp: w.s.P.hp },
    }
  })
  for (const n of r.nights)
    expect(n).toEqual({ same: true, doors: n.doors, rooms: n.doors, arch: true })
  expect(r.inside).toBe('room')
  expect(r.was.loot).toBe(6)
  expect(r.now).toEqual(r.was)
})

test('the riding pictures are the size the game cuts them to', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('/warbunny#test')
  await page.waitForFunction(() => (window as any).__wb)
  // n, w and h, as in the RUN table in game.js
  const want: Record<string, number[]> = {
    wolf: [9, 441, 306],
    boar: [9, 403, 305],
    deer: [14, 350, 341],
  }
  const got = await page.evaluate(
    names =>
      Promise.all(
        names.map(
          n =>
            new Promise<number[]>(res => {
              const i = new Image()
              i.onload = () => res([i.naturalWidth, i.naturalHeight])
              i.onerror = () => res([0, 0])
              i.src = `images/warbunny/run-${n}.png`
            })
        )
      ),
    Object.keys(want)
  )
  Object.values(want).forEach((q, k) => expect(got[k]).toEqual([q[0] * q[1], q[2]]))
  // a chase and a leap both draw with them and throw nothing
  await page.evaluate(async () => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    // dressed, so the clothes are drawn over the picture too
    w.home.wear = { own: ['top', 'cape', 'mono'], on: { hat: 'top', neck: 'cape', face: 'mono' } }
    w.go((window as any).FLOW.findIndex((f: any) => f.kind === 'ride'))
    w.unveil()
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 20; i++) w.step(1 / 60)
      w.draw()
      await new Promise(r => setTimeout(r, 150))
    }
    w.jump()
    for (let i = 0; i < 10; i++) w.step(1 / 60)
    w.draw()
  })
  expect(errors).toEqual([])
})

test('in a chase Joey wears his red, and nothing else there is red', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.goto('/warbunny#test')
  await page.waitForFunction(() => (window as any).__wb)
  const r = await page.evaluate(async () => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    const c = document.getElementById('c') as HTMLCanvasElement
    // the wardrobe's red, and not the pink or purple of an animal or its paint
    const red = () => {
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
      let n = 0
      for (let i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i + 1] < 70 && d[i + 2] < 90) n++
      return n
    }
    const chase = async (on: object) => {
      w.home.wear = { own: ['scarf', 'bow', 'cape', 'crown'], on }
      w.go((window as any).FLOW.findIndex((f: any) => f.kind === 'ride'))
      w.unveil()
      for (let i = 0; i < 40; i++) w.step(1 / 60)
      // the first draw asks for the pictures, a later one has them
      for (let k = 0; k < 6; k++) {
        w.draw()
        await new Promise(done => setTimeout(done, 300))
      }
      w.draw()
      return red()
    }
    const bare = await chase({})
    const dressed = await chase({ neck: 'scarf' })
    // in a level the same scarf is white
    w.go(1)
    w.unveil()
    w.endTalk && w.s.mode === 'talk' && w.endTalk()
    for (let k = 0; k < 4; k++) {
      w.draw()
      await new Promise(done => setTimeout(done, 300))
    }
    return { bare, dressed, level: red(), mode: w.s.mode }
  })
  // a stray pixel or two where colours meet at an edge is not cloth
  expect(r.bare).toBeLessThan(12)
  expect(r.dressed).toBeGreaterThan(r.bare + 30)
  expect(r.level).toBeLessThan(12)
  expect(errors).toEqual([])
})

test('every animal in the house can be petted, and each one visits every floor', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await open(page)
  const all = [
    'crow',
    'wolf',
    'deer',
    'octopus',
    'bear',
    'ram',
    'beetle',
    'falcon',
    'pangolin',
    'owl',
    'lynx',
  ]
  const r = await page.evaluate(pals => {
    const w = (window as any).__wb
    Object.assign(w.home, { floors: 4, done: 1, chap: 11, fox: 'home', pals, own: ['petbed'] })
    w.goHome()
    ;(window as any).__stop = 1
    const tip = document.getElementById('tip')!.textContent
    const kinds = w.mates.map((o: any) => o.k || 'crow').sort()
    // twelve minutes of the house. Note the floor each one is on
    const seen: Record<string, Set<number>> = {}
    for (let i = 0; i < 60 * 720; i++) {
      w.step(1 / 60)
      for (const o of w.mates) {
        const f = o.f !== undefined ? o.f : Math.max(0, Math.min(3, Math.floor(-(o.y - 30) / 250)))
        ;(seen[o.k || 'crow'] = seen[o.k || 'crow'] || new Set()).add(f)
      }
    }
    // pet each of them where it stands
    const liked: Record<string, number> = {}
    for (const o of w.mates) {
      // move the others out of the way, so the tap can only land on this one
      const rest = w.mates.filter((m: any) => m !== o),
        xs = rest.map((m: any) => m.x)
      for (const m of rest) m.x = -5000
      const [, x, y] = w.reach.find((q: any) => q[0] === o)
      liked[o.k || 'crow'] = w.petAt(x, y - 20) === o ? o.hop : 0
      rest.forEach((m: any, i: number) => (m.x = xs[i]))
    }
    return {
      tip,
      kinds,
      floors: Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, v.size])),
      liked,
      miss: w.petAt(-900, -40),
    }
  }, all)
  expect(r.tip).toBe('Tap any animal to pet it.')
  expect(r.kinds).toEqual([...all, 'boar', 'foxc'].sort())
  for (const k of r.kinds) {
    expect(r.floors[k], k + ' floors').toBe(4)
    expect(r.liked[k], k + ' petted').toBeCloseTo(0.4, 5)
  }
  // a tap where nobody stands pets nobody
  expect(r.miss).toBeNull()
  expect(errors).toEqual([])
})

test('a tap on the screen pets the animal under it and hearts rise', async ({ page }) => {
  await open(page)
  const at = await page.evaluate(() => {
    const w = (window as any).__wb
    Object.assign(w.home, { floors: 1, done: 1, chap: 3, pals: ['crow', 'wolf'] })
    w.goHome()
    for (let i = 0; i < 30; i++) w.step(1 / 60)
    w.draw()
    const wolf = w.mates.find((o: any) => o.k === 'wolf')
    return w.spot(wolf.x, -50)
  })
  await page.mouse.click(at[0], at[1])
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    const by = (k: string) => w.mates.find((o: any) => o.k === k)
    return { wolf: by('wolf').hop, boar: by('boar').hop }
  })
  expect(r.wolf).toBeGreaterThan(0)
  expect(r.boar).toBeFalsy()
})

test("tonight's job can be done with the deer, octopus, bear, ram or beetle", async ({ page }) => {
  test.setTimeout(120000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await open(page)
  await page.addScriptTag({ path: 'tests/warbunny-bots.js' })
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    ;(window as any).__stop = 1
    const want: Record<string, string> = {
      octopus: 'vault',
      bear: 'heavy',
      ram: 'rock',
      beetle: 'chain',
    }
    const out: any[] = []
    for (const pal of ['deer', 'octopus', 'bear', 'ram', 'beetle'])
      for (let i = 0; i < 12; i++) {
        const date = new Date(Date.UTC(2027, 2, 1) + i * 864e5).toISOString().slice(0, 10)
        for (const bot of ['wbGhost', 'wbDare']) {
          w.home.pals = [pal]
          w.job(pal, date)
          const L = w.s.LV
          // the one wall is the kind this animal gets him past, where the brick wall stands
          const built =
            pal === 'deer'
              ? L.roofs.length === 1 && L.roofs[0][0] < L.wall && w.s.walls.length === 0
              : w.s.walls.length === 1 &&
                w.s.walls[0].kind === want[pal] &&
                w.s.walls[0].x === L.wall
          const b = (window as any)[bot](w)
          const rec = JSON.parse(JSON.stringify(w.rec))
          const score = w.total()
          // each run is played again from its inputs, as the server does
          const again = w.replay(rec)
          out.push({
            id: `${pal} ${date} ${bot}`,
            ok:
              built &&
              b.done &&
              (bot === 'wbGhost' ? b.stats.seen === 0 : b.stats.hits === 0) &&
              again.done &&
              again.score === score,
          })
        }
      }
    // with the boar again, the wall is brick and no building is left standing
    w.job('boar', '2027-03-01')
    const boar = { roofs: w.s.LV.roofs, brick: w.s.walls.length === 1 && w.s.walls[0].brick }
    // everyone freed: the card offers all eleven
    w.home.pals = [
      'crow',
      'wolf',
      'deer',
      'octopus',
      'bear',
      'ram',
      'beetle',
      'falcon',
      'pangolin',
      'owl',
      'lynx',
    ]
    w.job()
    const card = [...document.querySelectorAll('#pa button')].map(b => (b as HTMLElement).dataset.k)
    return { bad: out.filter(o => !o.ok).map(o => o.id), n: out.length, boar, card }
  })
  expect(r.n).toBe(120)
  expect(r.bad).toEqual([])
  expect(r.boar).toEqual({ roofs: null, brick: true })
  expect(r.card).toEqual([
    'boar',
    'crow',
    'deer',
    'octopus',
    'bear',
    'ram',
    'beetle',
    'falcon',
    'pangolin',
    'owl',
    'lynx',
  ])
  expect(errors).toEqual([])
})

test('a night with the newer pieces has lamps, a cart road and spring guns, and one without is as it was', async ({
  page,
}) => {
  test.setTimeout(120000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await open(page)
  await page.addScriptTag({ path: 'tests/warbunny-bots.js' })
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    const night = (window as any).nightly
    ;(window as any).__stop = 1
    const FROM = '2027-01-08'
    const day = (from: string, i: number) =>
      new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10)
    // a night built for a copy of the game that names no pieces has none of them
    const old = night(day(FROM, 3))
    let lamps = 0,
      carts = 0
    const unfair: string[] = []
    for (let i = 0; i < 200; i++) {
      const d = day(FROM, i),
        L = night(d, 'n')
      lamps += L.lamps.length ? 1 : 0
      carts += L.carts.length
      const ends = L.guards.flatMap((g: number[]) =>
        L.zones.map((z: any[], k: number) => (z[1] > g[0] - 60 && z[0] < g[1] ? k : -1))
      )
      const wallAt = L.zones.findIndex((z: any[]) => z[1] === L.wall - 430)
      // a lamp is in a doorway, away from every guard's road and from the wall
      if (
        L.lamps.length > 2 ||
        L.lamps.some(
          (k: number) =>
            L.zones[k][2] !== 'arch' || ends.includes(k) || k === wallAt || k === wallAt + 1
        )
      )
        unfair.push(d + ' lamp')
      // a cart stands on a long road, has room to roll, and a guard walks that road
      for (const [x, max] of L.carts) {
        const k = L.zones.findIndex((z: any[]) => z[1] === x - 110),
          road = L.zones[k + 1][0] - L.zones[k][1]
        if (road !== 700 || max - x < 300 || !L.guards.some((g: number[]) => g[0] === x - 80))
          unfair.push(d + ' cart')
      }
    }
    // both players, every animal, on nights that between them have every new piece
    const out: any[] = []
    let withLamp = 0,
      withCart = 0
    for (let i = 53; i < 63; i++) {
      const date = day(FROM, i),
        L0 = night(date, 'n')
      withLamp += L0.lamps.length ? 1 : 0
      withCart += L0.carts.length
      for (const pal of w.NIGHT)
        for (const bot of ['wbGhost', 'wbDare']) {
          w.home.pals = [pal]
          w.job(pal, date, 'n')
          const b = (window as any)[bot](w)
          const rec = JSON.parse(JSON.stringify(w.rec))
          const score = w.total()
          const again = w.replay(rec)
          const ok =
            b.done &&
            (bot === 'wbGhost' ? b.stats.seen === 0 : b.stats.hits === 0) &&
            again.done &&
            again.score === score
          if (!ok) out.push(`${pal} ${date} ${bot}`)
        }
    }
    // the pangolin: spring guns at the wall on a newer night, no wall on an older one
    w.home.pals = ['pangolin']
    w.job('pangolin', day(FROM, 5), 'n')
    const guns = w.s.walls.map((q: any) => q.kind)
    w.job('pangolin', day(FROM, 5), '')
    const before = w.s.walls.length
    return {
      old: { v2: old.v2, lamps: old.lamps, carts: old.carts, tips: old.tips.length },
      lamps,
      carts,
      unfair,
      out,
      withLamp,
      withCart,
      guns,
      before,
      pals: w.NIGHT.length,
    }
  })
  expect(r.old).toEqual({ v2: false, lamps: [], carts: [], tips: 4 })
  // most nights have a cart road, and a good share have a lamp
  expect(r.carts).toBeGreaterThan(90)
  expect(r.lamps).toBeGreaterThan(50)
  expect(r.unfair).toEqual([])
  expect(r.pals).toBe(11)
  expect(r.withLamp).toBeGreaterThan(0)
  expect(r.withCart).toBeGreaterThan(0)
  expect(r.out).toEqual([])
  expect(r.guns).toEqual(['fire'])
  expect(r.before).toBe(0)
  expect(errors).toEqual([])
})

test("the ballroom and a second wall come to tonight's job only once their chapters are finished", async ({
  page,
}) => {
  test.setTimeout(180000)
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await open(page)
  await page.addScriptTag({ path: 'tests/warbunny-bots.js' })
  const r = await page.evaluate(() => {
    const w = (window as any).__wb
    const night = (window as any).nightly
    const FLOW = (window as any).FLOW,
      CH = (window as any).CHAPTERS
    ;(window as any).__stop = 1
    const day = (i: number) => new Date(Date.UTC(2027, 4, 1) + i * 864e5).toISOString().slice(0, 10)
    // the number of the chapter a level is played in
    const chapter = (id: string) => {
      const at = FLOW.findIndex((f: any) => f.kind === 'play' && f.id === id)
      return CH.filter((c: any) => c.at <= at).length
    }
    // what the player's own game asks for at each point in the story
    const asked: Record<string, string> = {}
    const ask = (name: string, chap: number) => {
      w.home.chap = chap
      w.home.pals = ['boar']
      w.job('boar', day(0))
      asked[name] = w.rec.feat
    }
    ask('new', 1)
    ask('before tower', chapter('tower') - 1)
    ask('after tower', chapter('tower'))
    ask('before ball', chapter('ball') - 1)
    ask('after ball', chapter('ball'))
    // the nights themselves
    let two = 0,
      halls = 0
    const unfair: string[] = []
    for (let i = 0; i < 200; i++) {
      const d = day(i),
        base = night(d, 'n'),
        L = night(d, 'nwb')
      if (L.walls.length === 2) two++
      if (L.hall) halls++
      // as many guards as the same night without them, so no more points to be had
      if (L.guards.length !== base.guards.length) unfair.push(d + ' guards')
      // walls well apart, so the animal has rested
      if (L.walls[1] - L.walls[0] < 1000) unfair.push(d + ' walls')
      if (L.hall) {
        const guests = L.zones
          .map((z: any[], k: number) => [z, k])
          .filter(([z]: any) => z[2] === 'guest')
        // seven guests in the room, two of them foxes, and no wall, cart or lamp inside it
        if (
          guests.length !== 7 ||
          L.foxes.length !== 2 ||
          guests.some(([z]: any) => z[0] < L.hall[0] || z[1] > L.hall[1]) ||
          L.foxes.some((k: number) => L.zones[k][2] !== 'guest') ||
          L.walls.some((q: number) => q > L.hall[0] - 60 && q < L.hall[1] + 60) ||
          L.carts.some((c: number[]) => c[1] + 150 > L.hall[0] && c[0] < L.hall[1]) ||
          L.lamps.some((k: number) => L.zones[k][2] !== 'arch') ||
          Object.keys(L.rooms).some(k => L.zones[+k][2] !== 'arch')
        )
          unfair.push(d + ' hall')
        // every cover the road had is still a cover: the foxes are extra guests
        if (L.zones.length - L.foxes.length < base.zones.length + 1) unfair.push(d + ' cover')
      }
    }
    // both players, every animal, on nights with everything
    const out: string[] = []
    let played = 0,
      sum = 0,
      plain = 0
    for (let i = 0; i < 6; i++)
      for (const pal of w.NIGHT)
        for (const bot of ['wbGhost', 'wbDare']) {
          w.home.pals = [pal]
          w.job(pal, day(i), 'nwb')
          const doors = w.s.walls.length,
            roofs = (w.s.LV.roofs || []).length
          const b = (window as any)[bot](w)
          const rec = JSON.parse(JSON.stringify(w.rec))
          const score = w.total()
          const again = w.replay(rec)
          // the same inputs on the night without the pieces are a different night
          const ok =
            rec.feat === 'nwb' &&
            (pal === 'deer'
              ? roofs === 2
              : ['falcon', 'owl', 'lynx'].includes(pal) || doors === 2) &&
            b.done &&
            (bot === 'wbGhost' ? b.stats.seen === 0 : b.stats.hits === 0) &&
            again.done &&
            again.score === score
          if (!ok) out.push(`${pal} ${day(i)} ${bot}`)
          played++
          if (pal === 'boar' && bot === 'wbGhost') {
            sum += score
            w.job(pal, day(i), 'n')
            ;(window as any).wbGhost(w)
            plain += w.total()
          }
        }
    // a fox in the ballroom gives him away, a rabbit does not
    let d = 0
    while (!night(day(d), 'nwb').hall) d++
    const stand = (fox: boolean) => {
      w.home.pals = ['boar']
      w.job('boar', day(d), 'nwb')
      const L = w.s.LV,
        k = L.zones.findIndex(
          (z: any[], i: number) => z[2] === 'guest' && L.foxes.includes(i) === fox
        )
      w.s.G.forEach((g: any) => (g.dead = 1))
      w.s.P.x = (L.zones[k][0] + L.zones[k][1]) / 2
      for (let i = 0; i < 90; i++) w.step(1 / 60)
      return L.told.length
    }
    // a run that names pieces the game does not know is refused
    w.job('boar', day(0), 'nwb')
    ;(window as any).wbGhost(w)
    const rec = JSON.parse(JSON.stringify(w.rec))
    const odd = w.replay({ ...rec, feat: 'x' }).why
    return {
      asked,
      two,
      halls,
      unfair,
      out,
      played,
      sum,
      plain,
      fox: stand(true),
      rabbit: stand(false),
      odd,
    }
  })
  expect(r.asked).toEqual({
    new: 'n',
    'before tower': 'n',
    'after tower': 'nw',
    'before ball': 'nw',
    'after ball': 'nwb',
  })
  expect(r.two).toBe(200)
  expect(r.halls).toBeGreaterThan(90)
  expect(r.unfair).toEqual([])
  expect(r.played).toBe(132)
  expect(r.out).toEqual([])
  // the unseen player scores the same with the pieces as without, to within a lamp or two
  expect(Math.abs(r.sum - r.plain)).toBeLessThanOrEqual(600)
  expect(r.fox).toBe(1)
  expect(r.rabbit).toBe(0)
  expect(r.odd).toBe('bad')
  expect(errors).toEqual([])
})

const SAVED = JSON.stringify({
  wheat: 40,
  floors: 2,
  own: ['fire'],
  ch: 0,
  chap: 2,
  done: 1,
  pals: ['crow'],
  boar: 'Biscuit',
})

test('the house has a button back to the main menu', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(s => localStorage.setItem('warbunny-home', s), SAVED)
  await open(page)
  await page.click('#house1')
  await expect(page.locator('#main')).toBeVisible()
  await expect(page.locator('#main')).toHaveText('Menu')
  await page.click('#main')
  // the first screen, with everything it offers, and the house's buttons gone
  await expect(page.locator('#start')).toBeVisible()
  await expect(page.locator('#go')).toBeVisible()
  await expect(page.locator('#set')).toBeVisible()
  await expect(page.locator('#bar')).toBeHidden()
  expect(await page.evaluate(() => (window as any).__wb.s.mode)).toBe('start')
  // and back to the house, with nothing lost
  await page.click('#house1')
  await expect(page.locator('#main')).toBeVisible()
  const home = await page.evaluate(() => (window as any).__wb.home)
  expect(home.floors).toBe(2)
  expect(home.own).toEqual(['fire'])
  expect(errors).toEqual([])
})

test('deleting an account clears the saved game, so a new account starts from nothing', async ({
  page,
}) => {
  let asked = 0
  await page.route('**/api/delete-account', r => {
    asked++
    return r.fulfill({ json: {} })
  })
  await page.addInitScript(fakeKit)
  // a saved game from before this visit, written once
  await page.addInitScript(s => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1')
      localStorage.setItem('warbunny-home', s)
      localStorage.setItem('warbunny-best', '2300')
      localStorage.setItem('warbunny-age', 'over')
    }
  }, SAVED)
  await open(page)
  await expect(page.locator('#house1')).toBeVisible()
  await page.click('#lb')
  await page.click('#bsw')
  await page.selectOption('#bm', '1')
  await page.selectOption('#by', String(new Date().getFullYear() - 20))
  await page.click('#bok')
  await page.fill('#be', 'someone@example.com')
  await page.fill('#bp', 'a long password')
  await page.click('#bgo')
  await expect(page.locator('#bname')).toContainText('Signed in as')
  // the first press only warns, and says the saved game goes too
  await page.click('#bdel')
  await expect(page.locator('#bdel')).toContainText('saved game')
  expect(asked).toBe(0)
  expect(await page.evaluate(() => localStorage.getItem('warbunny-home'))).toContain('"floors":2')
  const again = page.waitForEvent('load')
  await page.click('#bdel')
  // the page starts again as a new player's
  await again
  await page.waitForFunction(() => (window as any).__wb && !localStorage.getItem('warbunny-best'))
  expect(asked).toBe(1)
  const after = await page.evaluate(() => ({
    home: (window as any).__wb.home,
    age: localStorage.getItem('warbunny-age'),
  }))
  expect(after.home.floors).toBe(1)
  expect(after.home.own).toEqual([])
  expect(after.home.pals || []).toEqual([])
  expect(after.home.wheat).toBe(0)
  expect(after.home.chap || 0).toBe(0)
  expect(after.age).toBe('over')
  await expect(page.locator('#house1')).toBeHidden()
})

test('Settings can start a new game, which erases everything saved on the device', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  // a game six chapters in, written once
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1')
      localStorage.setItem(
        'warbunny-home',
        JSON.stringify({
          wheat: 90,
          floors: 3,
          own: ['fire'],
          ch: 9,
          chap: 6,
          done: 1,
          pals: ['crow', 'deer'],
          boar: 'Biscuit',
          diane: 1,
        })
      )
      localStorage.setItem('warbunny-best', '2300')
    }
  })
  await open(page)
  await expect(page.locator('#chs button')).toHaveCount(6)
  await page.click('#set')
  await expect(page.locator('#o-new')).toHaveText('Start a new game')
  // the first press only warns
  await page.click('#o-new')
  await expect(page.locator('#o-new')).toContainText('Tap again')
  expect(await page.evaluate(() => localStorage.getItem('warbunny-home'))).toContain('"chap":6')
  // closing Settings takes the warning back
  await page.click('#o-x')
  await page.click('#set')
  await expect(page.locator('#o-new')).toHaveText('Start a new game')
  await page.click('#o-new')
  const again = page.waitForEvent('load')
  await page.click('#o-new')
  await again
  await page.waitForFunction(() => (window as any).__wb)
  // a new player's first screen: no chapters to replay, no house, nothing owned
  await expect(page.locator('#chs button')).toHaveCount(0)
  await expect(page.locator('#house1')).toBeHidden()
  await expect(page.locator('#job1')).toBeHidden()
  const home = await page.evaluate(() => (window as any).__wb.home)
  expect(home.chap || 0).toBe(0)
  expect(home.ch || 0).toBe(0)
  expect(home.floors).toBe(1)
  expect(home.own).toEqual([])
  expect(home.pals || []).toEqual([])
  expect(home.wheat).toBe(0)
  expect(await page.evaluate(() => localStorage.getItem('warbunny-best'))).toBeNull()
  // and with nothing to erase the button is not offered
  await page.click('#set')
  await expect(page.locator('#o-new')).toBeHidden()
  expect(errors).toEqual([])
})
