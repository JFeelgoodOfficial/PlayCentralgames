// Accounts and tonight's board. Switched off while online-config.json says "firebase": null.
// The browser never writes a score. It sends the inputs of a run, and the server plays them again.
const $ = i => document.getElementById(i)
const V = '13.5.1'
const A1 = [
  'Quiet',
  'Swift',
  'Clever',
  'Brave',
  'Gentle',
  'Lucky',
  'Silent',
  'Bold',
  'Merry',
  'Steady',
]
const A2 = ['Heron', 'Badger', 'Otter', 'Wren', 'Marten', 'Hare', 'Finch', 'Stoat', 'Robin', 'Vole']
const pickName = () =>
  `${A1[(Math.random() * 10) | 0]} ${A2[(Math.random() * 10) | 0]} ${10 + ((Math.random() * 90) | 0)}`
const night = () => new Date().toISOString().slice(0, 10)
const show = (i, on = true) => ($(i).hidden = !on)

async function settings() {
  if (location.hash === '#test') return window.WB_TEST_ONLINE || null
  try {
    const r = await fetch('warbunny-game/online-config.json')
    return r.ok ? (await r.json()).firebase : null
  } catch {
    return null
  }
}

// Nothing is fetched from Firebase until the player opens the board,
// unless this browser signed in before. Then a finished job can be sent straight away.
async function start() {
  const cfg = await settings()
  if (!cfg) return
  let ready = null
  const boot = () => (ready = ready || init(cfg))
  const quiet = () => {
    $('lb').disabled = false
    $('lb').textContent = 'Leaderboard'
  }
  $('lb').onclick = async e => {
    const b = e ? e.currentTarget : $('lb')
    $('lb').disabled = true
    $('lb').textContent = 'One moment'
    try {
      ;(await boot()).open(b.id)
    } catch {
      ready = null
      $('lb').textContent = 'The board could not load'
      return setTimeout(quiet, 2500)
    }
    quiet()
  }
  // Create account and Sign in open the same card, on the form asked for
  $('mk').onclick = $('si').onclick = $('lb').onclick
  for (const k of ['lb', 'mk', 'si']) show(k)
  window.WBOnline = {
    async finished(run) {
      if (ready) return (await ready).finished(run)
      $('on').hidden = false
      $('on').textContent = 'Sign in from the first screen to put runs on tonight\'s board.'
    },
  }
  if (cfg.kit || localStorage.getItem('warbunny-signed') === '1') boot().catch(() => (ready = null))
}

