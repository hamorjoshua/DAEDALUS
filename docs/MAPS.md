# Daedalus maps

[Board design spec](BOARD_DESIGN.md) covers the painted valleys, separate dry sheds and release animations.

All three maps are playable from the title screen and the Campaign menu. Each uses the same seeded calendar, 24 release decisions, one order per turn, and a forecast based on holding tomorrow. Each deal must pass a Standard win replay before it opens. The selected target determines the final result. Four consecutive misses in any town end the campaign immediately.

## Playing the three valleys

**The Two Falls** keeps the [original rules](../DESIGN.md) and the same demand clocks, orders, service targets and settlement. It has a single material: raw fibre becomes bales, then cloth. Wool and flax appear only at the Confluence. Water flows from the alpine sheds, past the crossing and looms, to the two towns.

**The Confluence** pairs one bale from each bank into cloth, up to two a day, but only on days the mill runs. Unpaired bales wait in the yard, up to three of each. Extra bales are lost. Each bank has room for one bale on one or two carriers, two on three or more. Fibre still costs one head per bale and unused fibre remains in raw stock up to four. The ferry makes a 4/2 split less productive than 3/3.

After the sheds, both banks' remaining head meets at the dye works and divides. The hamlet receives one head for each West carrier after the first and needs two. The rest of the pool reaches the market, which needs five head and one cloth. For example, a 3/3 split with two bales per bank passes on 4 + 4 = 8 head: two go to the hamlet and six to the market. Its cloth need rises to two on its demand day after six services. The mill race is not all of that water. It counts East head plus at most one spare West head (West head after the hamlet's share), less two head that bypass the wheel for washing. The race only decides whether the mill runs and takes no water away from the towns. The mill needs three head in the race to run. A stalled mill pairs nothing, so its bales stay in the yard. A five-carrier release puts the player to a choice between two West to run the mill and three West to serve the hamlet.

**The Three Streams** uses a three-position gate. Six carriers give two to each bank. With five, the selected bank loses one. With seven, the next bank clockwise gains one, whichever way the grain travels. A signed gate change holds for three releases including the one you sign. Keeping the current gate leaves it available, even when you reverse the lock.

Each carrier brings three head. Each granary sends one sack per carrier up to two. Each mill can grind one sack per local carrier. Each flour costs one head to grind and a second to bake. Initially West feeds Middle, Middle feeds East and East feeds West through the lock. Reversing sends West grain through the lock to East, East grain to Middle and Middle grain to West.

The lock holds the receiving mill’s water and the opposite granary’s sacks for one extra day. Its arrows show the grain route, clockwise above West and counterclockwise above East. Check the water and sack counts before tapping either container to preview a reversal. The arrows disappear and the lock moves across empty.

You can change the gate and reverse the lock in the same order. Choose them in either sequence. **Undo** cancels the reversal and keeps the latest gate choice. After signing, **Undo** first reopens the preview. Tap **Undo** again to cancel the reversal. You can reverse on consecutive days, even during a gate commitment.

Signing a reversal spills the load shown in the lock before the tap. Today’s delivery and tomorrow’s mill loads continue as planned. The new receiving mill misses its next load while the lock refills, so its town receives no fresh water or bread two days after signing.

The lock route delivers three days after release. The other two take two days. Only the town served by the lock receives a final delivery on day 27. Town schedules show head (H) and bread (B). Demand starts at two head and one bread and rises on each town’s four-day clock.

## Targets and verification

Each entry gives minimum services per town and final funds. The larger bread surplus supports a higher Distinction funds target.

| Map | Lesson | Standard | Distinction |
| --- | --- | --- | --- |
| The Two Falls | 22 / 8 | 22 / 11 | 24 / 11 |
| The Confluence | 22 / 8 | 22 / 11 | 25 / 13 |
| The Three Streams | 22 / 8 | 22 / 11 | 24 / 41 |

