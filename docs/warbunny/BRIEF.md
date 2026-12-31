# War Bunny: build brief

Chapter 1 is finished and playable. This file explains how it works, which rules must not change, and what to build next. `OUTLINE.md` holds the full design.

## Rules of the game that must hold

1. Black hides, white exposes. Joey is hidden only when he stands still against a black shape that has no fresh paint on it.
2. On a job, the animals are the only color on screen. No red alerts or colored buttons. Paint and the boar button count as the animal's color. The owner allows one more color, red, at home: in the house, the wardrobe, the garage and on the drive. Red never appears in a chapter or on tonight's job, so clothes that are red at home are drawn white there. The owner also allows blue, for water away from the estate: at the dock, on a sail, and on the lake once the estate is behind him. At the boathouse the water is grey and the boat is black and white. In a chase, what Joey wears may also show its red (the owner's later word); the saddle may not.
3. An animal's power always costs cover: it leaves paint that nobody can hide against until it fades.
4. A perfect unseen run and a perfect daring run must tie in every level that has a score.
5. Nothing bought with real money may affect a mission. No energy timers, paid random boxes or player marketplace.
6. Players are 13 and up. No open chat. War Bunny stays on its own page, apart from Bunny Warren.

## How the code works

| File                      | What is in it                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `warbunny.html`           | Page, styles, buttons, cards (start, end of level, shop, conversation, naming the boar)                             |
| `warbunny-game/levels.js` | All levels, the ride, every conversation, and `FLOW`, the order of the chapter. The top comment explains each field |
| `warbunny-game/audio.js`  | Every sound and the music, made in code. `WBAudio.sfx(kind)` plays a sound, `WBAudio.mood(name)` changes the music  |
| `warbunny-game/game.js`   | Everything else, on one canvas, with no libraries                                                                   |
| `tests/warbunny.e2e.ts`   | Runs every step of the chapter, and buys an item                                                                    |

Inside `game.js`:

- `mode` is `start`, `play`, `ride`, `talk`, `home` or `end`. `step(dt)` moves the world, `draw()` paints it.
- `go(i)` runs step `i` of `FLOW`. `job()` starts the replayable level. `goHome()` opens the house.
- Characters are puppets. `AT` lists each image piece and where it sat in the source drawing. `rabbit()`, `guardArt()` and `beast()` join the pieces and move them.
- `PTS` holds every score. 50 points earns 1 coin. The money is called coins on screen; the saved field is still `wheat`, so old saves keep working.
- `SHOP` lists furniture, `ART` draws each piece, `FLOOR` holds floor prices.
- Progress is in `localStorage` under `warbunny-home`: `wheat`, `floors`, `own`, `ch` (step reached), `done`, `boar` (his name). Keep old saves working when you change this.
- Opening `warbunny.html#test` exposes `window.__wb` for the automated tests only.
- The rules advance in fixed 1/60 second steps and use the seeded `rand()`, never `Math.random()`. The same inputs must always give the same run, because the leaderboard will check scores by replaying them. `Math.random()` is allowed only for things that cannot change a result, such as screen shake.
- Effects that add feel without changing rules: `puff()` dust, `freeze` (a short pause on a big hit), `veil()` (the iris at the start of a scene). All are skipped when the player asks for reduced motion. Every jolt goes through `feel(tier)`, from 0 (a shot) to 3 (an explosion), so shake and pause stay in proportion. None of these may call the seeded `rand()`: the server replays a run with reduced motion on, so an effect that used it would give the server a different run from the player's.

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

## What Chapters 4 to 6 added (built)

For whoever builds Chapter 7:

- **Chapters.** 4 The Long Gate (ride `gate`, level `longgate`), 5 The Waterworks (`works`), 6 The Vault (`vault`, then `cellar`). Chapter 6 ends with the scene where Diane says Wrena is a fox.
- **Level fields.** `hoods` (a lit lamp goes dark when he jumps at it from under it), `carts` (`[x, farthest x]`, a black cart he hides in and pushes along), `roofs` (`[from, to, height]`, a building he cannot walk through and can stand on), `vaults` and `heavy` (doors only the octopus or the bear opens), `goal.h` (the goal is on a roof), and goal kinds `pen`, `tank`, `ledger`, `door`.
- **The deer.** `deerCall` and `deerStep`. It carries him over the nearest building edge within reach. Paint falls where it took off, and guards nearby come to look. Guards on the ground cannot see anyone on a roof.
- **The octopus and the bear.** `helpCall` and `helpStep`. The helper walks to the door, leaving paint the whole way, works on it, and the door opens. The noise brings guards. The bear knocks down guards it walks through.
- **Diane.** She joins at the end of Chapter 4 (`home.diane`). From then on the `#pick` card asks who goes. Guards take longer to notice her. Her shots stun a guard for five seconds and do not finish him. Joey is the default.
- **The gate ride.** A ride with `clock` has no pursuers. The gate shuts when the clock runs out, so sprints are needed, and each fence hit costs time.
- **The house.** The deer, the octopus (in a bucket) and the bear appear once freed. The wolf walks back and forth by the door.

## What Chapters 7 to 9 added (built)

Notes on these three chapters:

- **Chapters.** 7 The Masked Ball (`ball`), 8 The Quarry (`quarry`), 9 The Bell Tower (`belfry`). Dot arrives in the first scene of Chapter 7. The falcon is freed at the end of Chapter 9. Its gift is built in Chapter 10.
- **The ballroom.** `hall` draws the room. Zones of kind `guest` are masked guests he hides beside. `foxes` lists the guests who are foxes. Every guest wears long ears, so the figure tells nothing. The shadow on the wall behind tells: a fox throws short ears and a tail. Stopping beside a fox makes her call the guards, and she stops being cover.
- **The ram and the beetle.** They share `helpCall` and `helpStep` with the octopus and the bear. The `HELP` table has one row per animal: the kind of door, speed, working time and the messages. The ram shoves a boulder (`rocks`), which rolls on and flattens guards. The beetle flies to a raised bridge (`chains`) and cuts it down.
- **Dot.** She joins when Chapter 7 starts (`home.dot`) and appears on the `#pick` card. She carries one rocket. It goes off at the first guard, wall or building, or after 640 units. Every guard within 240 goes down, every guard within 1,300 comes to look, and for six seconds nothing within 330 of the blast hides anyone (`glare`).
- **The house.** The falcon sits on the roof and the beetle climbs the wall. With a second floor, the deer and the ram live upstairs.

## What Chapters 10 and 11 added (built)

The story is complete. For whoever builds accounts and the leaderboard:

- **Chapters.** 10 The Convoy (`convoy`), 11 The Gallery (`gallery`). Hob reads the ledger and lets Joey go at the end of Chapter 10. The ledger shows that Hob told the truth: Joey carried the grain to the cellar as a boy, on Wrena's order (see "How they know each other" in `OUTLINE.md`). Chapter 11 ends with the unmasking, then a flow step of kind `choice` shows the `#fate` card. The answer is saved as `home.fox` (`cage` or `home`) and picks the last scene (`endcage` or `endhome`). Replaying Chapter 11 lets the player choose again.
- **Four animals that open nothing.** The falcon, owl, lynx and pangolin share the `AID` table, `aidCall` and `aidStep`. Each helps for a few seconds and each costs cover (rule 3):
  - Falcon: pins every guard beyond the screen to the edge he is past, with the way he faces. It drips paint for 900 units ahead.
  - Owl: shows which way each guard turns next and in how many seconds. It sheds paint where Joey stands.
  - Lynx: jumps go 18% higher and guards do not notice him in the air. It leaves paint where he calls it and at every landing.
  - Pangolin: walks ahead and stops bullets from the front. Nobody hides beside it. It is also in `HELP`: it rolls into a doorway covered by spring guns (`guns`).
- **The owl and the lynx** come by how the player plays, counted in `home.ghosts`, `home.dodges` and `home.stomps`: five unseen finishes for the owl, 25 dodges and 10 stomps for the lynx. The end card shows the count.
- **Tonight's job** offers the boar, crow, falcon, pangolin, owl and lynx. With one of the last four there is no wall. (The deer, octopus, bear, ram and beetle were added later: see "Tonight's job with every animal".)
- **Upgrades** are in the shop (`UP`, saved in `home.up`): quicker animals, paint that fades sooner, a fifth bullet, a quieter shot, a mask that is slower to spot, a mask that shows a guard's aim sooner. They cost coins only. The fifth bullet pays 50 on both routes, so rule 4 still ties.
- **The house** has a fourth floor (the attic). The owl and lynx take the highest room, the pangolin sleeps by the door, and the fox lives there if she was brought home.

## Task 4: accounts, nightly job, leaderboard

- Ask the owner before choosing a paid service. The outline suggests Firebase.
- Every player gets the same nightly level, built from the date.
- Record the player's inputs and replay them on the server to check a score. Never trust a score sent by the browser.
- Age check at signup. The owner needs a lawyer's review of children's privacy rules before this goes live.
- `vercel.json` lets any website embed the pages. Limit that before anyone can sign in.

After that, follow the build order in `OUTLINE.md`.

## What accounts and the board added (built, switched on)

- Read `ACCOUNTS.md` before touching any of it.
- Tonight's job is built from the date. Both automated players finish every night of two years of dates, with the boar and with the crow.
- The game records the inputs of tonight's job and can play them again (`replay` in `game.js`). `api/_lib/sim.js` runs the same files on the server.
- Sign-in, the age check and the board are in `warbunny-game/online.js`. They run only while `online-config.json` holds Firebase settings, and fetch Firebase only when the board is opened.
- The owner switched accounts on before the lawyer's review of children's privacy rules. That review is still owed.
- `game.js` was not split into rules and drawing. The server loads the whole file into a page that draws nothing.

## More of the owner's furniture, and a garden (built)

Seventeen more of the owner's pictures are in the shop: fireplace (Hall); dressing table and towel rail (Washroom); four-poster bed and bedside table (Bedroom; the four-poster is drawn in place of the canopy bed when both are owned); gramophone and folding screen (Attic); pantry and bar stools (Kitchen); sewing machine, hat boxes and rocking horse (Workshop); chandelier (Lounge, hung from the ceiling with `pic()`'s `top`); and a garden bench and fountain on the grass left of the house (`GARDEN`). The fitted kitchen is now two pictures, counter and cupboards, and the marble table has the newer picture with glasses. With a garden piece owned, the view on a narrow screen pans left as Joey nears the left wall.

