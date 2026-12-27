# War Bunny: build brief

Chapter 1 is finished and playable. This file explains how it works, which rules must not change, and what to build next. `OUTLINE.md` holds the full design.

## Rules of the game that must hold

1. Black hides, white exposes. Joey is hidden only when he stands still against a black shape that has no fresh paint on it.
2. The animals are the only color on screen. No red alerts, colored buttons or colored furniture. Paint and the boar button count as the animal's color.
3. An animal's power always costs cover: it leaves paint that nobody can hide against until it fades.
4. A perfect unseen run and a perfect daring run must tie in every level that has a score.
5. Nothing bought with real money may affect a mission. No energy timers, paid random boxes or player marketplace.
6. Players are 13 and up. No open chat. War Bunny stays on its own page, apart from Bunny Warren.

## How the code works

| File | What is in it |
| --- | --- |
| `warbunny.html` | Page, styles, buttons, cards (start, end of level, shop, conversation, naming the boar) |
| `warbunny-game/levels.js` | All levels, the ride, every conversation, and `FLOW`, the order of the chapter. The top comment explains each field |
| `warbunny-game/audio.js` | Every sound and the music, made in code. `WBAudio.sfx(kind)` plays a sound, `WBAudio.mood(name)` changes the music |
| `warbunny-game/game.js` | Everything else, on one canvas, with no libraries |
| `tests/warbunny.e2e.ts` | Runs every step of the chapter, and buys an item |

Inside `game.js`:

- `mode` is `start`, `play`, `ride`, `talk`, `home` or `end`. `step(dt)` moves the world, `draw()` paints it.
- `go(i)` runs step `i` of `FLOW`. `job()` starts the replayable level. `goHome()` opens the house.
- Characters are puppets. `AT` lists each image piece and where it sat in the source drawing. `rabbit()`, `guardArt()` and `beast()` join the pieces and move them.
- `PTS` holds every score. 50 points buys 1 wheat.
- `SHOP` lists furniture, `ART` draws each piece, `FLOOR` holds floor prices.
- Progress is in `localStorage` under `warbunny-home`: `wheat`, `floors`, `own`, `ch` (step reached), `done`, `boar` (his name). Keep old saves working when you change this.
- Opening `warbunny.html#test` exposes `window.__wb` for the automated tests only.
- The rules advance in fixed 1/60 second steps and use the seeded `rand()`, never `Math.random()`. The same inputs must always give the same run, because the leaderboard will check scores by replaying them. `Math.random()` is allowed only for things that cannot change a result, such as screen shake.
- Effects that add feel without changing rules: `puff()` dust, `freeze` (a short pause on a big hit), `veil()` (the iris at the start of a scene). All are skipped when the player asks for reduced motion.

## How conversations are written

Each line in `TALKS` is `[speaker, text]`. The game shows one line at a time with the speaker's name and portrait, a Back button and a text size button.

- An empty speaker is the story describing what happens.
- The speaker `'>'` is the player's next goal. Put it last.
- Keep every line under 80 characters and at most two sentences. Use plain words. One idea per line.
- A new speaker needs a portrait: add a crop to `FACE` in `game.js`.
- `tests/warbunny.e2e.ts` fails if a line is too long.

To add a level: copy a block in `levels.js`, change the numbers, add its id to `FLOW`. No code change is needed unless the level has a new kind of object.

Joey walks 185 units a second and a jump peaks at 152 units. A guard sees 350 units ahead, and a bullet can be jumped when Joey is more than 92 units up. Leave no more than about 330 units between hiding places, and never put a guard where he can't be passed unseen.

## Task 1: put Chapter 1 on the site

1. Create a branch. Copy in the supplied files.
2. In `vercel.json` add `"cleanUrls": true`. The sitemap lists `/game` without `.html`, and addresses like that don't open today.
3. Slingshot Carnival is retired. Remove `slingshot-carnival.html` if it is still there, and its entries in `sitemap.xml` and `llms.txt`.
4. Add `https://playcentralgames.com/warbunny` to `sitemap.xml` and a short entry to `llms.txt`.
5. In `index.html`, replace the "Mystery Game #2" card with War Bunny: a "13+" label, one line of description and a link to `/warbunny`. Keep the page's own style.
6. Repair the automatic checks. As of December 27, 2026 they fail on `main` before any of this is added:
   - `.htmlvalidate.json` uses two rules that don't exist (`alt-text`, `empty-alt-text`), and `index.html` and `game.html` have 12 errors besides those.
   - ESLint reports 8 errors in the existing scripts, mostly because it isn't told they run in Node.
   - Stylelint stops because the repository has no `.css` files.
   - `npm audit` reports high-severity problems in the test tools.
   - `playwright.config.ts` needs `testMatch: '**/*.e2e.ts'`. Without it, no test is found at all.
   - `ci.yml` points the browser tests at the live site. Test the branch's own files instead.
