# DAEDALUS · The Two Falls

Serve the checkout with `python3 -m http.server 3000` and open [the game](http://localhost:3000/).

Use the **Campaign** menu to choose a verified seed from 0 to 1281279. Compare a release with holding the filed settings. Tap the hoppers for wool and flax or slide the gate to change the split. Read the sheds, looms and cisterns as three releases due on successive days. The ledger’s four-day service track assumes you hold after today. Each gauge shows the head available against that town's need. **Sign release** files the order and **Undo** returns to the previous decision. The campaign lives in the tab.

[Title screen](docs/title-screen.jpg) · [Portrait board](docs/portrait-board.png) · [Wide board](docs/wide-board.jpg) · Day one with two wool and one flax

## Rules and checks

[Rules 4](DESIGN.md) · [Provisional balance](BALANCE.md) · [Interface](THEME_AND_UX.md) · [New maps (plan)](docs/MAPS.md)

Use Node.js 20 or newer. Run `npm test` for the rules and fixtures, then `npm run balance` for the three checks. No package installation is needed.

The Git tag `lab-2026-12-17` preserves the pre-cleanup main branch, including the archived studies, tools and route data. Inspect it with `git ls-tree -r --name-only lab-2026-12-17`.

## Board playback

The town schedules and ledger show today at the bottom. When you sign, each day slides down one place. The new forecast date enters at the top, and the two towns move together in the delivery table.

Open the title screen to choose Normal, Half speed or Instant. Tap anywhere during a turn or press Escape to skip. The system’s reduced motion setting takes precedence. The games share the preference on the same origin. Each standalone checkout includes the shared step runner in `steps.mjs` and text-free artwork in `pieces/`.

Run `python tools/check_board.py` with Python Playwright and Chromium installed to check the board at phone and desktop widths, signing, interruptions and reduced motion. The check serves this checkout on a temporary loopback port and uses an isolated browser session.

## Tips and home-screen artwork

Tap the game title to turn tips on or off, or choose **Show every tip again**. Open **Rules · Tips** below the board to reread filed notes. The reading list and setting are saved per game on this device. The ordered conditions live in `hints.mjs`. The shared `tips.mjs` waits for dialogs and animations to finish and limits ordinary notes to one per turn.

The notes read the delivery forecast and the signed service and miss counts. Tank purchases remain available throughout Standard campaigns.

Run `npm run build` for a Pages-ready `dist/` with relative manifest and icon links. The build adds startup links for 20 device profiles in both orientations. To refresh the checked-in artwork from `docs/icon-master.png`, run `node tools/icons.mjs` with ImageMagick’s `convert` installed. Normal builds use the exported PNGs directly.