## First screen (built)

Under the Play button the first screen has Create account, Sign in, Leaderboard, Settings and Install app. Create account and Sign in open the board card on the right form; signed in, they become one My account button. Settings holds music, sound and text size. Install app uses the browser's install prompt where there is one (Chrome, Edge) and otherwise says how to add the game by hand; it is hidden when the game is already running as an app.

## Wardrobe (built)

Nine pieces Joey can wear, in three places: hats, neck and face (`WEAR` in `game.js`). They are bought with coins from the "Wardrobe" button in the house, shown on him in a mirror on the card, and worn in the house, in chapters and on tonight's job. One piece per place. They are saved as `home.wear`: `own`, and `on` by place.

Clothes are drawn only. No rule reads them, so cover, sight, score and the server's replay are the same dressed or not, and a test checks that. The scarf, the bow tie and the cape's lining are red at home and white on a job (`cloth()`), because on a job color belongs to the animals. They cost coins only. Selling them for real money is not built: it needs the owner's choice of a payment service and the lawyer's review first.

## Garage, car and the drive (built)

The shop has a "Garage" shelf (`MOTOR`): the garage for 250 coins, then the car for 400. The garage is built on the right side of the house. On a narrow screen the view follows Joey so it comes into sight when he walks right.

With the car, a "Drive" button appears. The drive is its own mode, `drive`: a road along the hills above the sea at sunset. The car rolls by itself; right goes faster, left slower. There is no score, no coins, no guards and no end. "Drive home" goes back to the house. The evening is drawn in black, white and grey; the car carries its red.

