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

1. A lawyer reviews the children's privacy rules and `privacy.html`. This is the brief's condition and it has not happened.
2. `privacy.html` gives Instagram as the only contact. Add an email address the owner is willing to publish.
3. Follow the setup below.

## Setup, step by step

Menu names are Firebase's as of 2026 and may have moved.

### A. Create the project (in a browser, about 15 minutes)

1. Go to console.firebase.google.com and sign in with the Google account that should own the game.
2. Press "Create a project". Name it, for example, `war-bunny`. Turn Google Analytics **off**. The privacy page says War Bunny has no analytics.
3. In the bottom left, press "Upgrade" and choose the Blaze plan. Attach a payment card. Cloud Functions will not deploy without it.
4. When offered, set a budget alert of a few dollars. An alert only sends an email. It does not stop spending.

### B. Turn on sign-in

1. Build, then Authentication, then "Get started".
2. On the "Sign-in method" tab, choose "Email/Password". Turn on the first switch only. Leave "Email link" off. Save.
3. On the "Settings" tab, under "User actions", turn on "Email enumeration protection".
4. On the "Settings" tab, under "Authorized domains", add `playcentralgames.com` and `www.playcentralgames.com`.
5. On the "Templates" tab, read the password reset email. Change the sender name to Play Central Games.

### C. Create the database

1. Build, then Firestore Database, then "Create database".
2. Choose a United States location such as `nam5`. This cannot be changed later. The privacy page says data is held in the United States.
3. Choose "Start in production mode". The repository's own rules replace these on deploy.

### D. Register the website

1. Press the gear, then "Project settings". Under "Your apps", press the web icon `</>`.
2. Give it a nickname, for example `War Bunny web`. Leave "Firebase Hosting" unticked. Register.
3. Copy the `firebaseConfig` block it shows. It has six values: `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`. Keep it for part F.

### E. Deploy the server code (on a computer, about 15 minutes)

1. Install Node.js 22 from nodejs.org.
2. Open a terminal and run `npm install -g firebase-tools`.
3. Get the latest code: `git clone https://github.com/JFeelgoodOfficial/PlayCentralgames.git`, then `cd PlayCentralgames`. If you already have it, run `git pull` on `main`.
4. Run `firebase login` and sign in with the same Google account.
5. Run `firebase use --add`, pick the project, and type `default` as the alias. This writes a small `.firebaserc` file.
6. Run `cd functions`, then `npm install`, then `cd ..`.
7. Run `firebase deploy --only functions,firestore`.
8. The first deploy asks to turn on several Google services. Answer yes. If it asks how long to keep old build images, answer 1 day.
9. It should end with "Deploy complete" and list `submitRun` and `deleteAccount`. If it fails on the first try with a permissions message, wait two minutes and run step 7 again. New projects take a moment to settle.

### F. Switch it on

1. Open `warbunny-game/online-config.json`. Replace `null` with the block from part D, as JSON. Every name needs double quotes:

   ```json
   {
     "firebase": {
       "apiKey": "...",
       "authDomain": "...",
       "projectId": "...",
       "storageBucket": "...",
       "messagingSenderId": "...",
       "appId": "..."
     }
   }
   ```

2. Open a pull request with that change. On its preview, press "Tonight's board" on the first screen, make an account, run tonight's job, and check your score appears.
3. If sign-in on the preview fails with "unauthorized domain", add the preview's address under Authorized domains as in part B.
4. Press "Delete my account" twice and check the score is gone.
5. Merge. To switch it off again, put `null` back.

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
