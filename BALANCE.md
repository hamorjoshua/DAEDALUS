# DAEDALUS · Scenario checks under rules 3

[Rules](DESIGN.md) · [What the results mean](docs/Balance-Findings.md) · [Recorded runs](docs/balance/)

## Provisional targets

Lesson 22 service days per town and 8 funds · Standard 23 service days per town and 10 funds · Distinction 24 service days per town and 11 funds

All additional victory tests still apply. The [trial set](scenarios.json) uses 12 of 1,281,280 possible generator inputs. Each has two [verified routes](docs/balance/DAEDALUS-routes.json) with different opening orders and different positions at turn 6. In this set 1 boards have a recorded Distinction route. An unverified medal can still be possible.

## Generated campaigns

A legal Standard route was verified for **1,281,280 of 1,281,280** inputs. See [the full result](docs/balance/DAEDALUS-cover.json). The 12 training fixtures serve a different purpose. The full check includes every seed, even when a particular strategy makes it easy.

Use `npm run deal -- 0` with any seed in range. The dealer checks the exact board and withholds the solution. A verified Distinction is sufficient evidence to offer it. A missing medal is inconclusive. A failed check never replaces a requested seed. Run `npm run cover` for the full catalogue. The separate `npm run audit` stores the 480 evaluation routes.

Use `npm run head` to test both draw orders and inspect the full-production bound. The cover command builds a per-clock dictionary and replays a Standard route on each seed.

## Reproduce the checks

Use Node 20 or later with npm. No dependency installation is needed. Run from this repository’s root.

```sh
npm test
npm run balance
npm run balance -- --start=0 --count=5 --width=48 --json=docs/balance/DAEDALUS.json
npm run --silent stress > docs/balance/DAEDALUS-stress.json
npm run --silent transfer > docs/balance/DAEDALUS-transfer.json
npm run --silent openings > docs/balance/DAEDALUS-openings.json
npm run --silent validation > docs/balance/DAEDALUS-validation.json
npm run catalog
npm run report
npm test
```

Run `npm run openings` before `npm run decisions`. Compare one plan per calendar pair with `npm run clocks`. The phase command uses the original synchronized clocks as a control. The counterexample command checks the 20,020 synchronized boards for a universal plan within two replacements. A miss on that subset suffices to rule out a universal plan in this neighborhood.

## Search results

| Seed | Search | Wins | Structural lines | First orders | Checkpoint positions | Final positions |
|---|---|---:|---:|---:|---:|---:|
| 0 | pooled | 351 | 351 | 7 | 7 | 255 |
| 1 | pooled | 320 | 320 | 2 | 2 | 160 |
| 2 | pooled | 173 | 173 | 2 | 2 | 111 |
| 3 | pooled | 343 | 343 | 4 | 4 | 180 |
| 4 | pooled | 49 | 49 | 3 | 3 | 23 |

The pooled beam keeps up to 48 states per pass and reserves some space for different starts. It merges equivalent positions and counts one final outcome per retained prefix and final position. It replays every reported victory. Structural lines ignore priority suffixes. If a pooled search misses every win, the report shows the first successful opening-specific retry alone. All these counts are lower bounds. A search miss leaves the board unresolved.

## Can a plan travel?

Choose a script on seeds 0–47 from the reference and comparison pool and try up to four single-order improvements. The strict script on 480 other boards produced **46 wins**, 434 losses and 0 illegal continuations. The transfer command evaluates the whole comparison pool and all three targets. Looking for the best script after scoring that pool is exploratory.

Each run uses the same deterministic shuffle of the remaining seeds, skipping the first block of 480 and evaluating the next 480. These are held out from script selection. Generator tuning used repeated comparisons. This is a development benchmark. Pass `-- --full` to stress or transfer to include every seed outside training. Large catalogs can be expensive.

Independent searches verified wins on 24 of the first 24 evaluation boards. On those boards the selected script produced 2 wins, 22 losses and 0 illegal continuations. The [independent lines](docs/balance/DAEDALUS-validation.json) let a reviewer replay an alternative when a script fails. The full catalogue audit above checks existence separately.

## First play

Open [the paired three-day trial](playtest.html) before reading the explanation. Use `npm run playtest` to refresh all six embedded cases from seed zero.

## Reading the results

The f prefix sets the raw order and s sets the split. E or F installs storage. A dash holds. Refiling the current setting also holds. Day 24 resolves both final deliveries. The offsets phase and phaseF refer to E and F respectively.

These are machine trials. Keep the keys and winning routes away from participants. The archived five-game PDF predates these rules.

## Maintaining the tools

Each checkout runs offline. Tests check the shared modules against [their pinned hashes](tools/balance/kit-lock.json). The source for the common search and report code lives in MIDAS. ARGUS maintains the matched opening and rival probes. Local rules and findings remain game-specific.
