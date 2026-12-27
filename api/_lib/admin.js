// The server's own sign-in to Firebase. The key lives in Vercel's settings as
// FIREBASE_SERVICE_ACCOUNT and never in the repository. Without it every call answers "off".
const { initializeApp, getApps, cert } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const { getFirestore, FieldValue } = require('firebase-admin/firestore')

const { ready } = require('./sim')

const STATUS = {
  unauthenticated: 401,
  'invalid-argument': 400,
  'failed-precondition': 409,
  'resource-exhausted': 429,
  unavailable: 503,
}

function start() {
  if (getApps().length) return true
  // the emulators need no key
  if (process.env.FIRESTORE_EMULATOR_HOST) return !!initializeApp({ projectId: 'demo-warbunny' })
  let key = null
  try {
    key = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || 'null')
  } catch {
    key = null
  }
  if (!key) return false
  initializeApp({ credential: cert(key) })
  return true
}

// Wraps one call: only POST, only from our own pages, only for someone signed in
const call = work => async (req, res) => {
  const say = (code, message) => res.status(STATUS[code] || 500).json({ error: code, message })
  res.setHeader('Cache-Control', 'no-store')
  // a plain visit says whether the game's rules were shipped with this route, and nothing else
  if (req.method !== 'POST') return res.status(405).json({ error: 'method', rules: ready })
  if (!start()) return say('unavailable', 'Accounts are switched off.')
  try {
    const token = /^Bearer (.+)$/.exec(req.headers.authorization || '')
    if (!token) return say('unauthenticated', 'Sign in first.')
    let uid
    try {
      uid = (await getAuth().verifyIdToken(token[1])).uid
    } catch {
      return say('unauthenticated', 'Sign in again.')
    }
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
    res.status(200).json(await work({ uid, body, db: getFirestore(), auth: getAuth(), FieldValue }))
  } catch (e) {
    if (typeof e.code === 'string' && STATUS[e.code]) return say(e.code, e.message)
    console.error(e)
    res.status(500).json({ error: 'internal', message: 'Something went wrong.' })
  }
}

module.exports = { call }