The [map definitions](../tools/balance/maps.mjs) describe the banks, stages, crossings, lock, water and town demand. The shared [engine](../tools/balance/game.mjs) handles production and delivery. The [verifier](../tools/balance/verify.mjs) tries gate rotations, then beam search, and replays each winning candidate through the ordinary rules.

Both new maps passed all 1,281,280 Standard seeds each under their original rules. With gate changes and reversals allowed together, the verifier won all 480 sampled Standard seeds on The Three Streams in `npm run balance:maps`. A width-eight beam found 166 Distinction wins, up from 163 when the two choices were separate. It found no Standard wins with the gate held fixed. The full catalog has yet to be checked under these rules.

The Confluence yard rule changed on December 19, 2026. A stalled mill now pairs nothing and the bales wait, up to three of each. Before, bolts were held for a day and then spoiled. The 480-seed sample still wins every Standard seed. Distinction wins rose from 13 to 16, and wins with the split held fixed rose from 136 to 192 of 480. With a two-bale yard the fixed count stays at 192 and Distinction falls to 8, so the increase comes from removing spoilage, not from the yard size. The full all-seed Standard check (`npm run balance:maps -- --all`) has not been rerun under the new rule. These are search results. A search miss does not prove that no route exists.

## Artwork and playback

Each board combines an 887 × 1774 landscape with painted buildings. Water and its cost appear in the glass. Dry goods travel between sheds, with an icon and quantity in each bay. At the Confluence, the dye works row shows a narrow Hamlet share, the mill race, which reads full at the three head the mill needs, and the Market. The Hamlet glasses read full at its need of two. The yard on the mill roof holds up to three wool bales and three flax bales. The waterwheel stops when the race falls below three head. The Hamlet receives water only. See [The Two Falls](portrait-board.png), [The Confluence](confluence.jpg) and [The Three Streams](streams.jpg).

To trace one order, select **Goods flow** for the [Two Falls crossing](crossing.jpg) or the [reversed grain lock](lock.jpg). Select **Water flow** to see [how the dye works divides the water](mill-race.jpg). Both buttons sit below the tank upgrades. Quantities on the arrows update when you change the draft.

Choose **Demand** beside the day counter to jump to the schedule. The figures start immediately below the board on phones and at the top of the right column on desktop. The bottom row above the town names is today. Red figures indicate a forecast shortage. **Full calendar** shows all 24 releases. **Back to board** returns to the controls.

The wheel and **Sign release** label form one button. Tap either or press Enter or Space with the button focused. Only the wheel turns on its fixed round mount. The cisterns drain completely and stay empty until the next water arrives.

<details>
<summary>Original design draft · December 18, 2026</summary>

The following proposal records the starting design. The rules and choices above describe the implementation.


## Purpose and goals

Add two maps to Daedalus, each with a different network of streams, goods and crossings, so the core puzzle changes shape and not just timing. Seeds already vary when the squeezes come; a new map should change what kind of problem the player solves.

Each new map must:

- Keep the core loop: one release a day, a split to set, goods that take days to travel, towns that must be served.
- Change the main decision. The Two Falls is about cross-balance; each new map makes the player think about something else first.
- Fit on one phone screen, top to bottom, like the current valley.
- Reuse the seeded supply calendar and the Lesson, Standard and Distinction targets, so a daily board and par scores work on every map.
- Be checkable by the existing balance tools: winnable on every Standard seed, not trivial on Distinction.

## Baseline: The Two Falls

The current valley is a two-bank network with one crossing, and its main decision is the West/East split. Every release takes three days to reach the towns.

1. **Day 1, sheds.** The day’s 5 to 7 carriers of water are split 2 to 4 West, the rest East. Each bank’s shed turns its own raw material (wool West, flax East) into up to 2 bales, limited by carriers and stock. Water left over is head: 2 × carriers − bales.
2. **Day 2, looms.** Bales cross the bridge. Each loom weaves the *other* bank’s bales into cloth, up to 2, limited by its own carriers. Each cloth costs 1 head.
3. **Day 3, delivery.** Each town needs 3 head and 1 cloth a day. After 6 served days, some days need 2 cloth; after 12, some need 4 head, on a 4-day clock that the seed shifts per town.

