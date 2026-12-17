# DAEDALUS · Does the player have to read the river?

**Four memorized schedules nearly solved the first revision.** On the original 5,005 supply calendars the old day-20 edit won 4,962 times. Moving both towns’ recurring demand one, two or three days defeated that particular script every time. Yet a player who read the shared offset once and chose one of four trained plans could still win 448 of 480 evaluation boards.

Each town now has its own offset. Four pairs of peak releases can come a day early. The same total water arrives over 24 production days. The first delivery affected by a new release still comes two days later.

| What the player reads before choosing a plan | Wins | Evaluation boards |
|---|---:|---:|
| One shared clock on the synchronized control, four plans | 448 | 480 |
| No calendar on the revised generator, one plan | 41 | 480 |
| Both revised clocks, up to sixteen plans | 336 | 480 |

Each comparison uses its own training results, with the evaluation seeds excluded from selection. The synchronized control and current generator have different board populations. The clock comparison selects one training winner per offset pair, with ties resolved in candidate order. The revised set gives just three training boards per pair. A larger library of plans may do better. **The clocks still explain a lot.** Test whether players revise a release after a peak moves, even when both town dates stay the same.

## How narrow is the opening?

Allow each of the eight legal opening orders a separate width-12 search. All eight can win on each of seeds 0–4. Their period-six positions number 7, 7, 8, 7 and 8. The earlier pooled search discarded alternatives before the first delivery could distinguish them.

## How often does holding work?

On those 40 winning lines there are 960 decisions, including 263 holds and 697 orders. Replacing a single active order with a hold while leaving the future alone yields 310 legal losses, five illegal continuations and 382 wins. In a separate pass, delete an order whenever the modified line still wins, working forward. That removes 167 orders and leaves 530, or 13.25 per campaign. This is one simplification procedure. It does not establish a minimum, or whether a player enjoyed making those decisions.

## First session

Open [the paired trial](../playtest.html). Alternate the first setting between participants. Before showing the result, record the predicted day, number arriving and number still usable. After the reveal, ask which change on the opposite bank could rescue the town. Score only the first setting as an unaided prediction. If the water compact prompts a recital of the rule without a correct trace, test persistent spent batches with less text. Keep the full game last in development.

[Demand offsets](balance/phases.json) · [Clock comparison](balance/DAEDALUS-clocks.json) · [Opening proofs](balance/DAEDALUS-openings.json) · [Held orders](balance/DAEDALUS-decisions.json) · [How to reproduce](../BALANCE.md)
