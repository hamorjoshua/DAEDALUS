# The Two Falls · How much work can the river do?

## When an input order lasts one day

[Daily releases](../campaign.html) change one rule. Withholding raw input expires after production. The next day starts with inputs 2 / 2, including on a day spent changing the split or installing storage. Raw stock carries over. Both versions settle deliveries by remaining head and keep the same calendar, failure conditions and Standard targets.

Run `npm run daily` to repeat the paired width-48 searches on seeds 0–47. Each search returns up to four example wins. Replace orders with holds in chronological order whenever the remaining line still wins. Take the shortest active line among these examples. Recheck each day by trying every legal substitute and replaying the rest of that line, including the two final delivery days.

| Median across 48 boards | Standing | Daily |
|---|---:|---:|
| Active orders on the reduced line | 11 | 20 |
| Days when holding fails to win | 11 | 20 |
| Days with just one winning order, including holds | 16 | 12 |

Holding failed on 3–16 days in Standing and 18–23 days in Daily. More days demand an active order in Daily, while more than one choice can still work. A replacement can invalidate a later purchase. These [replays](balance/DAEDALUS-daily.json) keep later orders fixed and give no lower bound on the actions required after replanning. Daily may ask for repetitive input. Ask players which releases they would have changed if another town needed head tomorrow.

Every job costs one unit of head. The pump can draw both drops from one batch. It needs three in total, rising to four on scheduled days. The grade order now affects the drawing only.

## Why three?

Adding the grades with the old requirement of two left 129–144 full-input wins per seed in a width-48 search on seeds 0–4. That would teach players to keep the gates open. With three, the total supply imposes a limit.

| Release | Days | Best head reaching both towns at full input |
|---|---:|---:|
| Five batches | 6 | 5 per day |
| Six batches | 10 | 4 per day |
| Seven batches | 8 | 6 per day |

On a five-batch day a 4/1 split makes three components. The middle mills make just two finished goods between them. That leaves five of the initial ten drops. On the other days every split lets both pairs of mills do eight jobs in total. Across all 24 controllable releases, at most **118** units remain. Both towns already receive two fixed successes. Storage costs three, and the player has only two funds until day three. No initial surplus can be saved.

Standard still needs at least 21 further successes per town at three drops each. That costs **126** before peak demand, waste or missed days. No rearrangement of splits, storage purchases or draw order can supply it at full input. The [six controls](balance/DAEDALUS-head.json) compare both draw orders under each rule. At three drops, the open searches find 351, 320, 173, 343 and 49 winning lines in either order.

## How often does the player have to rethink the plan?

All 1,281,280 inputs have a [verified Standard route](balance/DAEDALUS-cover.json). A library of 701 routes organized by clock pair covered them all. That library was built using the whole catalogue. It tells us about solvability. For transfer, choose plans on the 48 training boards only.

| Policy | Wins on 480 evaluation boards |
|---|---:|
| One selected plan | 46 |
| One per clock pair, old count rule | 336 |
| One per clock pair, summed head | 189 |
| Synchronized clocks with summed head on the smaller control catalogue | 445 |

[Clock comparison](balance/DAEDALUS-clocks.json) · [Selected script](balance/DAEDALUS-stress.json)

Withholding is necessary. Switching sides repeatedly remains a weaker proposition. Keeping the left mill fully fed worked on 12 of 16 boards and keeping the right fully fed worked on 13. These are lower bounds from separate searches.

The [opening probe](balance/DAEDALUS-openings.json) found 39 wins in 40 seed and opening combinations. Of 784 active orders on those lines, replacing one by a hold preserved 459 wins, caused 320 losses and broke five later orders. [Greedy pruning](balance/DAEDALUS-decisions.json) removed 254 orders and left 530, or 13.6 per campaign. The intervention count barely moved. Give players a forecast that can run to the next change in service or exports, then stop before the last useful release.

## One release on a signed schedule

The [dispatch desk](../dispatch.html) opens a verified campaign on days 17–23, with the later orders already signed. The player can compare the incoming cloth and head two days after each draft. Signing resolves the remaining schedule and compares the result with holding. A player who breaks a consecutive-miss streak can stay in the running even when holding would have ended the campaign early.

| Set | Seeds | Legal orders per board | Orders winning Standard per board | Boards won by holding |
|---|---|---:|---:|---:|
| Practice | 0–4 | 8 | 3 | 0/5 |
| Precision | 0–4 | 8 | 1 | 0/5 |

Run `npm run dispatch` to rebuild the ten positions from the 39 verified opening routes. The selector requires holding to lose, tests every legal release against the signed schedule, and favors winning moves that appear less often in the set. The test suite independently replays all 80 choices. Practice offers three chances in eight for a blind choice on every seed, and Precision offers one in eight. Those counts describe these selected positions. Human difficulty and the distribution of winning lines in unrestricted campaigns are separate measurements.

For full-length campaigns the dispatch desk also lists the width-48 search count and the smallest and largest numbers of active orders left across that seed’s pruned opening routes. Seed 0 yielded 351 lines and 9–17 active orders. Seed 1 yielded 320 and 9–17, and seed 3 yielded 343 and 10–16. Those three give the dealer a matched series by both measures. Seed 4 yielded 49 lines yet still had a ten-order winning route. A smaller search count need not mean a longer winning plan.

## First play

Try [the mills and battery trial](../playtest.html) with different people seeing each setting first. Record arrival day, number of carriers and power left separately. Then ask what to change when a demand peak moves. A correct sum alone says little about whether a player feels responsible for the shortage.