Surplus cloth earns coins. Three coins buy a tank that stores 2 spare head for a town. To win, both towns must be served at least 22 of 24 days, with 8 coins on Lesson and 11 on Standard; Distinction needs all 24 days.

The crossing is what makes it interesting: starving one bank’s shed starves the *other* town’s cloth two days later.

## Map 2: The Confluence

The two banks rejoin at a shared dye works that needs a bale from *both* sides on the same day, so the main decision becomes timing, not balance. A big West day is wasted unless East matches it.

**Network**

1. **Day 1, sheds.** Same split and sheds as the Two Falls: wool West, flax East, up to 2 bales each.
2. **Day 2, dye works.** Both banks’ bales arrive at one works where the streams meet. It makes dyed bolts = min(West bales, East bales, 2). An unmatched bale waits in a yard that holds 1 per side; a second unmatched bale is lost.
3. **Day 2, mill race.** The rejoined water drives a fulling mill that needs 3 head to run that day. If it runs, each bolt becomes finished cloth; if not, bolts wait one day, then spoil.
4. **Day 3, delivery.** One large market town downstream needs 5 head and 1 to 2 cloth a day, plus a small hamlet on the West bank that needs 2 head and no cloth.

**What changes for the player**

- The split is about pairing: 3/3 makes bolts, 4/2 strands a bale.
- Lean days hit both inputs at once, so the yard becomes the main buffer, not tanks.
- The hamlet gives a reason to lean West on some days, which fights the pairing.

**New pieces**: the yard (1 slot per side), the fulling mill’s head threshold, and a town with a different need.

## Map 3: The Three Streams

The river splits three ways and the goods pass around a ring, so the main decision becomes a three-way balance where a shortfall travels. It is the hardest of the three maps and suits Distinction players.

**Network**

1. **Day 1, granaries.** The day’s carriers split across West, Middle and East (each 1 to 3). Each bank threshes its own grain into up to 2 sacks.
2. **Day 2, mills.** Sacks pass one step clockwise: West → Middle, Middle → East, East → West. Each mill grinds the sacks it receives into flour, limited by its own carriers. Each flour costs 1 head.
3. **Day 3, bakeries.** Flour stays on its bank and is baked into bread, which costs 1 more head. The East → West route runs through a lock that adds one day, so West’s bread is always a day behind.
4. **Delivery.** Three towns each need 2 head and 1 bread a day. Demand rises on the same seeded clocks as the Two Falls.

**What changes for the player**

- One bank short of water costs bread on the *next* bank clockwise, and the lock makes West’s shortfalls show up a day late.
- Bread costs head twice, so water is scarcer and storage (tanks) matters more.
- The split control becomes a three-position dial instead of a slider.

**New pieces**: a three-way split, a two-stage recipe, and a delayed route.

## The three maps compared

The Confluence is the smaller step from today’s engine and should be built first; the Three Streams needs a three-way split and a delayed route.

| Map | Main decision | Banks | Goods chain | Crossing | Towns | New engine pieces | Difficulty |
| --- | --- | --- | --- | --- | --- | --- | --- |
| The Two Falls | Cross-balance | 2 | Raw → bale → cloth | Each bank’s bales to the other loom | 2 alike | None (today) | Lesson to Distinction |
| The Confluence | Pairing the banks on the same day | 2 | Raw → bale → bolt → cloth | Both banks to one shared works | 1 large, 1 small | Shared stage, yard, head threshold | Standard |
| The Three Streams | Three-way balance, delayed shortfalls | 3 | Grain → sack → flour → bread | Ring, one route a day late | 3 alike | Three-way split, two-stage recipe, lock delay | Distinction |

Each map sends the same three-day flow (sheds, then a crossing stage, then towns) through a different network:

