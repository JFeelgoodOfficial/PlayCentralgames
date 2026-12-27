# Accounts and tonight's board

This is built and switched off. The live site behaves as before until the owner turns it on.

## What it does

- Tonight's job is built from the date (`window.nightly` in `levels.js`). Everyone gets the same one. It changes at midnight, Greenwich time.
- While a player runs tonight's job, the game keeps every input and the step it came on.
- A signed-in player's inputs go to the server. The server plays them again with the game's own files and writes the score that comes out. The browser never sends a score.
- The board shows the top 20 for the night. Anyone can read it. Nobody can write to it from a browser.
- Upgrades bought with wheat do not count on tonight's job. Everyone runs it with the same kit.

## What is kept about a player

- An email and password, held by Firebase Authentication.
- A made-up name: two words and a number, picked by the game. Players cannot type a name, so a name cannot carry personal details or abuse.
- One best score per night.

No birth date is kept or sent. The age check asks for a month and year, works out the answer in the browser, and keeps only "under 13" in that browser so the question is not asked twice. A player can delete the account, name and every score from the board panel.

## Before turning it on

1. A lawyer reviews the children's privacy rules. This is the brief's condition and it has not happened.
2. The site needs a privacy notice that says what is kept and how to delete it. None is written.
3. Create a Firebase project on the Blaze plan. Turn on Authentication with the email and password method, and create a Firestore database.
4. In Authentication settings, turn on email enumeration protection, and add `playcentralgames.com` to the authorized domains.
5. With the Firebase command line, signed in as the owner, run `firebase deploy --only functions,firestore` from the repository. This copies the game's rules into the server code first.
6. Set a budget alert in Google Cloud billing. The server call is capped at 5 instances.
7. Copy the project's web settings into `warbunny-game/online-config.json` in place of `null`, in a pull request. These settings are public by design. They are not passwords.

To switch it off again, put `null` back.

## When the game's rules change

The server keeps its own copy of `levels.js` and `game.js`. After any merge that changes them, deploy the functions again. Until then the server and the browser can disagree, and honest runs are refused.

## Tests

- `node --test functions/test/replay.test.js` runs in CI. It replays a recorded run and checks the refusals.
- `npm run test:emulator` in `functions/` runs the whole path against the Firebase emulators: sign-up, the rules, the server call and deletion. It needs Java and the Firebase command line, and does not run in CI.
- `tests/warbunny.e2e.ts` covers the age check, sign-up and the board with a stand-in for Firebase.

## Limits

- A player could write a program that plays tonight's job well and sends its inputs. The server cannot tell that from a person. It only proves the run is possible under the rules.
- The age check trusts the answer given.
- One score a night for each account. Nothing stops one person making several accounts.
- Email addresses are not confirmed.
- The server runs on Node. A player on Safari or Firefox runs the same rules on a different engine. If the two ever round a number differently, an honest run is refused. This has not been seen and has not been tested on a real iPhone.
- `functions/test/run.json` is a recorded run. A change to the game's rules will make its test fail. Record a new one then.
