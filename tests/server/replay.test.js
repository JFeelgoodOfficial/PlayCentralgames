const test = require('node:test')
const assert = require('node:assert')
const { replay } = require('../../api/_lib/sim')
const { submit, forget } = require('../../api/_lib/submit')
const run = require('./run.json')

// a Firestore small enough to read: documents in a Map
const fake = (docs = {}) => {
  const m = new Map(Object.entries(docs))
  const doc = p => ({
    path: p,
    get: async () => ({ exists: m.has(p), data: () => m.get(p), ref: doc(p) }),
    set: async v => void m.set(p, v),
    delete: async () => void m.delete(p),
  })
  return {
    m,
    doc,
    runTransaction: f => f({ get: r => r.get(), set: (r, v) => void m.set(r.path, v) }),
  }
}
const now = new Date(run.rec.date + 'T12:00:00Z')
const named = () => fake({ 'users/u1': { name: 'Quiet Heron 42' } })
const code = async p =>
  p.then(
    () => 'ok',
    e => e.code
  )

test('the server plays a recorded run again and gets the score the browser got', async () => {
  const out = await replay(run.rec)
  assert.strictEqual(out.done, true)
  assert.strictEqual(out.score, run.score)
})

test('the score that is written is the one the server worked out', async () => {
  const db = named()
  const out = await submit({ db, uid: 'u1', run: { ...run.rec, score: 999999 }, now, stamp: 1 })
  assert.strictEqual(out.score, run.score)
  const kept = db.m.get(`nights/${run.rec.date}/scores/u1`)
  assert.strictEqual(kept.score, run.score)
  assert.strictEqual(kept.name, 'Quiet Heron 42')
})

test('a run with its inputs cut short does not reach the wheat and is refused', async () => {
  const db = named()
  const cut = { ...run.rec, n: Math.floor(run.rec.n / 2) }
  assert.strictEqual(
    await code(submit({ db, uid: 'u1', run: cut, now, stamp: 1 })),
    'failed-precondition'
  )
  assert.strictEqual(db.m.has(`nights/${run.rec.date}/scores/u1`), false)
})

test('changing the inputs changes what the server sees, never what it is told', async () => {
  // every jump taken out: he is shot or stopped at a fence, and the score is lower or the run fails
  const flat = { ...run.rec, ev: run.rec.ev.filter(e => e[1] !== 'J') }
  const out = await replay(flat)
  assert.ok(!out.done || out.score < run.score)
})

test('nobody signed in, another night, no name, nonsense and haste are all refused', async () => {
  const late = new Date(+now + 3 * 864e5)
  assert.strictEqual(
    await code(submit({ db: named(), uid: '', run: run.rec, now, stamp: 1 })),
    'unauthenticated'
  )
  assert.strictEqual(
    await code(submit({ db: named(), uid: 'u1', run: run.rec, now: late, stamp: 1 })),
    'failed-precondition'
  )
  assert.strictEqual(
    await code(submit({ db: fake(), uid: 'u1', run: run.rec, now, stamp: 1 })),
    'failed-precondition'
  )
  for (const bad of [
    null,
    'x',
    { date: run.rec.date },
    { ...run.rec, ev: 'x' },
    { ...run.rec, ev: [null] },
    { ...run.rec, who: 'constructor' },
    { ...run.rec, n: 1e9 },
  ])
    assert.notStrictEqual(
      await code(submit({ db: named(), uid: 'u1', run: bad, now, stamp: 1 })),
      'ok'
    )
  const db = named()
  await submit({ db, uid: 'u1', run: run.rec, now, stamp: 1 })
  assert.strictEqual(
    await code(submit({ db, uid: 'u1', run: run.rec, now, stamp: 1 })),
    'resource-exhausted'
  )
})

test('a lower score does not replace a higher one', async () => {
  const db = named()
  db.m.set(`nights/${run.rec.date}/scores/u1`, { uid: 'u1', score: 99999 })
  const out = await submit({ db, uid: 'u1', run: run.rec, now, stamp: 1 })
  assert.strictEqual(out.best, 99999)
  assert.strictEqual(db.m.get(`nights/${run.rec.date}/scores/u1`).score, 99999)
})

test('the all-time board adds up one best score per night', async () => {
  const db = named(),
    all = 'nights/all/scores/u1'
  // a first night
  await submit({ db, uid: 'u1', run: run.rec, now, stamp: 1 })
  assert.deepStrictEqual(
    { score: db.m.get(all).score, nights: db.m.get(all).nights, name: db.m.get(all).name },
    { score: run.score, nights: 1, name: 'Quiet Heron 42' }
  )
  // the same run again later that night adds nothing
  db.m.delete('limits/u1')
  await submit({ db, uid: 'u1', run: run.rec, now, stamp: 2 })
  assert.strictEqual(db.m.get(all).score, run.score)
  assert.strictEqual(db.m.get(all).nights, 1)
})

test('a better run on a night that is already counted adds only the difference', async () => {
  const db = named()
  db.m.set(`nights/${run.rec.date}/scores/u1`, { uid: 'u1', score: 1000 })
  db.m.set('nights/all/scores/u1', { uid: 'u1', score: 1500, nights: 2 })
  await submit({ db, uid: 'u1', run: run.rec, now, stamp: 1 })
  assert.strictEqual(db.m.get('nights/all/scores/u1').score, 500 + run.score)
  assert.strictEqual(db.m.get('nights/all/scores/u1').nights, 2)
})

test('a first run on a new night adds to the total from earlier nights', async () => {
  const db = named()
  db.m.set('nights/all/scores/u1', { uid: 'u1', score: 700, nights: 3 })
  await submit({ db, uid: 'u1', run: run.rec, now, stamp: 1 })
  assert.strictEqual(db.m.get('nights/all/scores/u1').score, 700 + run.score)
  assert.strictEqual(db.m.get('nights/all/scores/u1').nights, 4)
})

test('a worse run changes neither board', async () => {
  const db = named()
  db.m.set(`nights/${run.rec.date}/scores/u1`, { uid: 'u1', score: 99999 })
  db.m.set('nights/all/scores/u1', { uid: 'u1', score: 99999, nights: 1 })
  await submit({ db, uid: 'u1', run: run.rec, now, stamp: 1 })
  assert.deepStrictEqual(db.m.get('nights/all/scores/u1'), { uid: 'u1', score: 99999, nights: 1 })
})

test('deleting an account removes the name and every score', async () => {
  const db = named()
  await submit({ db, uid: 'u1', run: run.rec, now, stamp: 1 })
  db.m.set('nights/2027-01-01/scores/u2', { uid: 'u2', score: 5 })
  assert.ok(db.m.has('nights/all/scores/u1'))
  const out = await forget({ db, uid: 'u1' })
  assert.strictEqual(out.gone, 1)
  assert.deepStrictEqual([...db.m.keys()], ['nights/2027-01-01/scores/u2'])
})

test('the server routes load the way Vercel loads them', () => {
  // Vercel's runtime refuses a require() of an ES module. One library inside the Firebase
  // admin kit did that until package.json pinned it, and the routes crashed on every call.
  const { execFileSync } = require('node:child_process')
  for (const f of ['submit-run', 'delete-account'])
    execFileSync(process.execPath, [
      '--no-experimental-require-module',
      '-e',
      `require('./api/${f}')`,
    ])
})
