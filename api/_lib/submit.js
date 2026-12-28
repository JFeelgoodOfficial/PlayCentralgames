// What the server does with a finished job. It trusts nothing but the inputs:
// it plays them again and writes the score that comes out.
const { replay } = require('./sim')

const fail = (code, message) => Object.assign(new Error(message), { code })
const day = d => d.toISOString().slice(0, 10)
const ALL = 'all'

// db: a Firestore. uid: who is signed in. run: the recorded job. now: a Date. stamp: the time to store
async function submit({ db, uid, run, now, stamp }) {
  if (!uid) throw fail('unauthenticated', 'Sign in first.')
  let size = 0
  try {
    size = JSON.stringify(run).length
  } catch {
    throw fail('invalid-argument', 'That is not a run.')
  }
  if (!run || typeof run !== 'object' || size > 300000)
    throw fail('invalid-argument', 'That is not a run.')
  // tonight's job, or last night's for someone who finished just after midnight
  const ok = [day(now), day(new Date(now - 864e5))]
  if (!ok.includes(run.date)) throw fail('failed-precondition', 'That night is over.')
  const user = await db.doc(`users/${uid}`).get()
  if (!user.exists || !user.data().name) throw fail('failed-precondition', 'No player name yet.')
  // one run every few seconds is plenty
  const limit = db.doc(`limits/${uid}`),
    seen = await limit.get()
  if (seen.exists && now - seen.data().ms < 3000) throw fail('resource-exhausted', 'Too fast.')
  const nights = [...new Set([...((seen.exists && seen.data().nights) || []), run.date])]
  await limit.set({ ms: +now, nights })
  let out
  try {
    out = await replay(run)
  } catch {
    throw fail('invalid-argument', 'That run could not be played again.')
  }
  if (!out.done) throw fail('failed-precondition', 'That run does not reach the wheat.')
  // The all-time board is kept beside the nights, under the name "all":
  // each player's best score of every night, added up
  const ref = db.doc(`nights/${run.date}/scores/${uid}`),
    all = db.doc(`nights/${ALL}/scores/${uid}`)
  const best = await db.runTransaction(async t => {
    const old = await t.get(ref),
      sum = await t.get(all),
      was = old.exists ? old.data().score : -1,
      had = sum.exists ? sum.data() : { score: 0, nights: 0 }
    if (out.score > was) {
      t.set(all, {
        uid,
        name: user.data().name,
        score: had.score + out.score - Math.max(was, 0),
        nights: had.nights + (was < 0 ? 1 : 0),
        at: stamp,
      })
      t.set(ref, {
        uid,
        name: user.data().name,
        score: out.score,
        who: run.who,
        pal: run.pal,
        steps: out.steps,
        at: stamp,
      })
    }
    return Math.max(was, out.score)
  })
  return { score: out.score, best }
}

// Everything kept about one player: the name and every score
async function forget({ db, uid }) {
  if (!uid) throw fail('unauthenticated', 'Sign in first.')
  const limit = await db.doc(`limits/${uid}`).get(),
    nights = (limit.exists && limit.data().nights) || []
  for (const d of [...nights, ALL]) await db.doc(`nights/${d}/scores/${uid}`).delete()
  await db.doc(`users/${uid}`).delete()
  await db.doc(`limits/${uid}`).delete()
  return { gone: nights.length }
}

module.exports = { submit, forget }
