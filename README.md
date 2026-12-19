# DAEDALUS · Three valleys

[Board art, layout and animation spec](docs/BOARD_DESIGN.md)

Serve the checkout with `python3 -m http.server 3000` and open [the game](http://localhost:3000/).

Choose a valley on the title screen. The **Campaign** menu starts a new game with a map, target and verified seed from 0 to 1281279. All three maps are open from the start. A link such as `?map=streams&seed=0&level=standard` starts that deal.

| Map | Decision |
| --- | --- |
| [The Two Falls](http://localhost:3000/?map=falls) | Balance water on each bank against cloth woven from the opposite bank’s bales. |
| [The Confluence](http://localhost:3000/?map=confluence) | Pair bales at a shared dye works and divide water between the hamlet and mill. |
| [The Three Streams](http://localhost:3000/?map=streams) | Route grain clockwise and allow one extra day for the West lock. |

Compare a release with holding the filed settings. The ledger’s four-day service track assumes you hold after today. Each gauge shows the head available against that town's need. Follow the pipes down from the cisterns to the bronze wheel. Tap the wheel or its **Sign release** label to file the order. **Undo** returns to the previous decision. **Hold** restores the filed settings for this turn. The campaign lives in the tab.

[Title screen](docs/title-screen.jpg) · [Portrait board](docs/portrait-board.png) · [Wide board](docs/wide-board.jpg) · Day one with two wool and one flax

## Rules and checks

[Rules 4](DESIGN.md) · [Provisional balance](BALANCE.md) · [Interface](THEME_AND_UX.md) · [Map rules and design](docs/MAPS.md)

Use Node.js 20 or newer. Run `npm test` for the rules and fixtures, then `npm run balance` for the three checks. No package installation is needed.

Run `npm run balance:maps` for a 480-seed sample on each new map. Add `-- --all` to verify a Standard win on every seed. Run `python -B tools/check_maps.py` with Python Playwright and Chromium to sign all 24 orders at normal speed on all three maps and verify the final scores and undo.

The Git tag `lab-2026-12-17` preserves the pre-cleanup main branch, including the archived studies, tools and route data. Inspect it with `git ls-tree -r --name-only lab-2026-12-17`.

## Board playback

Use **Demand** beside the day counter to jump to the town schedules below the board and ledger. **Back to board** returns to the controls. The town schedules and ledger show today at the bottom. When you sign, each day slides down one place. The new forecast date enters at the top, and the towns move together in the delivery table.

Open the title screen to choose Normal, Half speed or Instant. Tap anywhere during a turn or press Escape to skip. The system’s reduced motion setting takes precedence. The games share the preference on the same origin. Each standalone checkout includes the shared step runner in `steps.mjs` and the animated artwork in `pieces/`. Each valley painting includes its pipework and valve housing.

Run `python tools/check_board.py` with Python Playwright and Chromium installed to check the board at phone and desktop widths, signing, interruptions and reduced motion. The check serves this checkout on a temporary loopback port and uses an isolated browser session.

## Tips and home-screen artwork

Tap the game title to turn tips on or off, or choose **Show every tip again**. Open **Rules · Tips** below the board to reread filed notes. The reading list and setting are saved per game on this device. The ordered conditions live in `hints.mjs`. The shared `tips.mjs` waits for dialogs and animations to finish and limits ordinary notes to one per turn.

The notes read the delivery forecast and the signed service and miss counts. Tank purchases remain available throughout Standard campaigns.

Run `npm run build` for a Pages-ready `dist/` with relative manifest and icon links. The build adds startup links for 20 device profiles in both orientations. To refresh the checked-in artwork from `docs/icon-master.png`, run `node tools/icons.mjs` with ImageMagick’s `convert` installed. Normal builds use the exported PNGs directly.
