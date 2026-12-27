// War Bunny's two server calls. Deployed with the Firebase command line, not by Vercel.
const { onCall, HttpsError } = require('firebase-functions/v2/https')
const { initializeApp } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const { getFirestore, FieldValue } = require('firebase-admin/firestore')
const { submit, forget } = require('./submit')

initializeApp()
const opts = { region: 'us-central1', memory: '512MiB', timeoutSeconds: 60, maxInstances: 5 }
const wrap = f => async req => {
  try {
    return await f(req)
  } catch (e) {
    if (typeof e.code !== 'string') console.error(e)
    throw new HttpsError(
      typeof e.code === 'string' ? e.code : 'internal',
      typeof e.code === 'string' ? e.message : 'Something went wrong.'
    )
  }
}

exports.submitRun = onCall(
  opts,
  wrap(req =>
    submit({
      db: getFirestore(),
      uid: req.auth && req.auth.uid,
      run: req.data && req.data.run,
      now: new Date(),
      stamp: FieldValue.serverTimestamp(),
    })
  )
)

exports.deleteAccount = onCall(
  opts,
  wrap(async req => {
    const uid = req.auth && req.auth.uid,
      out = await forget({ db: getFirestore(), uid })
    await getAuth().deleteUser(uid)
    return out
  })
)