7. Open a pull request and stop. The owner plays the preview on a phone before anything is merged.

Done when: `/warbunny`, `/game` and the homepage all open on the preview, and every check passes.

## Task 2: Chapter 2, The Tower

- One new level with walls only the boar can break, ending at a bricked-up tower.
- Rescue: the crow. Cut `docs/warbunny/art/crow.svg` into body, wing and head, and animate it as the boar is animated.
- Gift: the crow flies to a small object out of reach and brings it back. Its paint falls where it flies.
- The player picks one animal before each mission. The crow then lives in the house and moves furniture around.
- Diane's lamp appears in the window again.

Done when: the chapter can be finished unseen, and can be finished without being hit.

## Task 3: Chapter 3, The Kennels

- The crow takes a key from a guard's belt.
- Rescue: the wolf. Riding him uses the ride code in `rideStep`.
- New: the sunrise chase. White spreads from the left and removes every hiding place behind the player.

## What Chapters 2 and 3 added (built)

Tasks 2 and 3 above are done. For whoever builds Chapter 4:

- **Chapters.** `levels.js` holds `CHAPTER_LIST`. It builds `FLOW` (every step in order) and `CHAPTERS` (name and first step of each chapter). A step with `done` ends a chapter and can bring an animal home with `pal`. Add a chapter by adding one entry to the list.
- **Level fields.** `walls` (brick, only the boar breaks them), `bars` (locked gates, opened with a key), `keys` (keys on high hooks, as `[x, height]`), `keyGuard` (which guard carries a key on his belt), `need` (the animal the level is played with), `goal.kind` of `tower` or `kennel`, and `crow` (changes made to a level when the crow is brought instead of the boar).
- **The crow.** `crowCall` and `crowStep` in `game.js`. It flies to the nearest key in reach and back. Paint falls along its path and spoils hiding places for 8 seconds. It takes a belt key only when the guard faces away from where it comes from. If he faces it, he feels it and goes to look.
- **Animal puppets.** The `BEAST` table describes a four-legged animal (body image, four leg images, joints, seat height). `beast(kind, ...)` draws any of them. The crow has its own `crowArt`. Add the next animal by cutting its drawing into parts and adding a row.
- **Rides.** `RIDES` holds every ride. A ride with `sun` has a white front that moves from the left. Behind it nothing hides the rider, and being caught by it counts as a fall. Hitting a fence slows the wolf, so fences must be jumped.
- **Animal choice.** Chapter levels set their own animal with `need`. For Tonight's job the player chooses on the `#pick` card. Only the boar and the crow can be chosen. The wolf is for the chase only.
- **Automated players.** `tests/warbunny-bots.js` has three: one never seen, one seen but never hit, one for rides. The tests run them on every level. A new level must pass the first two before it ships.

## Task 4: accounts, nightly job, leaderboard

- Ask the owner before choosing a paid service. The outline suggests Firebase.
- Every player gets the same nightly level, built from the date.
- Record the player's inputs and replay them on the server to check a score. Never trust a score sent by the browser.
- Age check at signup. The owner needs a lawyer's review of children's privacy rules before this goes live.
- `vercel.json` lets any website embed the pages. Limit that before anyone can sign in.

After that, follow the build order in `OUTLINE.md`.

## Known weak spots

- Nobody has tested it on a real phone yet. Check frame rate, button size and sound on an iPhone and an Android phone.
- An automated player finished both break-in levels in under two minutes each. Guards may need to be harder.
- The wolf, deer and lynx drawings have weak eyes, because the source images were small.
- Only the boar, the crow, the wolf and the rabbits are cut into moving parts.
- The two perfect runs do not tie exactly in the tower and the kennels. The automated players scored 2,350 unseen against 2,500 daring in the tower, and 2,550 against 2,500 in the kennels. The gap comes from optional points (landing on guards, slipping past them). Rule 4 needs these evened out.
- The wolf in the house stands still. It does not yet walk the rooms.
- On a phone the conversation panel covers the floor of the house during house scenes.