The car, its wheel and eight pieces of furniture are the owner's pictures (`pic()` fetches each the first time it is wanted): pet bed, canopy bed, fitted kitchen, Gatling gun, sofa, armchair, marble table, and the standing lamp. A birdcage picture stands in the Lounge. All other furniture that was drawn in code (rug, bunting, portrait, weathervane, clock, bathtub, bookcase, telescope, coat stand, wash stand, fern, wardrobe, trunk, hammock, mask bench, dress form, wall of masks) is removed at the owner's request until its art arrives. A save that owned one gets its coins back (`GONE` in `game.js`). The Washroom and Attic have nothing to buy yet. The code-drawn straw bed, four-poster, range, kitchen table, hanging pots and lamp are removed at the owner's request; a save that owned one now owns the picture that took its place (pet bed, canopy bed, fitted kitchen).

`docs/warbunny/ART-LIST.md` lists every piece the house can hold, with sizes, for whoever draws them.

## Leaderboard (built)

The board card has two boards. "Tonight" is the nightly job, as before. "All time" is each player's best score from every night, added up, with the number of nights beside it. The server keeps the total when it writes a night's score (`api/_lib/submit.js`), so a browser cannot write it. Playing more nights raises a total; replaying one night only counts its best run.

## Home screen and offline (built)