```mermaid
flowchart LR
  subgraph TF[The Two Falls]
    direction LR
    w1[West shed] --> e2[East loom]
    e1[East shed] --> w2[West loom]
    w2 --> tw[Town W]
    e2 --> te[Town E]
  end
  subgraph CF[The Confluence]
    direction LR
    cw[West shed] --> works[Dye works + yard]
    ce[East shed] --> works
    works --> mill[Fulling mill, 3 head]
    mill --> market[Market town]
    cw --> hamlet[West hamlet]
  end
  subgraph TS[The Three Streams]
    direction LR
    gw[West granary] --> mm[Middle mill]
    gm[Middle granary] --> me[East mill]
    ge[East granary] -->|lock, +1 day| mw[West mill]
    mw --> tw3[West town]
    mm --> tm3[Middle town]
    me --> te3[East town]
  end
```

Only the crossing stage changes between maps; the sheds and the towns keep the same roles, which is what lets one engine run all three.

## Engine: maps as data

The rules engine (tools/balance/game.mjs) hard-codes the Two Falls network; the refactor moves that network into a map definition the engine reads. The Two Falls becomes map 1 and must play identically: the existing 14 tests and the balance snapshots are the check.

A map definition names its banks, stages, routes and towns:

```json
{
  "id": "confluence",
  "banks": ["west", "east"],
  "split": { "min": 2, "max": 4 },
  "stages": [
    { "id": "shed-w", "bank": "west", "day": 1, "makes": "bale", "max": 2, "from": "raw-w" },
    { "id": "shed-e", "bank": "east", "day": 1, "makes": "bale", "max": 2, "from": "raw-e" },
    { "id": "works", "day": 2, "makes": "bolt", "max": 2, "needs": ["shed-w", "shed-e"], "yard": 1 },
    { "id": "mill", "day": 2, "makes": "cloth", "from": "works", "headAtLeast": 3, "spoilsAfter": 1 }
  ],
  "routes": [{ "from": "works", "to": "town", "delay": 1 }],
  "towns": [
    { "id": "town", "head": 5, "goods": [1, 2] },
    { "id": "hamlet", "bank": "west", "head": 2, "goods": 0 }
  ]
}
```

Steps:

1. Write the Two Falls as a map definition and make the engine read it. No visible change; all tests pass.
2. Generalise the split to any number of banks, and add yards, head thresholds, spoilage and route delays as optional stage fields.
3. Make the board UI draw from the definition: vessels per stage, arrows per route, a card per town.
4. Add the Confluence definition, then the Three Streams.

## Balance, testing and art

Each map ships only after the balance tools pass it and a painted background exists; placeholder art is fine while the rules are tuned.

**Balance**

- Run the existing solver over every seed of the new map and set Lesson, Standard and Distinction targets from the results, as was done for the Two Falls.
- Gate: every Standard seed winnable; Distinction won on a minority of seeds by the solver’s best line, not by passing every day.
- Check that the map’s main decision matters: a fixed split (always 3/3, or always even thirds) must lose on most Standard seeds.

**Testing**

- Engine tests per map: a known seed played with a fixed order list must reach a known end state.
- A Playwright run per map on a phone viewport: one full game signed through, no page errors, every Sign animation reaching its end.

**Art**

- One portrait painted background per map, 1024 × 1536, matching falls.webp in style, with clear empty areas where vessels, arrows and town cards sit.
- Icons for new goods: bolt, sack, flour, bread.
- The Three Streams needs a three-position split control in place of the slider.

## Open questions

- [ ] Build the Confluence first, or go straight to the Three Streams?
- [ ] How are maps unlocked: all open from the start, or the next one after a Standard win on the last?
- [ ] Should a daily board rotate through maps, or stay on one map?
- [ ] Who makes the painted backgrounds: generated to match falls.webp, or commissioned?
- [ ] Keep the textile theme on every map, or let the Three Streams be grain and bread as proposed?

</details>
