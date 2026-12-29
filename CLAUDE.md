# Play Central Games

Static site: plain HTML, no build step, deployed by Vercel from `main`.

- `privacy.html` says what the site keeps about players. Change it in the same pull request as any change to what is kept.
- `index.html` homepage, `game.html` Bunny Warren, `warbunny.html` War Bunny.
- Bunny Warren's code is in two places: inside `index.html` and in `game.html`. A change to its rules or words goes in both. `bunny-warren-fx.js` is loaded by both: it moves the cards and gives Clover, the opponent, her lines. It follows the printed game's rules, so do not change a rule without the owner asking.
- War Bunny code is in `warbunny-game/`, its images in `images/warbunny/`, its design in `docs/warbunny/`.
- Accounts and the board are in `warbunny-game/online.js` and `api/`. Setting `"firebase": null` in `warbunny-game/online-config.json` switches them off. Read `docs/warbunny/ACCOUNTS.md` first.
- Before working on War Bunny, read `docs/warbunny/BRIEF.md`. For story and features, read `docs/warbunny/OUTLINE.md`.
- Work on a branch and open a pull request. Never push to `main`.
- JavaScript style: no semicolons, single quotes, `===`. Run `npx prettier --write` then `npx eslint --fix` on files you change.
- Images: lowercase names, under 500 KB. A new picture in `images/warbunny/` also goes in the `ART` list in `sw.js`.