`manifest.webmanifest` and the icons in `images/warbunny/icon-*.png` let a phone install War Bunny with its own name and icon, full screen. `sw.js` keeps a copy of the page, the game's code, its pictures and the two fonts, so the chapters, the house and the nightly job open with no connection. It handles nothing outside War Bunny: accounts, both boards and the rest of the site always use the network. A run finished offline is not sent later.

When a picture is added to `images/warbunny/`, add its name to `ART` in `sw.js` (a test fails otherwise) and change `CACHE` to a new name when a picture is replaced.

## The film before Chapter 1 (built)

Five pictures, one line each, shown when Chapter 1 starts or is replayed: the two houses, the wheat dying, the war, the lovers at the ball, the lovers slipping away to hire him. It used to have three more (Wrena locking the grain away, Wrena blaming Joey, Joey thrown out). The owner had them cut so the film does not say who took the grain; a test checks that it names neither Wrena nor Joey. The lines are `TALKS.before` in `levels.js` and the pictures are `SCENES` in `game.js`. It uses the conversation box, so the player turns the pages, can go back and can skip. It is not a step in the story list, so old saves keep their place.

## Music (built)

The music is written out as notes in `warbunny-game/audio.js` and played by instruments made in code. There are no sound files, so nothing to license or download. One theme, a waltz in D minor, has seven settings:

| Setting | Where it plays                         | How it sounds                           |
| ------- | -------------------------------------- | --------------------------------------- |
| `theme` | First screen and the film              | Music box over a waltz bass and strings |
| `talk`  | Conversations and the end card         | The theme, slower, over held chords     |
| `sneak` | A mission, unseen                      | Plucked bass with pieces of the theme   |
| `alert` | A mission, once a guard is sure of him | Fast, with drums                        |
| `ball`  | The ballroom levels                    | The theme as a dance                    |
| `ride`  | Riding the boar                        | A gallop, and the theme turned brave    |
| `home`  | The house                              | The theme in a major key                |

`tune()` in `game.js` picks the setting. The Music button switches it off without touching the other sounds, and the choice is kept in the save as `quiet`. Nobody has listened to it yet: the tests only show that notes play and the settings change.

## Upgrades (built)

Nine, three to a shelf, bought with coins in the house. They change chapters only. Tonight's job ignores them.

- **Animals:** quick whistle, thin paint, long stay (falcon, owl, lynx and pangolin help 30% longer; locked until one has moved in).
- **Weapons:** fifth bullet, wrapped barrel, small flash (a shot lights him for 0.7 s, not 1.4).
- **Masks:** matte mask, lens mask, soft-step mask (walking inside cover, a guard must be within 40 to notice, not 100).

The outline's "hide while walking slowly" became the soft-step mask, because the game has no slow walk.

## The house (built)

