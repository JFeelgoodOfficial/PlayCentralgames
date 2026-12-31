// Keeps a copy of War Bunny and of Bunny Warren on the device, so each opens with no connection.
// It touches nothing but the two games' own files and the fonts. Accounts, the board
// and the rest of the site always go to the network.
// Change this name to make every device fetch the pictures again
const CACHE = 'warbunny-v12'
const SHELL = [
  '/warbunny',
  '/manifest.webmanifest',
  '/warbunny-game/audio.js',
  '/warbunny-game/levels.js',
  '/warbunny-game/game.js',
  '/warbunny-game/online.js',
  '/warbunny-game/online-config.json',
  '/images/warbunny/icon-192.png',
]
// every picture the game draws. tests/warbunny.e2e.ts fails if one is missing from this list
const ART =
  'armchair bear beari beetle beetlei bl1 bl2 bl3 bl4 boar boat brl1 brl2 brl3 brl4 cage canopy car carwheel chand counter crow crowhead crowi crowwing cupboards deer deeri diane dl1 dl2 dl3 dl4 dottop dtop ear1 ear2 falcon falconi fire fountain fourpost fox foxc gatling gbench gears ghead gram gtorso guest-fan guest-fox guest-glass guest-plain guest-stick gun hatbox head hob horse lady lamp2 lovers lowtable lynx lynxi nightstand octopus octopusi owl owli pangolin pangolini pantry petbed ram rami ride-wolf rifle rl1 rl2 rl3 rl4 run-boar run-deer run-wolf screen sewing sofa stool torso towels vanity wear-cap wear-cape wear-collar wear-crown wear-knot wear-mono wear-ruff wear-saddle-boar wear-saddle-deer wear-saddle-wolf wear-tails wear-top wear-wings wheat wl1 wl2 wl3 wl4 wolf wolfi'
for (const n of ART.split(' ')) SHELL.push(`/images/warbunny/${n}.png`)
// Bunny Warren: its page, its code and every picture it draws.
// tests/bunnywarren.e2e.ts fails if a picture is missing from this list
const BW_ART =
  'alpaca back bond carrot chicken cow fox gb1 gb2 gb3 gb4 hills horse ob1 ob2 ob3 ob4 pb1 pb2 pb3 pb4 pig rb1 rb2 rb3 rb4 sheep'
SHELL.push(
  '/game',
  '/bunnywarren.webmanifest',
  '/bunnywarren-game/rules.js',
  '/bunnywarren-game/app.js',
  '/images/bunnywarren/icon-192.png'
)
for (const n of BW_ART.split(' ')) SHELL.push(`/images/bunnywarren/${n}.png`)
const FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com']
const bunnyWarren = p =>
  p === '/game' ||
  p === '/game.html' ||
  p === '/bunnywarren.webmanifest' ||
  p.startsWith('/bunnywarren-game/') ||
  p.startsWith('/images/bunnywarren/')
const mine = p =>
  p === '/warbunny' ||
  p === '/warbunny.html' ||
  p === '/manifest.webmanifest' ||
  p.startsWith('/warbunny-game/') ||
  p.startsWith('/images/warbunny/') ||
  bunnyWarren(p)

// a copy is kept only of a plain, complete answer
const keep = async (req, res) => {
  if (res && (res.ok || res.type === 'opaque') && !res.redirected)
    (await caches.open(CACHE)).put(req, res.clone())
  return res
}
// a page that was never stored under the address asked for falls back to its game's own page
const stored = async req =>
  (await caches.match(req, { ignoreSearch: true })) ||
  (req.mode === 'navigate' &&
    (bunnyWarren(new URL(req.url).pathname)
      ? (await caches.match('/game')) || (await caches.match('/game.html'))
      : (await caches.match('/warbunny')) || (await caches.match('/warbunny.html'))))

self.addEventListener('install', e => {
  e.waitUntil(
    Promise.allSettled(SHELL.map(u => fetch(u).then(r => keep(u, r)))).then(() =>
      self.skipWaiting()
    )
  )
})
self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(ks =>
        Promise.all(
          ks.filter(k => k.startsWith('warbunny-') && k !== CACHE).map(k => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  )
})
self.addEventListener('fetch', e => {
  const req = e.request,
    url = new URL(req.url)
  if (req.method !== 'GET') return
  const font = FONTS.includes(url.hostname),
    own = url.origin === self.location.origin && mine(url.pathname)
  if (!font && !own) return
  // pictures and fonts do not change: the stored copy is used first
  if (font || url.pathname.startsWith('/images/'))
    return e.respondWith(stored(req).then(hit => hit || fetch(req).then(r => keep(req, r))))
  // the page and its code: the newest from the network, or the stored copy when that fails or is slow
  e.respondWith(
    new Promise(done => {
      let over = false
      const fall = async () => {
        if (over) return
        const hit = await stored(req)
        if (hit && !over) {
          over = true
          done(hit)
        }
      }
      const slow = setTimeout(fall, 4000)
      fetch(req)
        .then(r => keep(req, r))
        .then(
          r => {
            clearTimeout(slow)
            if (!over) {
              over = true
              done(r)
            }
          },
          async () => {
            clearTimeout(slow)
            await fall()
            if (!over) done(Response.error())
          }
        )
    })
  )
})