async function init(cfg) {
  // the Firebase kit, or a stand-in for automated tests
  let K = cfg.kit
  if (!K) {
    const base = `https://www.gstatic.com/firebasejs/${V}/firebase-`
    const [app, auth, store] = await Promise.all(
      ['app', 'auth', 'firestore'].map(k => import(`${base}${k}.js`))
    )
    K = { ...app, ...auth, ...store }
  }
  const app = K.initializeApp(cfg),
    auth = K.getAuth(app),
    db = K.getFirestore(app)
  if (cfg.emulator) {
    K.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    K.connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  let user = null,
    name = '',
    fresh = pickName(),
    making = false
  const msg = s => ($('bmsg').textContent = s)
  const plain = e =>
    ({
      'auth/invalid-credential': 'That email and password do not match.',
      'auth/email-already-in-use': 'That email already has an account. Sign in.',
      'auth/weak-password': 'Use a longer password.',
      'auth/invalid-email': 'That is not an email address.',
      'auth/too-many-requests': 'Too many tries. Wait a minute.',
      'auth/network-request-failed': 'No connection. Try again when you are online.',
      'auth/configuration-not-found': 'Accounts are not switched on yet.',
      'auth/operation-not-allowed': 'Accounts are not switched on yet.',
    })[e && e.code] || 'That did not work. Try again.'

  // our own server, which checks who is asking by their sign-in token
  async function server(name, body) {
    const r = await fetch(`/api/${name}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await user.getIdToken()}`,
      },
      body: JSON.stringify(body),
    })
    const out = await r.json().catch(() => ({}))
    if (!r.ok) throw Object.assign(new Error(out.message || 'failed'), { code: out.error })
    return out
  }
  // two boards: tonight's job, and every night's best added up
  let which = 'now'
  async function list() {
    const all = which === 'all'
    $('bt-now').setAttribute('aria-pressed', !all)
    $('bt-all').setAttribute('aria-pressed', all)
    $('bd').textContent = all
      ? 'Each player\'s best score from every night, added up.'
      : `The same job for everyone, until midnight at Greenwich. ${night()}`
    $('bl').replaceChildren()
    $('bme').textContent = ''
    try {
      const q = K.query(
        K.collection(db, 'nights', all ? 'all' : night(), 'scores'),
        K.orderBy('score', 'desc'),
        K.limit(20)
      )
      const rows = (await K.getDocs(q)).docs.map(d => d.data())
      // the player pressed the other board while this one was on its way
      if (all !== (which === 'all')) return
      $('bl').replaceChildren(
        ...rows.map(r => {
          const li = document.createElement('li'),
            b = document.createElement('b')
          li.textContent = r.name + ' '
          b.textContent = r.score
          li.append(b)
          if (all) {
            const s = document.createElement('small')
            s.textContent = ` ${r.nights} ${r.nights === 1 ? 'night' : 'nights'}`
            li.append(s)
          }
          if (user && r.uid === user.uid) li.className = 'me'
          return li
        })
      )
      $('bme').textContent = rows.length
        ? ''
        : all
          ? 'Nobody is on the board yet.'
          : 'Nobody has finished tonight\'s job yet.'
    } catch {
      $('bme').textContent = 'The board could not be read just now.'
    }
  }
  for (const k of ['now', 'all'])
    $('bt-' + k).onclick = () => {
      which = k
      list()
    }
  function panel() {
    const under = localStorage.getItem('warbunny-age') === 'under'
    show('bin', !!user)
    show('bf', !user && (!making || sessionStorage.getItem('warbunny-age') === 'ok'))
    show('bage', !user && making && !under && sessionStorage.getItem('warbunny-age') !== 'ok')
    show('bno', !user && making && under)
    show('bnm', making)
    show('bre', making)
    show('bfp', !making)
    $('bgo').textContent = making ? 'Make my account' : 'Sign in'
    $('bsw').textContent = making ? 'I have an account' : 'New here? Make an account'
    $('bp').autocomplete = making ? 'new-password' : 'current-password'
    $('bnm').textContent = `Your name on the board will be ${fresh}.`
    $('bname').textContent = user ? `Signed in as ${name || '...'}.` : ''
    $('mk').hidden = !!user
    $('si').textContent = user ? 'My account' : 'Sign in'
  }
  K.onAuthStateChanged(auth, async u => {
    user = u
    if (u) localStorage.setItem('warbunny-signed', '1')
    else localStorage.removeItem('warbunny-signed')
    name = ''
    if (u) {
      try {
        const d = await K.getDoc(K.doc(db, 'users', u.uid))
        if (d.exists()) name = d.data().name
        else {
          // the account exists but the name was never saved: save one now
          await K.setDoc(K.doc(db, 'users', u.uid), { name: fresh })
          name = fresh
        }
      } catch {
        msg('Your name could not be read just now.')
      }
    }
    panel()
  })

  // the age check. The answer stays in this browser. No birth date is sent anywhere
  const year = new Date().getFullYear()
  for (let y = year; y > year - 100; y--) $('by').add(new Option(y, y))
  $('by').value = ''
  $('bok').onclick = () => {
    const y = +$('by').value,
      m = +$('bm').value
    if (!y || !m) return msg('Choose a month and a year.')
    const now = new Date(),
      age = now.getFullYear() - y - (now.getMonth() + 1 < m ? 1 : 0)
    // the month is all we ask, so someone turning 13 this month waits until next month
    if (age < 13 || (age === 13 && now.getMonth() + 1 === m)) {
      localStorage.setItem('warbunny-age', 'under')
    } else sessionStorage.setItem('warbunny-age', 'ok')
    msg('')
    panel()
  }
  $('bsw').onclick = () => {
    making = !making
    msg('')
    panel()
  }
  $('bre').onclick = () => {
    fresh = pickName()
    panel()
  }
  $('bf').onsubmit = async e => {
    e.preventDefault()
    msg('One moment.')
    try {
      if (making) {
        const c = await K.createUserWithEmailAndPassword(auth, $('be').value, $('bp').value)
        await K.setDoc(K.doc(db, 'users', c.user.uid), { name: fresh })
        name = fresh
      } else await K.signInWithEmailAndPassword(auth, $('be').value, $('bp').value)
      $('bp').value = ''
      msg('')
      panel()
      list()
    } catch (err) {
      msg(plain(err))
    }
  }
  $('bfp').onclick = async () => {
    if (!$('be').value) return msg('Type your email first.')
    try {
      await K.sendPasswordResetEmail(auth, $('be').value)
    } catch {
      // the same message either way, so nobody can test which emails have accounts
    }
    msg('If that email has an account, a reset link is on its way.')
  }
  $('bout').onclick = () => K.signOut(auth)
  $('bdel').onclick = async () => {
    if ($('bdel').dataset.sure !== '1') {
      $('bdel').dataset.sure = '1'
      $('bdel').textContent = 'Tap again. Your saved game goes too'
      return
    }
    msg('Deleting.')
    try {
      await server('delete-account', {})
      await K.signOut(auth)
      // the saved game on this device goes with the account, so a new one starts from nothing.
      // The answer to the age question stays
      window.WB_WIPED = true
      for (const k of ['warbunny-home', 'warbunny-best']) localStorage.removeItem(k)
      location.reload()
      return
    } catch {
      msg('That did not work. Try again.')
    }
    $('bdel').dataset.sure = ''
    $('bdel').textContent = 'Delete my account'
    list()
  }
  const open = want => {
    if (want && !user) making = want === 'mk'
    show('board')
    msg('')
    panel()
    list()
    $('bx').focus()
  }
  $('bx').onclick = () => {
    show('board', false)
    $('lb').focus()
  }
  return {
    open,
    // called by the game when tonight's job is finished
    async finished(run) {
      const el = $('on')
      el.hidden = false
      if (!user)
        return (el.textContent = 'Sign in from the first screen to put runs on tonight\'s board.')
      el.textContent = 'Sending your run to be checked.'
      try {
        const data = await server('submit-run', { run })
        el.textContent =
          data.score >= data.best
            ? `Checked. ${data.score} is on tonight's board.`
            : `Checked: ${data.score}. Your best tonight is still ${data.best}.`
      } catch (err) {
        el.textContent =
          err && err.code === 'failed-precondition'
            ? 'The server could not confirm that run, so it is not on the board.'
            : 'Your run could not be sent just now.'
      }
    },
  }
}
start()
