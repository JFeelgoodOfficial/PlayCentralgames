// Removes a player's name, every score and the sign-in itself.
const { call } = require('./_lib/admin')
const { forget } = require('./_lib/submit')

module.exports = call(async ({ uid, db, auth }) => {
  const out = await forget({ db, uid })
  await auth.deleteUser(uid)
  return out
})
