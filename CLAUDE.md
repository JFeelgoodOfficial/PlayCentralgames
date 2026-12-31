# Play Central Games

Static site: plain HTML, no build step, deployed by Vercel from `main`.

- `privacy.html` says what the site keeps about players. Change it in the same pull request as any change to what is kept.
- `index.html` homepage, `game.html` Bunny Warren, `warbunny.html` War Bunny.
- Bunny Warren's app is `game.html`. Its code is in `bunnywarren-game/` (`rules.js` is the rules and nothing else, `app.js` is the screen), its images in `images/bunnywarren/`. Read `docs/bunnywarren/RULES.md` before changing a rule. The homepage has a button to it and no game of its own.
- Grocery Run is not in this repository. `vercel.json` passes `/groceryrun/` through to the `nextmove` project, and `/__/auth/` to that game's Firebase project for its sign-in. War Bunny does not use `/__/auth/`.
- War Bunny code is in `warbunny-game/`, its images in `images/warbunny/`, its design in `docs/warbunny/`.
- Accounts and the board are in `warbunny-game/online.js` and `api/`. Setting `"firebase": null` in `warbunny-game/online-config.json` switches them off. Read `docs/warbunny/ACCOUNTS.md` first.
- Before working on War Bunny, read `docs/warbunny/BRIEF.md`. For story and features, read `docs/warbunny/OUTLINE.md`.
- Work on a branch and open a pull request. Never push to `main`.
- JavaScript style: no semicolons, single quotes, `===`. Run `npx prettier --write` then `npx eslint --fix` on files you change.
- Images: lowercase names, under 500 KB. A new picture in `images/warbunny/` also goes in the `ART` list in `sw.js`. A new picture in `images/bunnywarren/` goes in `BW_ART` there.
