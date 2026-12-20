# DAEDALUS · Three valleys

[Board art, layout and animation spec](docs/BOARD_DESIGN.md)

Serve the checkout with `python3 -m http.server 3000` and open [the game](http://localhost:3000/).

Choose a valley on the title screen. The **Campaign** menu starts a new game with a map, target and verified seed from 0 to 1281279. All three maps are open from the start. A link such as `?map=streams&seed=0&level=standard` starts that deal.

| Map | Decision |
| --- | --- |
| [The Two Falls](http://localhost:3000/?map=falls) | Balance water on each bank against cloth woven from the opposite bank’s bales. |
| [The Confluence](http://localhost:3000/?map=confluence) | Pair bales at a shared dye works, keep the mill race above its mark and divide water between the Hamlet and the Market. |
| [The Three Streams](http://localhost:3000/?map=streams) | Set the gate for three releases and decide when to reverse the grain routes. |

Read each bank from top to bottom. The droplet shows incoming water. Subtract the red cost centered on the lower glass rim to see how much continues downstream. Look in the adjacent dry shed for the item icon and quantity. At the towns, red ticks on each cistern mark water demand.

Compare your order with holding the filed settings. The delivery ledger assumes you hold after today. Tap the red handwheel or **Sign release** to file the order. **Undo** returns to the previous decision. **Hold** restores the filed settings for this turn. The campaign lives in the tab.

On The Three Streams, the arrows around the lock show which way grain travels. Tap the lock to preview a reversal. You can choose a gate before or after reversing and sign both together. The arrows disappear until you sign or use **Undo** to cancel. After signing, **Undo** reopens the preview and a second **Undo** cancels the reversal while keeping your gate choice.

[Title screen](docs/title-screen.jpg) · [Phone cover](docs/title-portrait.jpg) · [The Confluence](docs/confluence.jpg) · [The Three Streams](docs/streams.jpg)

The Two Falls on day one with two west fibre and one east fibre · [Phone](docs/portrait-board.png) · [Desktop](docs/wide-board.jpg)

Use **Goods flow** or **Water flow** below the tank upgrades to trace the next release. Follow [bales to the opposite loom](docs/crossing.jpg), [water through the dye works](docs/mill-race.jpg) or [grain through the reversed lock](docs/lock.jpg). Select the same overlay again to clear it.

## Rules and checks

[Rules 4](DESIGN.md) · [Provisional balance](BALANCE.md) · [Interface](THEME_AND_UX.md) · [Map rules and design](docs/MAPS.md)

Use Node.js 20 or newer. Run `npm test` for the rules and fixtures, then `npm run balance` for the three checks. No package installation is needed.

Run `npm run balance:maps` for a 480-seed sample on each new map. Add `-- --all` to verify a Standard win on every seed. Run `python -B tools/check_maps.py` with Python Playwright and Chromium to sign all 24 orders at normal speed on all three maps and verify the final scores and undo.

The Git tag `lab-2026-12-17` preserves the pre-cleanup main branch, including the archived studies, tools and route data. Inspect it with `git ls-tree -r --name-only lab-2026-12-17`.

## Board playback

On phones, the [town schedules for all three maps](docs/demand.jpg) begin at the striped border below the signing controls. On desktop they sit at the top of the right column. Each town’s name sits below its figures. Use **Demand** beside the day counter to jump to the schedule. Below the figures, **Full calendar** shows all 24 releases and **Back to board** returns to play.

The town schedules and ledger show today at the bottom. When you sign, each day slides down one place. The new forecast date enters at the top, and the towns move together in the delivery table.

Open the title screen to choose Normal, Half speed or Instant. Tap anywhere during a turn or press Escape to skip. The system’s reduced motion setting takes precedence. Playback settings are shared on the same origin. [The animation runner](steps.mjs) moves goods between sheds and turns the wheel on a fixed round mount. All three maps leave the space between the cisterns and the wheel free of pipes.

Run `python tools/check_board.py` with Python Playwright and Chromium installed to check the board at phone and desktop widths, signing, interruptions and reduced motion. The check serves this checkout on a temporary loopback port and uses an isolated browser session.

## Tips and home-screen artwork

Tap the game title to turn tips on or off, or choose **Show every tip again**. Open **Rules · Tips** below the board to reread filed notes. Each valley saves its reading list and setting on this device. The Two Falls uses `hints.mjs`. The other valleys use `atlas.mjs`. The shared `tips.mjs` waits for dialogs and animations to finish and limits ordinary notes to one per turn.

The notes read the delivery forecast and the signed service and miss counts. Tank purchases remain available throughout Standard campaigns.

Run `npm run build` for a Pages-ready `dist/` with relative manifest and icon links. The build adds startup links for 20 device profiles in both orientations. After changing the crest or icon design, run `inkscape docs/icon.svg --export-filename=docs/icon-master.png` from the repository root. To refresh the checked-in artwork from `docs/icon-master.png`, run `node tools/icons.mjs` with ImageMagick’s `convert` installed. Normal builds use the exported PNGs directly.
