# Bunny Warren: the rules the app plays

`bunnywarren-game/rules.js` is these rules in code. It has no screen, sound or storage in it, so the page, the computer player and the tests all run the same file. `tests/server/bunnywarren.test.js` plays it without a browser.

## The deck

53 cards: 16 bunnies (four each of red, blue, green and orange), 8 carrots, 4 Bunny Bonds, 1 Fox, and 24 farm animals (four each of horse, pig, sheep, alpaca, chicken and cow).

The homepage says "49 cards" and the product listing says "52". The game has always been played online with 53, and the app keeps that.

## A turn

Draw one card.

- **Bunny.** It joins its colour group in front of you. Four of one colour wins at once.
- **Farm animal.** Nothing happens. It is discarded and the turn ends.
- **Carrot.** Steal one whole colour group from the other player, or save it. A bonded group cannot be stolen. If there is nothing to steal, it is saved without asking.
- **Bunny Bond.** Bond one of your groups of two or more, or save it. A bonded group is safe from carrots and the Fox for the rest of the game. A player holds two saved bonds at most; a third is discarded.
- **Fox.** The other player loses every group that is not bonded.

A saved carrot or bond can be played before any later card you draw takes effect, except a farm animal. The game asks each time.

## Rulings

These were decided by the owner or fix a fault in the older online game.

- **No limit on saved carrots.** The owner's ruling, 29 December 2026: "No limit, you can save as many as you want." The older game allowed one, and made a second be played at once.
- **Scattered bunnies come back.** Bunnies the Fox scatters go to the discard pile and return when it is shuffled. The older game removed them for good, so a colour could become impossible to finish.
- **A carrot is discarded once.** The older game discarded a carrot when it was saved and again when it was used, so each shuffle added one.
- **The bond card stays on its group.** It does not go back to the deck.

## Not decided yet

The card game is for 2 to 4 players. The app plays 2. With more, someone has to rule whether the Fox hits every other player or one, and the code is written so that either can be added (`targets` already looks at every other seat).

## What the app keeps

Win count, streak, best streak, the last ten results and the game in progress, in the browser's local storage. Only games against the computer count. Leaving one half played for a new one counts as a loss, and the app says so first. `privacy.html` describes this; change both together.
