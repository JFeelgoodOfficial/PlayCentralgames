// The whole path against the Firebase emulators: a real sign-up, the real rules, the real server call.
// Run it with `npm run test:emulator` in this folder. It needs Java and the Firebase command line.
const test = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const { initializeApp } = require('firebase/app')
const { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } = require('firebase/auth')
const fire = require('firebase/firestore')
const { getFunctions, connectFunctionsEmulator, httpsCallable } = require('firebase/functions')
const { game } = require('../sim')

const app = initializeApp({ projectId: 'demo-warbunny', apiKey: 'demo' })
const auth = getAuth(app),
  db = fire.getFirestore(app),
  fn = getFunctions(app, 'us-central1')
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
fire.connectFirestoreEmulator(db, '127.0.0.1', 8080)
connectFunctionsEmulator(fn, '127.0.0.1', 5001)

const tonight = new Date().toISOString().slice(0, 10)
const code = p =>
  p.then(
    () => 'ok',
    e => e.code
  )
const wait = ms => new Promise(r => setTimeout(r, ms))
let uid, run, score

test('an automated player finishes tonight\'s job and its inputs are kept', async () => {
  const { wb, page } = await game()
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, '..', '..', 'tests', 'warbunny-bots.js'), 'utf8'),
    page
  )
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
  assert.strictEqual(
    await code(fire.getDocs(fire.collection(db, 'nights', tonight, 'scores'))),
    'ok'
  )
})

test('the server refuses a run that does not arrive, then writes the score it worked out itself', async () => {
  const send = httpsCallable(fn, 'submitRun')
  const cut = { ...run, n: Math.floor(run.n / 2) }
  assert.strictEqual(await code(send({ run: cut })), 'functions/failed-precondition')
  await wait(3200)
  assert.strictEqual(
    await code(send({ run: { ...run, date: '2020-01-01' } })),
    'functions/failed-precondition'
  )
  await wait(3200)
  const out = await send({ run: { ...run, score: 999999 } })
  assert.strictEqual(out.data.score, score)
  const kept = (await fire.getDoc(fire.doc(db, 'nights', tonight, 'scores', uid))).data()
  assert.strictEqual(kept.score, score)
  assert.strictEqual(kept.name, 'Quiet Heron 42')
  assert.strictEqual(await code(send({ run })), 'functions/resource-exhausted')
})

test('deleting the account removes the name, the score and the sign-in', async () => {
  const out = await httpsCallable(fn, 'deleteAccount')()
  assert.strictEqual(out.data.gone, 1)
  assert.strictEqual(
    (await fire.getDoc(fire.doc(db, 'nights', tonight, 'scores', uid))).exists(),
    false
  )
  await auth.signOut()
  await fire.terminate(db)
})
