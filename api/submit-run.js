// A finished nightly job arrives here as inputs. The server plays them again and writes the score.
const { call } = require('./_lib/admin')
const { submit } = require('./_lib/submit')

module.exports = call(({ uid, body, db, FieldValue }) =>
  submit({ db, uid, run: body.run, now: new Date(), stamp: FieldValue.serverTimestamp() })
)
