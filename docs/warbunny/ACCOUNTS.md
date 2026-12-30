# Accounts and tonight's board

This is switched on: `warbunny-game/online-config.json` holds the settings of the Firebase project `war-bunny-0666`. To switch it off, put `"firebase": null` back.

The game contacts Firebase only when a player opens the board, or when that browser has signed in before. The settings leave out `measurementId` on purpose, so no analytics runs on War Bunny.

## What it does

- Tonight's job is built from the date (`window.nightly` in `levels.js`). Everyone gets the same one. What stands at its one wall depends on the animal the player brings, so the board holds runs made with different animals. A run also names which pieces its night had (`feat`: lamps and the cart, a second wall, a ballroom). The server builds the night from that list, so a copy of the game that has not updated, which names none, is still checked against the night it played. The list is used for the check and not kept. It changes at midnight, Greenwich time.
- While a player runs tonight's job, the game keeps every input and the step it came on.
- A signed-in player's inputs go to this site's own server route, `/api/submit-run`, which Vercel runs. It plays them again with the game's own files and writes the score that comes out. The browser never sends a score.
- The board shows the top 20 for the night. Anyone can read it. Nobody can write to it from a browser.
- Upgrades bought with coins do not count on tonight's job. Everyone runs it with the same kit.

## Where each part runs

- **Firebase, on the free Spark plan:** sign-in (Authentication) and the database (Firestore). No card is needed.
- **Vercel:** the two server routes in `api/`. They deploy with the site on every merge, so the server always has the same rules as the browser.
- Firebase Cloud Functions are not used. They need the paid Blaze plan.

## What is kept about a player

- An email and password, held by Firebase Authentication.
- A made-up name: two words and a number, picked by the game. Players cannot type a name, so a name cannot carry personal details or abuse.
- One best score per night, and a list of the nights the player has a score on, so deleting an account can find them.
- A total for the all-time board: those best scores added up, and how many nights they cover. It is stored beside the nights at `nights/all/scores/{uid}` and only the server writes it, in the same step as the night's score.

No birth date is kept or sent. The age check asks for a month and year, works out the answer in the browser, and keeps only "under 13" in that browser so the question is not asked twice. A player can delete the account, name and every score from the board panel. Deleting also clears the saved game on that device (`warbunny-home`, `warbunny-best`) and reloads, so a new account starts from the beginning. The owner asked for this after a new account kept the old one's upgrades: the saved game lives on the device and was never part of the account. The answer to the age question stays.

## Before turning it on

1. A lawyer reviews the children's privacy rules and `privacy.html`. This is the brief's condition and it has not happened.
2. `privacy.html` gives Instagram as the only contact. Add an email address the owner is willing to publish.
3. Follow the setup below.

## Setup, step by step

Menu names are Firebase's and Vercel's as of 2026 and may have moved. Nothing here needs a terminal or a payment card.

### A. Create the project (about 5 minutes)

1. Go to console.firebase.google.com and sign in with the Google account that should own the game.
2. Press "Create a project". Name it, for example, `war-bunny`. Turn Google Analytics **off**. The privacy page says War Bunny has no analytics.
3. Stay on the free Spark plan. Skip any offer to upgrade.

### B. Turn on sign-in

1. Build, then Authentication, then "Get started".
2. On the "Sign-in method" tab, choose "Email/Password". Turn on the first switch only. Leave "Email link" off. Save.
3. On the "Settings" tab, under "User actions", turn on "Email enumeration protection".
4. On the "Settings" tab, under "Authorized domains", add `playcentralgames.com` and `www.playcentralgames.com`.
5. On the "Templates" tab, read the password reset email. Change the sender name to Play Central Games.

### C. Create the database and paste the rules

1. Build, then Firestore Database, then "Create database".
2. Choose a United States location such as `nam5`. This cannot be changed later. The privacy page says data is held in the United States.
3. Choose "Start in production mode".
4. Open the "Rules" tab. Delete what is there. Paste the whole of `firestore.rules` from the repository. Press "Publish".

### D. Register the website

1. Press the gear, then "Project settings". Under "Your apps", press the web icon `</>`.
2. Give it a nickname, for example `War Bunny web`. Leave "Firebase Hosting" unticked. Register.
3. Copy the `firebaseConfig` block it shows. It has six values. These are public by design. Keep it for part F.

### E. Give the site's server its key

This key is a password. Never put it in the repository, in a chat or in an email.

1. In Firebase, press the gear, "Project settings", then the "Service accounts" tab.
2. Press "Generate new private key". A `.json` file downloads.
3. Go to vercel.com, open the `playcentralgames` project, then Settings, then Environment Variables.
4. Add a variable named `FIREBASE_SERVICE_ACCOUNT`. Open the downloaded file in a text editor, copy everything in it, and paste it as the value. Tick Production and Preview. Mark it Sensitive if offered. Save.
5. Delete the downloaded file.
6. Vercel uses a new variable only on the next deployment. Part F makes one.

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

2. Open a pull request with that change. On its preview, press "Leaderboard" on the first screen, make an account, run tonight's job, and check your score appears.
3. If sign-in on the preview fails with "unauthorized domain", add the preview's address under Authorized domains as in part B.
4. Press "Delete my account" twice and check the score is gone.
5. Merge. To switch it off again, put `null` back.

### Free tier limits

- Firestore on Spark allows about 50,000 reads and 20,000 writes a day. Opening the board costs up to 20 reads. A finished job costs about 4 reads and 2 writes. Past the limit, the board and scores stop until the next day. Nothing is charged.
- Vercel's Hobby plan is for non-commercial use. Once the site takes money, it needs Vercel's Pro plan.
- If the service account key is ever exposed, delete it under Service accounts in the Google Cloud console and make a new one.

## When the game's rules change

Nothing to do. The server routes deploy with the site.

## Tests

- `npm run test:server` runs in CI. It replays a recorded run and checks the refusals.
- `npm run test:emulator` runs the whole path against the Firebase emulators: sign-up, the rules, the server routes and deletion. It needs Java and the Firebase command line, and does not run in CI.
- `tests/warbunny.e2e.ts` covers the age check, sign-up and the board with a stand-in for Firebase.

## Limits

- A player could write a program that plays tonight's job well and sends its inputs. The server cannot tell that from a person. It only proves the run is possible under the rules.
- The age check trusts the answer given.
- One score a night for each account. Nothing stops one person making several accounts.
- Email addresses are not confirmed.
- The server runs on Node. A player on Safari or Firefox runs the same rules on a different engine. If the two ever round a number differently, an honest run is refused. This has not been seen and has not been tested on a real iPhone.
- `tests/server/run.json` is a recorded run. A change to the game's rules will make its test fail. Record a new one then.
