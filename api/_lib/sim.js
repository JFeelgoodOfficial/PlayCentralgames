// Plays a recorded job again on the server, with the same rules the browser ran.
// It loads the game's own files into an empty page that draws nothing and makes no sound.
const fs = require('fs')
const path = require('path')
const vm = require('vm')

// vercel.json ships the two game files with each server call, at the same place in the tree
const DIR = [
  path.join(__dirname, '..', '..', 'warbunny-game'),
  path.join(process.cwd(), 'warbunny-game'),
].find(d => fs.existsSync(path.join(d, 'game.js')))

// something that accepts any property, any call and any assignment
const thing = () => {
  const kept = {}
  return new Proxy(function () {}, {
    get(_, k) {
      if (k in kept) return kept[k]
      if (k === Symbol.toPrimitive) return () => 0
      if (typeof k === 'symbol' || k === 'then') return undefined
      return (kept[k] = thing())
    },
    set(_, k, v) {
      kept[k] = v
      return true
    },
    apply: () => thing(),
  })
}

let booted = null,
  world = null
function boot() {
  if (booted) return booted
  const els = {}
  const page = {
    WB_HEADLESS: true,
    console,
    document: {
      getElementById: i => (els[i] = els[i] || thing()),
      body: thing(),
      activeElement: null,
    },
    location: { hash: '' },
    localStorage: { getItem: () => null, setItem: () => {} },
    matchMedia: () => ({ matches: true }),
    addEventListener: () => {},
    requestAnimationFrame: () => 0,
    performance: { now: () => 0 },
    innerWidth: 800,
    innerHeight: 600,
    devicePixelRatio: 1,
    WBAudio: thing(),
    Image: class {
      set src(_) {
        Promise.resolve().then(() => this.onload && this.onload())
      }
    },
  }
  page.window = page
  world = page
  vm.createContext(page)
  for (const f of ['levels.js', 'game.js'])
    vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), page, { filename: f })
  // the game sets itself up once its pictures have "loaded"
  booted = new Promise((ok, no) =>
    setImmediate(() => (page.__wb ? ok(page.__wb) : no(new Error('the game did not start'))))
  )
  return booted
}

// run: { v, date, who, pal, n, ev }. Resolves to { done, score, steps }
async function replay(run) {
  const wb = await boot()
  // a copy made inside the page, so nothing in the run can reach back out of it
  return JSON.parse(JSON.stringify(wb.replay(JSON.parse(JSON.stringify(run)))))
}

// for tests: the game and the empty page it runs in
const game = async () => ({ wb: await boot(), page: world })

module.exports = { replay, game, ready: !!DIR }