Seven rooms, stacked: Hall, Washroom, Bedroom, Attic, Kitchen, Workshop, Lounge. Building one costs 45 coins, whichever room it is (the owner's price; they used to cost 40, 90, 150, 220, 300, then 400). Each room has its own furniture in the shop, 9 pieces in all, every one the owner's picture, and a piece stays locked until its room is built. Three decor items (striped wallpaper, checkered floors, curtains) cover every room at once. All of it is black, white and grey, and none of it changes a mission. Saves made with four floors load as they were.

## Polish, saddles and the boat (built)

- **Reading the screen.** Tips and score pops sit on a white plate with a black edge (`plate()`, and `#tip` in the page), so they read over black shapes. Health and score have plates too. Music and sound are round icon buttons; their words are kept for screen readers and the tests.
- **Guards.** `uniform()` paints a white cross-belt and waist belt on the guard's coat when the pictures load, so a guard and Joey are never the same figure.
- **Fences.** They were not being drawn: the wardrobe's list was also called `rail` and replaced the fence drawing. The wardrobe's is now `rack`. A test counts the rails.
- **Paint.** `paint()` draws a ragged blot, thrown spatters on thin necks and three runs that creep down. Its shape comes from `rnd()` of where it landed. `splat()` still makes the same calls to `rand()`, so no run changes.
- **Sky.** `far()` has a third, farthest line of hills, a ring round the moon and long clouds that drift. Nothing black was added above the ground, because black means cover.
- **Saddles.** That work drew a saddle in code. It was removed when the two lines of work were joined: the owner's saddle pictures are used (see "The owner's ball guests and saddles"). A rider's near leg still hangs down to a stirrup.
- **Phone.** In the house on a narrow screen the buttons sit in one sliding row on the ground under the house, so they no longer cover the top floors. The Done button of the shop and wardrobe no longer shows rows round it.
- **Chapter 12, The Boathouse.** After the story. Level `boathouse` (goal kind `boat`), then ride `lake`, then the step with `boat: true` sets `home.boat`. A save that had finished the story is offered the chapter.
- **A ride by water.** A ride with `water: true` has no pursuers and leaves no paint. A `rail` is drawn as a buoy and a guard stands in a punt; the rules for both are the ride's own. `lake()` gives how blue the water is: grey until 1,700 units out, blue by 4,700. The boat fades from a black and white copy to its own red at the same rate.
- **Water.** `water()` draws four bands of scalloped waves with white crests. Its sixth value is 0 for grey and 1 for blue. It is used for the lake, the boathouse, the dock and the sail.
- **The boat.** `images/warbunny/boat.png` is the owner's picture, cut from its background and turned nose to the right. `boatArt()` draws it, a pennant drawn in code, and Joey behind the side of the boat.
- **The dock.** With `home.boat`, a jetty, blue water and the moored boat are drawn at the left of the grounds, past the garden (`dockDraw`). Near the left wall the view runs ahead to bring it in. A "Sail" button opens the drive scene with `DR.sea`: no road, blue waves, the boat and its wake. Nothing is won or lost.
- **To look at every screen.** `node scripts/warbunny-shots.js` saves two sheets of screenshots, desktop and phone, to `test-results/`. Run `npx serve . -l 3000` first.

## Known weak spots

- Firefox and Safari were not run on the polish and boat changes, only Chrome at desktop and phone sizes. The black and white copy of the boat is made with `getImageData`; if a browser refuses, the boat is not drawn at the boathouse.
- The boathouse level uses the walls and guards of earlier levels. It has no puzzle of its own.
- The boat hops buoys the way the wolf jumps fences. It reads as a game rule more than as a boat.
- The pennant on the boat is drawn in code. The flag in the owner's picture was too thin to cut out cleanly.
- On a phone the boat at the dock is seen only when Joey stands at the left wall of the Hall.

- Nobody has tested it on a real phone yet. Check frame rate, button size and sound on an iPhone and an Android phone.
- An automated player finished both break-in levels in under two minutes each. Guards may need to be harder.
- The wolf, deer and lynx drawings have weak eyes, because the source images were small.
- The boar, crow, wolf, deer, bear and ram are cut into moving parts. The octopus, beetle and falcon are one image each. The pangolin, owl, lynx and fox are one image each too.
- Rule 4 holds on paper and is not proven by play. Each guard is worth 350 either way: slip past (200) or dodge two bullets (2 x 100), plus landing on him (150). The automated players do not play perfectly, so their totals differ by up to 600 a level. A daring player who shoots a guard gets 50 where landing on him gets 150, and loses the 50 for the unused bullet.
- Diane and Dot are only drawn in missions and in the house. Diane has no aiming pose. Neither appears in rides.
- Dot's rocket is not part of the rule 4 sums. A rocket that takes two guards scores 100, where the unseen and daring routes score 350 a guard.
- The ballroom has no score for sorting guests. Foxes are only a hazard.
- The daring automated player used to turn Joey to face a guard by writing to the game, which no key press records, so some of its runs scored differently when played again (2,100 live, 1,050 replayed on 2027-01-11 with the boar). It now turns with one step of a key. The game was never at fault: a person cannot turn without a key.
- Upgrades do not count on tonight's job. The owner has not confirmed this choice.
- Of the outline's habits, only three are built: the boar naps in his bed, the crow shoves furniture, and the octopus goes back to its bucket.
- The outline's daily gifts from animals are not built.
- The wagon in Chapter 10 is scenery: it rolls ahead of him and stops at the goal. It changes no rule.
- Hob's rifle does not move when he lowers it. He is one image. That job is still boar or crow.
- On a phone the conversation panel covers the floor of the house during house scenes.

## Every animal wanders and can be petted (built)

Asked for by the owner. `MATE` in `game.js` has one row per animal. `flock()` builds two lists when the house opens: `herd` (wolf, bear, deer, octopus, ram, pangolin, lynx, and the fox if she was brought home) and `wings` (beetle, falcon, owl). The boar is still `pet` and the crow is still `bird`.

- **Walking.** `roam()` is the boar's old code, used for every animal in `herd`: cross the room, take the stairs up or down, stop a while. In a middle room, up or down is a coin toss. Each starts where the house used to draw it standing.
- **Flying.** `flit()` sends the falcon and the owl to the floor of any room or back to the roof and the bar. The beetle walks up and down a wall the full height of the house and sometimes flies to the other wall. The crow's beam and floor perches are now in every room.
- **Petting.** `petAt(x, y)` finds the animal under a tap, nearest to the eye first. It hops and three hearts rise, as the boar's did. A napping boar or octopus wakes.
- A test runs twelve minutes of the house and checks that all thirteen reach every floor and that each can be petted.

The owner then asked for a wider house. A room is 520 units wide, where it was 440 (`ROOM`). The stairs moved right by the same 80 (`S0`, `S1`), so the new floor is open ground between the furniture and the stairs. Furniture keeps its place, measured from the left wall. On a narrow screen the house is drawn a little smaller so it still fits from wall to wall.

Not done: the pangolin, lynx, fox, owl and octopus are one picture each, so they slide and bob where the others move their legs. Diane and Dot still stand in the Hall.

## Tonight's job with every animal (built)

Tonight's job was already built from the date (`window.nightly` in `levels.js`): the hiding places, guards, fences, rooms and the place of the one wall all come from it. What stands at the wall now depends on the animal he brings. `reset()` in `game.js` decides it, so the night's layout and the server's replay need no new data:

| Animal                      | What stands at the wall                           |
| --------------------------- | ------------------------------------------------- |
| Boar                        | A brick wall                                      |
| Crow                        | A locked gate, and a key out of reach             |
| Deer                        | A building, from 80 before the wall to 90 past it |
| Octopus                     | A vault door                                      |
| Bear                        | A heavy gate                                      |
| Ram                         | A boulder                                         |
| Beetle                      | A chained bridge                                  |
| Falcon, pangolin, owl, lynx | Nothing                                           |

`NIGHT` lists the eleven animals the card can offer and the replay accepts. The wolf is still for chases only. The building starts 80 before the wall so the deer can be called from the last hiding place; any farther and it is out of the deer's reach.

Both automated players were run on 365 nights of 2027 with each of the five new animals: the unseen one was never seen, the daring one was never hit. A test repeats this for twelve nights on every push.

## Lamps, a cart road and spring guns on tonight's job (built)

Asked for by the owner. All three come from the date, in `window.nightly`, and use the rules the chapters already had.

- **Lamps.** Up to two doorways are lit and hide nobody until the lamp is shot out or its hood is knocked down by jumping at it. A lamp is never in the cover at either end of a guard's road, nor either side of the wall or the cart's road. About four nights in ten have one.
- **Cart road.** On six nights in ten, one guarded stretch is 700 wide where the others are 250 to 280, with a covered cart on it as the only cover. He walks inside it and it rolls with him.
- **Spring guns.** They stop everyone but the pangolin, so they are the pangolin's wall: bring it on a newer night and guns stand where the brick wall would. Before, the pangolin found no wall there.

These once started on a fixed date (`NIGHT2`), which had to be moved by hand if the change shipped late. That is gone: see "Which pieces a night has".

Why lamps are kept off a guard's road: with a lamp there, both automated players failed on a handful of nights in a year. The unseen one was spotted, and the daring one ran out of bullets and stood facing a guard for good. With the rule, both players finish all 365 nights from 2027-01-08 with each of the eleven animals. A test repeats ten of those nights on every push.

## Which pieces a night has (built)

A night is built from the date and a short list of pieces, one letter each: `n` (lamps, cart road, spring guns), `w` (a second wall), `b` (a ballroom). `window.nightly(date, feat)` takes the list. With none it builds the night as it was first made.

- The player's game works the list out (`pieces()` in `game.js`): `n` always, `w` once the chapter with the East Tower is finished, `b` once the Masked Ball chapter is finished. The owner asked for the ballroom and the second wall to appear only after the player has met them.
- A recorded run carries its list (`feat`). The server builds the night from the run's own list, so a phone still on old code, which names no pieces, is checked against the old night and is not refused. No date has to be set when shipping.
- So two players can have different roads on the same night. The points to be had are kept the same: every version has the same guards, and walls and foxes score nothing. Over 365 nights the unseen automated player averaged 2,275 with `n` and 2,269 with all three, with the boar.
- A changed copy of the game could claim any list. Each list is a fair night, so this gains nothing.

**A second wall.** It stands where a stretch can be spared: two covers or more from the first wall, with no guard's road beside it. One night in five has such a stretch. On the others it stands at the end of the road behind one more cover, with the wheat behind it. Every wall of a night is the kind the chosen animal gets him past (two vaults for the octopus, two buildings for the deer, two keys for the crow). The falcon, owl and lynx still find none.

**A ballroom.** About half of all nights. Four covers in a row become masked rabbits, so every cover the road had is still one. A guest stands in each of the three gaps: two are foxes, one is a rabbit. The room is kept clear of walls, the cart's road and lamps, and has no fences.

Both automated players finish all 365 nights of 2027 with all three pieces and each of the eleven animals: the unseen one never seen, the daring one never hit, every run replaying to the same score.

The unseen automated player was changed for this. It used to walk to the edge of the countess's light and stand there in the open without asking whether a guard would come round while it waited. On two nights in the year one did. It now allows for the wait. A person can already do this by waiting in cover.

Not done: more than two walls, and a ballroom with guards of its own beyond those the road already had.

## Main menu from the house (built)

Asked for by the owner. The house's button bar has a "Menu" button that goes back to the first screen: chapters, settings, the leaderboard, install. Nothing is lost by going there; "Your house" on that screen comes back. There is no way to the menu from inside a job or a chase; those end at a card with "Your house".

## Start a new game (built)

Asked for by the owner, who deleted an account, made a new one and still saw "Replay Chapter 1" to 6. Settings has "Start a new game", pressed twice. It erases the saved game on the device (`warbunny-home`, `warbunny-best`) and reloads. It does not need an account or a connection, so it works whatever version the account was deleted on. It is hidden until there is something to erase. The age answer and the account are left alone.

## Maren (built)

Maren Venholm is a fox. The script plants it three times (her shadow on the hill in `hired`, the other pairs of ears in `ears`, her question to Diane in `last`) and she takes her own ears off in `unmask`. From the moment the lovers step forward there, a fox's shadow is drawn beside them. The two endings now differ: see "Chapters and the rescue chain" in `OUTLINE.md`. The lovers are one picture, so Maren is never drawn without her long ears.

## The owner's drawn clothes (built)

Nine of the wardrobe's clothes are now the owner's pictures, saved as `images/warbunny/wear-*.png`: the
top hat, flat cap, crown, scarf (`wear-knot` on the neck, `wear-tails` behind), lace ruff, opera cape
(`wear-collar` on the neck, `wear-cape` behind), monocle and butterfly mask. The red bow tie is still
drawn in code, because no picture of it has been given.

The pictures have red in them. At home, in the wardrobe, in the garage and on the drive they are shown
as drawn. On a job `wimg()` in `game.js` makes a copy with every red pixel turned white or grey and
draws that, so rule 2 holds. A test counts the red pixels in both places.

The cape and the scarf tails hang down when Joey stands and swing level behind him when he runs.

## The owner's ball guests and saddles (built)

The guests at the masked ball are the owner's pictures, `images/warbunny/guest-*.png`. Each picture
holds a guest and her shadow together. Four are rabbits (`plain`, `fan`, `stick`, `glass`) and take
turns down the room. `guest-fox` is used for every fox: her figure looks like the plain rabbit and
only her shadow, with short ears and a tail, tells. The shapes drawn in code are still there and are
used until a picture has loaded.

Each animal Joey rides wears a saddle: `wear-saddle-boar`, `wear-saddle-wolf` and `wear-saddle-deer`.
They are drawn between the animal and Joey. Like the clothes, their red is turned white on a job.
The places are in the `SADDLE` table in `game.js`.

## The countess watches, and rooms behind doors (built)

Both were asked for by the owner. Both keep rule 4: neither adds or removes points.

**The countess.** Where a level has `lady`, Wrena stands in her lamplight and looks down the road for 2.2 seconds, then turns to her shadow for 3. Her light runs from 130 before her wall's mark to 140 past it. Joey inside it for a quarter of a second while she watches is seen: the unseen bonus is lost and guards within 900 come looking. She never shoots and cannot be shot. Hiding does not help in her light. The eye above her fills during the last 0.9 seconds before she turns back. Her timing comes from the level clock, so it is the same in the browser and in the server's replay of tonight's job. Her light must stop short of any wall Joey has to wait at; in tonight's job it ends 90 before the wall.

**Rooms.** A level's `rooms` says which unlit doorways (`arch` zones) can be entered and what is inside: `none`, `guest`, `purse` or `guard`. Standing still in one and pressing up goes in; walking out the left side leaves. Nothing outside moves meanwhile, so a room cannot be entered while a guard is alert. A purse pays coins at the end of the level and no points. A sleeping guard opens his eye for 1.2 seconds in every 3.4; walking then wakes him, which counts as being seen and locks the room. A door that has been robbed or woken is shut for the rest of the level. Rooms are in nine chapters and in tonight's job. In the job, every doorway has a room and what is inside comes from the date, drawn after the road is laid out so the road itself did not change. Steps inside a room are recorded with the rest of the run, and the server walks the room again when it checks a score.

## Joey riding, from the owner's pictures (built)

- In a chase the wolf or boar, its saddle and Joey are one picture from the owner, a strip of
  frames in `images/warbunny/run-wolf.png` and `run-boar.png`. The deer's leap uses `run-deer.png`.
  The table `RUN` in `game.js` holds each strip's frame count and size; a test checks it against
  the files.
- By the owner's word, what Joey wears keeps its red in a chase (`redOk()` in `game.js`). In a level
  and on tonight's job it is still white. A test checks all three.
- The red blanket is white in these files. The owner's word covered the clothes, not the saddle.
- Until a strip has loaded, the jointed animal, the saddle picture and the puppet are drawn as before.
- Clothes from the wardrobe are drawn over the picture. `RUN` holds where Joey's eye is in every
  frame, and the hat, face and neck pieces hang from it. The cape lies over his back, not behind it.
- Before and after a chase the wolf stands, from `ride-wolf.png`. The boar holds its first frame,
  because the owner's standing boar is a different drawing from the running one.
