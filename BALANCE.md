# DAEDALUS · Scenario generation and balance

[Current mechanics](DESIGN.md) · [Five-game findings](docs/Balance-Findings.md) · [Recorded results](docs/balance/)

## What changes between runs

Keep the opening supply and the eight high-supply dates fixed. Choose six low-supply dates among the remaining fifteen. Separately offset both towns’ recurring demand dates by zero to three periods. Keep activation thresholds and total supply fixed.

The proposed first catalog has 5,005 distinct input configurations. Seed 0 is the original reference board. Keep the selected configuration, rules version and seed in the save. Show the whole schedule from turn one. Every action and reply thereafter is deterministic.

## Before committing to interface work

Build this interface last. The same day-20 change clears 4,962 of 5,005 supply calendars but none with the one-period demand shift. Search found wins on seeds 0–4 for each demand offset. Test a two-day delivery forecast on paper before production. Players should be able to point to the first affected day, the opposite input and the grade left after each stage.

Keep the current thresholds for this comparison. An automatically found win demonstrates feasibility. For a release candidate, inspect two or more substantially different early decisions, assess recovery after a poor order, and look for a fixed script that trivializes many seeds. A failed search requires more investigation. The developer records include solutions and should stay outside the playable build.

## Run locally

Use Node 20 or newer with npm. No dependency installation is needed.

```sh
npm test
npm run balance -- --start=0 --count=5 --width=48 --json=sample.json
npm run transfer
npm run stress
```

Run `npm run phase` to vary peak demand. `npm run counterexample` looks for a universal script within two order substitutions of the day-20 variation. No universal script was found in that neighborhood.

The default balance run uses a bounded forward search. It keeps high-ranked states plus a sample of alternative first orders. It deduplicates positions at each depth and checks each surviving winning route by replay. It counts a single representative for identical last-step outcomes from a given prefix. It can miss wins. The same prefix can lead to several successes.

| Seed | Wins found | Positions at turn 6 on winning routes | Final states | First orders |
|---|---:|---:|---:|---:|
| 0 | 329 | 2 | 220 | 2 |
| 1 | 284 | 1 | 212 | 1 |
| 2 | 291 | 2 | 200 | 2 |
| 3 | 246 | 1 | 193 | 1 |
| 4 | 344 | 1 | 197 | 1 |

`npm run transfer` tests the reference scripts and selected examples across the entire catalog. `npm run stress` searches for a single reusable script. That script won 4,914/4,957 (99.1%) on layouts outside its first 48 training seeds. Failed and illegal scripts stay in the denominator. These statistics describe this generator and this search.

## Replay notation

The f prefix sets raw feed and s sets the split. E or F installs storage. A dash holds. Refiling the same feed or split is normalized to hold. The day-24 action settles both automatic delivery days. The optional phase field delays all post-growth demand residues by that many periods modulo four.

## Scope

The model reproduces the rules required to test wins. It omits presentation, persistence and historical detail that cannot influence play. It validates player input through the replay path. Use `orders` before calling the lower-level `step` directly. Keep the provisional rule examples in developer tests.
