// The whole path against the Firebase emulators: a real sign-up, the real rules, the real server routes.
// Run it with `npm run test:emulator`. It needs Java and the Firebase command line, and is not in CI.
const test = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const { initializeApp } = require('firebase/app')
const { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } = require('firebase/auth')
const fire = require('firebase/firestore')
const { game } = require('../../api/_lib/sim')
const submitRun = require('../../api/submit-run')
const deleteAccount = require('../../api/delete-account')

const app = initializeApp({ projectId: 'demo-warbunny', apiKey: 'demo' })
const auth = getAuth(app),
  db = fire.getFirestore(app)
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
fire.connectFirestoreEmulator(db, '127.0.0.1', 8080)

const tonight = new Date().toISOString().slice(0, 10)
const code = p =>
  p.then(
    () => 'ok',
    e => e.code
  )
const wait = ms => new Promise(r => setTimeout(r, ms))
// one request to a server route, as Vercel would hand it over
const post = (route, body, token, method = 'POST') =>
  new Promise(done => {
    const res = {
      setHeader() {},
      status(s) {
        this.s = s
        return this
      },
      json(j) {
        done({ status: this.s, ...j })
      },
    }
    route({ method, headers: token ? { authorization: `Bearer ${token}` } : {}, body }, res)
  })
let uid, token, run, score

test('an automated player finishes tonight\'s job and its inputs are kept', async () => {
  const { wb, page } = await game()
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'warbunny-bots.js'), 'utf8'), page)
  wb.job('boar', tonight)
  assert.strictEqual(page.wbDare(wb).done, true)
  run = JSON.parse(JSON.stringify(wb.rec))
  score = wb.total()
  assert.ok(score > 0)
})

test('a new player can save a made-up name and nothing else', async () => {
  const c = await createUserWithEmailAndPassword(
    auth,
    `p${Date.now()}@example.com`,
    'a long password'
  )
  uid = c.user.uid
  token = await c.user.getIdToken()
  const me = fire.doc(db, 'users', uid)
  assert.strictEqual(await code(fire.setDoc(me, { name: 'my own words' })), 'permission-denied')
  assert.strictEqual(
    await code(fire.setDoc(me, { name: 'Quiet Heron 42', age: 12 })),
    'permission-denied'
  )
  assert.strictEqual(await code(fire.setDoc(me, { name: 'Quiet Heron 42' })), 'ok')
  assert.strictEqual(
    await code(fire.setDoc(fire.doc(db, 'users', 'someone-else'), { name: 'Quiet Heron 42' })),
    'permission-denied'
  )
  assert.strictEqual(
    await code(fire.getDoc(fire.doc(db, 'users', 'someone-else'))),
    'permission-denied'
  )
})

test('a browser cannot write a score, its own or anyone\'s', async () => {
  const mine = fire.doc(db, 'nights', tonight, 'scores', uid)
  assert.strictEqual(
    await code(fire.setDoc(mine, { uid, name: 'Quiet Heron 42', score: 999999 })),
    'permission-denied'
  )
  assert.strictEqual(
    await code(fire.setDoc(fire.doc(db, 'limits', uid), { ms: 0 })),
    'permission-denied'
  )
  assert.strictEqual(await code(fire.getDoc(fire.doc(db, 'limits', uid))), 'permission-denied')
  assert.strictEqual(
    await code(fire.getDocs(fire.collection(db, 'nights', tonight, 'scores'))),
    'ok'
  )
})

test('the server route turns away a missing or forged sign-in and anything but a POST', async () => {
  assert.strictEqual((await post(submitRun, { run })).status, 401)
  assert.strictEqual((await post(submitRun, { run }, 'not-a-token')).status, 401)
  assert.strictEqual((await post(submitRun, { run }, token, 'GET')).status, 405)
  assert.strictEqual((await post(deleteAccount, {}, 'not-a-token')).status, 401)
})

test('the server refuses a run that does not arrive, then writes the score it worked out itself', async () => {
  const cut = { ...run, n: Math.floor(run.n / 2) }
  assert.strictEqual((await post(submitRun, { run: cut }, token)).error, 'failed-precondition')
  await wait(3200)
  assert.strictEqual(
    (await post(submitRun, { run: { ...run, date: '2020-01-01' } }, token)).error,
    'failed-precondition'
  )
  await wait(3200)
  const out = await post(submitRun, { run: { ...run, score: 999999 } }, token)
  assert.strictEqual(out.status, 200)
  assert.strictEqual(out.score, score)
  const kept = (await fire.getDoc(fire.doc(db, 'nights', tonight, 'scores', uid))).data()
  assert.strictEqual(kept.score, score)
  assert.strictEqual(kept.name, 'Quiet Heron 42')
  const total = (await fire.getDoc(fire.doc(db, 'nights', 'all', 'scores', uid))).data()
  assert.strictEqual(total.score, score)
  assert.strictEqual(total.nights, 1)
  assert.strictEqual((await post(submitRun, { run }, token)).error, 'resource-exhausted')
})

test('deleting the account removes the name, the score and the sign-in', async () => {
  const out = await post(deleteAccount, {}, token)
  assert.strictEqual(out.status, 200)
  assert.strictEqual(out.gone, 1)
  assert.strictEqual(
    (await fire.getDoc(fire.doc(db, 'nights', tonight, 'scores', uid))).exists(),
    false
  )
  assert.strictEqual(
    (await fire.getDoc(fire.doc(db, 'nights', 'all', 'scores', uid))).exists(),
    false
  )
  await auth.signOut()
  assert.strictEqual(
    await code(createUserWithEmailAndPassword(auth, 'again@example.com', 'a long password')),
    'ok'
  )
  await fire.terminate(db)
})
