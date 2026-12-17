# DAEDALUS · An economy of compulsory production

> When does withholding an input produce a better result than supplying it?

DAEDALUS is a repository codename. Flow, grade, input, component and terminal are abstract quantities and roles. Their physical interpretation, setting, art and final title remain open. This document defines a proposed original single-player game.

## 1. Strategic premise

**Core.** Every processor runs whenever its inputs are present. Production changes the quality of a shared resource and releases it downstream. The next processor must live with the resource it actually receives. The player sets standing allocations and builds infrastructure. There is no manual switch on an individual conversion.

Two parallel branches share a source. A branch sends its carriers straight ahead and its components across to the other branch. More production on one side therefore changes the quality arriving locally and the work forced on the opposite side. A terminal needs both finished output and enough remaining head. It is possible to exceed the output target while depriving both terminals of their means of operation.

The player should learn to read the board in time as well as space. A shortage already in transit may be unavoidable. A shortage two periods later might be solved by withholding a single input today.

**Baseline.** The following numbers and schedules are one test network. Preserve compulsory conversion, downstream reuse, cross-branch dependency and travel time when tuning.

### Core scenario generation

Start from the eight peak dates in the seed-zero table. Hold day one at six carriers. Choose six of the remaining fifteen non-peak dates to receive five. Each of the pairs (4, 8), (10, 12), (14, 16) and (18, 22) can move both peaks one day earlier by swapping each release with its predecessor. This preserves exactly 146 carriers while changing when the reserves run low.

Give E and F independent demand offsets from zero to three. Apply each town’s offset to both its recurring requirements. Activation thresholds and the two-day delivery lag stay fixed. All dates are public before the first order.

The generator has 1,281,280 candidate configurations under rules version 3. The tables and worked decisions below use seed zero. Show the realized board and calendar at setup. Save them with the seed, rules version and objective. Keep earlier saves on their original board and objective.

**Provisional objectives**

Lesson 22 service days per town and 8 funds · Standard 23 service days per town and 10 funds · Distinction 24 service days per town and 11 funds

Standard is the default for balance tests. All other victory conditions apply at every level. Offer Distinction only when a replay on this board has earned it.

### Before building the interface

For a generated campaign use `deal(seed, proof)` from [the verified dealer](tools/balance/deal.mjs). Show the requested board only after a legal Standard win replays. On a search miss report the seed as unresolved. Never silently reroll. Keep the 12 [verified playtest boards](scenarios.json) as teaching fixtures. Each has [two winning lines](docs/balance/DAEDALUS-routes.json) with different opening orders and different positions at the first checkpoint. See [the audit](BALANCE.md) for coverage beyond those fixtures. Run `npm test`, `npm run balance` and the [scenario checks](BALANCE.md) after a rule change.

Build the full game last. Use the [mills and batteries comparison](playtest.html) for the opening three days. Test how often an order changes the eventual outcome with the later orders held fixed.

## 2. A network small enough to inspect

| Location | Receives | Output |
|---|---|---|
| Source | Public supply schedule | Splits fresh carriers between A and B immediately at opening |
| A | Left carriers and A's raw input | Carriers to C, components to D |
| B | Right carriers and B's raw input | Carriers to D, components to C |
| C | A's carriers and B's components | Carriers and finished units to E |
| D | B's carriers and A's components | Carriers and finished units to F |
| E and F | Their own incoming delivery and any stored capacity | Consume, store or release the arriving quantities |

The source feeds the upper processors within the current period. Every link leaving A, B, C or D takes one full period. A release in period 7 can affect a terminal in period 9. There is no instantaneous return path.

Each carrier starts at grade 2. Each job at a processor costs one grade on a distinct carrier. The terminal consumes the **sum of the remaining grades**. A grade-2 carrier provides two units of head. Grade zero still travels, carries no head and can be traced.

Use integers. A packet can be represented by three grade counts, plus the quantity of goods it carries. For explanations, keep the origin and processing history of each small batch.

### Opening before period 1

- The source sends 3 carriers to A and the remainder to B. The standing raw input order is `22`, meaning two units to each upper processor.
- Funds start at 2. Both upper raw inventories are empty. Neither terminal has storage, accumulated service or consecutive misses.
- C and D each have an arrival already in transit containing grades `[1,2,2]` and one component from the opposite branch.
- E and F each have an arrival already in transit containing grades `[0,1,2]` and one finished unit.
- There are 24 production periods followed by two delivery periods. All grades shown in brackets are individual carriers in ascending order.

### Source schedule on seed zero

| Supply | Production periods |
|---|---|
| 7 carriers | 4, 8, 10, 12, 14, 16, 18, 22 |
| 5 carriers | 9, 15, 19, 20, 23, 24 |
| 6 carriers | Every other period from 1 through 24 |

All fresh carriers arrive at grade 2. Display the entire schedule. No future random draw is necessary for the first scenario.

## 3. The player's authority

Change one standing allocation, commission one permanent work or hold each production period. Validate against funds available at its opening. Holding leaves both allocations unchanged.

| Order | Cost | Effect now and later |
|---|---:|---|
| Set split | 0 | Send exactly 2, 3 or 4 carriers to A each production period. B receives the remainder. |
| Set raw inputs | 0 | Choose one of `22, 21, 12, 11, 20, 02`. The digits specify new units admitted to A and B in that order. |
| Install storage | 3 | Give E or F capacity for two surplus units of head, available immediately. One installation per terminal. |
| Hold | 0 | Let the network run on the filed plan. |

An unadmitted raw input disappears before entering the network. A raw unit already stored will be used even when the new order admits none. The player cannot interrupt a processor to preserve grade or redirect a packet already dispatched. A draft can compare several alternatives, but only one order takes effect.

## 4. Resolution

Take a snapshot of all packets due this period. Write future packets into separate slots. This permits the following calculations in any implementation order while preventing a packet from travelling twice.

### A. Upper processing

For each upper processor add the new raw delivery to inventory, capped at four. Report any overflow. Let `n` be its incoming carrier count.

- The number of conversions is the minimum of 2, available raw inventory and `n`.
- Each conversion consumes one raw unit, makes one component, and reduces a distinct grade-2 carrier to grade 1. Retain unused admitted raw inventory.
- Dispatch all carriers on the local branch and all components to the opposite processor. Both arrive next period.

Example of a delayed response. During a five-carrier period, splitting four to A leaves B only one. With two inputs admitted at B, it produces one component and banks one raw unit. Even if the next order is `20`, B can run again.

### B. Middle processing

C processes the carrier packet from A using the component count from B. D does the reverse. Each must convert as many units as possible, limited by two, its incoming components and its incoming positive-grade carriers.

Pick a distinct carrier for each job. The display spends low grades first so a trace is reproducible. Each job removes exactly one unit of head. Changing the draw order cannot affect settlement.

Each conversion consumes one component and produces one finished unit. Discard unused components and record the waste. Dispatch every carrier and every finished unit together to the local terminal for next period.

With `[1,1,2]` and two components, either `[0,0,2]` or `[0,1,1]` delivers two head. Processing just one component leaves three. The number of jobs determines whether the town can run.

### C. Terminal service and growth

Calculate both requirements from the terminal's own cumulative fully served periods **before** this arrival. Successes need not be consecutive. Once a threshold is reached the increased requirements persist on their scheduled periods.

| Requirement | Base | After growth |
|---|---:|---|
| Finished units | 1 | After 6 successes, E needs 2 when the period modulo 4 is 2. F needs 2 when it is 0. |
| Head | 3 | After 12 successes, E needs 4 when the period modulo 4 is 1. F needs 4 when it is 3. |

The table gives the dates for offset zero. Apply the town’s own offset to its two remainders, wrapping modulo four. For example, at offset one, E needs extra finished units on remainder three and extra head on remainder two once the respective thresholds activate.

Add the incoming grades to the stored head. Compare head and finished goods to their requirements independently.

1. Each demand takes as much of its own resource as is available, even if the other requirement fails.
2. When both are fully covered, add one successful period and clear the consecutive miss count. Otherwise increment that count once and record both deficits. There is no outstanding order to fill later.
3. Store surplus head up to the installed capacity of zero or two units. Release every carrier and discard excess head.
4. Each finished unit above the required quantity earns one fund. This also happens when head falls short. Finished units cannot be stored. Track gross earnings separately from the current balance.

A developed terminal can outgrow a previously adequate supply plan. Deliberately slowing its growth sacrifices service credit but changes the timing of the next increase. That decision should remain visible in the forecast.

### D. Close and drain

Settle E and F together. Add receipts, save the packets for the following period and check both failure counters. Four consecutive misses at either terminal cause immediate failure, even with a large positive balance.

Period 24 is the last opportunity to issue an order. In 25, the upper processors stop. C and D process their last inputs and E and F settle normally. In 26 only the terminals operate. Evaluate growth, receipts and failure during both periods. Show the final two deliveries in the period 24 preview before committing.

## 5. Campaign objective

Finish period 26 with at least **23 fully served periods at each terminal**, at least **10 funds** after construction and no four-period failure. Show each terminal's remaining allowance for misses independently. For successful runs rank the weaker terminal's total first, then combined service, then funds.

The opening teaches the cost of maximum production. The second part introduces recurring orders for finished units. The final part adds rising head requirements just as supply becomes less reliable. Every stage uses the same processors, service records and installed capacity.

## 6. Compare the first decision

**Hold `22`.** Both upper processors receive three carriers. Each sends `[1,1,2]` forward and two components across. In period 2, each middle processor sends `[0,0,2]` plus two finished units. In period 3, each terminal receives two units of head against a need of three. Both miss service and both earn one fund. Full production looks profitable in the accounts.

**Set `21`.** A still sends `[1,1,2]` and two components. B sends `[1,2,2]` and one. C now receives only one component, leaving `[0,1,2]` with one finished unit. D receives two, leaving the same grades with two finished units. Each receives three units of head. Both terminals are served in period 3 and F earns one fund.

Identical terminal results in periods 1 and 2 are essential. The opening packets were already committed. A preview that shows today's feed adjustment changing today's service has skipped a link.

### Full-campaign check

Start at the opening above. In each row submit the listed orders from left to right. `S4` changes the split to four for A. A two-digit code changes the raw order. `E` or `F` installs that terminal's storage. A dash holds.

| Periods | Orders | Successes E / F at close | Funds |
|---|---|---|---:|
| 1–6 | `21 - - - - F` | 6 / 6 | 3 |
| 7–12 | `12 - 21 E S4 12` | 12 / 12 | 3 |
| 13–18 | `S3 21 - 20 21 -` | 17 / 17 | 7 |
| 19–24 | `- 02 21 S2 12 S3` | 23 / 21 | 10 |
| 25–26 | Automatic delivery | 24 / 23 | 11 |

Gross earnings are 15. The two installations cost six in total. Replace only the two installations with holds and terminal totals become 21 and 17 despite a closing balance of 17. Holding from the opening without any change fails in period 6. Setting `21` once and leaving it for the whole campaign ends at 18 and 17 with 21 funds.

## 7. Portrait interaction

The vertical screen is the process diagram. Show the source and split first, A and B paired above C and D, then E and F with their next demand and miss count. Use straight paths for carriers and dotted crossing paths for components. The crossing itself is never a junction. Distinguish grade with filled segments and numbers.

Tap a packet for its origin, grade before and after use, reason each conversion ran, and destination period. Tap a terminal deficit to trace both paths back to their sources. Opening the controls pauses any running preview.

The default comparison spans today and the next two periods. Highlight the **first affected delivery**, keeping unavoidable shortfalls visible. Extend through the next input or head demand increase on request. At a terminal display the demand threshold, remaining buffer and exports side by side so that an increase in funds can be read alongside a failure.

## 8. Implementation and evaluation

Persist the supply calendar, both demand offsets, period, standing split and raw order, funds, gross receipts, inventories, dated packets on every link, terminal storage and capacity, totals, miss streaks and history. Separate packets on a crossing by destination and kind. Derive the next requirements from the saved service totals and calendar.

1. Implement one stage at a time. Verify carrier count conservation across each processor and a loss of exactly one grade per conversion. Verify raw stock, discarded surplus, completed work, trade proceeds and stored counts independently.
2. Run the same period in reverse node iteration order. Compare all outputs after sorting by link ID. Test a raw backlog after closing supply, simultaneous growth at both terminals and an excess sale during failure.
3. Add construction, the final drain and the four replay comparisons. Confirm that the terminal output of a source order is delayed by exactly two periods.
4. Build the trace view and offline resume. Test a save with spent carriers, a full buffer and an asymmetric cross-branch shipment.
5. Compare maximum inputs, equal throttling, single-branch storage and adaptive splitting over the same supply calendar. Track service by branch, avoidable conversion, lost grade, waste, exports during shortages and changes to standing orders.

**Control.** Use `npm run head` to compare the old positive-carrier rule, summed grades at the old demand, and the new demand under both draw orders. The same schedules and funding targets apply.

### Longer campaign experiment

Connect two supply calendars end to end. Run 48 production periods with one final two-period drain. Carry all inventories, stored capacity, installed works, funds, success counts and packets across the midpoint. Use the same first 24 releases. Rotate the second 24-entry schedule left by four positions with wraparound. The second half begins with developed terminals and no free starting packets.

Compare the minimum sustainable service rate with and without storage. Test whether a player spends more on capacity before the change than in the single-calendar scenario. Set the longer campaign's thresholds from those results. This variant isolates the value of preparing for a changed supply pattern while retaining the same cumulative flow.

## 9. Mobile and engineering conventions

**Direction.** Keep the first playable version self-contained and inspectable. Use an abstract board with functional labels. Let the player recognize places by their position, understand an autonomous decision and inspect how an earlier order produced the current situation. Keep the worked solutions in development materials.

### From a draft to a saved turn

- Start paused. Offer one step or run on the current allocations. Stop before the first forecast miss, a demand increase or the last production decision. Backgrounding pauses play. Resume at the last committed decision with a short report of pending effects. The baseline has no calendar or resource changes while away.
- Target a 390 × 844 portrait viewport with a compact layout at 360 × 740. Keep the current decision and its main consequence visible together. Allow details to scroll in a sheet. Provide 44 × 44 CSS pixel touch targets, keyboard equivalents, text labels for symbols and reduced motion. Every drag or long press needs a tap alternative.
- Make the draft reversible until confirmation. Show the cost and the first consequence that cannot be undone. A forecast runs the same rules as a commit on an isolated copy. Distinguish the exact next result from any longer projection that assumes additional choices.
- Write one versioned save after each complete decision. Include scenario and rules versions, the committed position, action history and pending effects. Retain the previous valid save if a write fails. A reload must never repeat a payment, automatic response or settlement. Offer backup export and validated restore before replacing a live run.

### First build and acceptance

Use a pure JavaScript rules module with operations for initialization, legal orders, simulation and result evaluation. Given the same state and order, simulation returns the same next state and ordered event list. Record causes with stable entity IDs so previews, history and tests can use the same explanation. Keep device time, presentation and storage outside the rules.

Package independently with Vite, a web app manifest, locally bundled assets, relative asset paths and a service worker scoped to this repository's URL. Use `daedalus` as the namespace for saves and caches. Apply updates between drafts and preserve the current run across compatible updates.

Provide `npm test` for the rule examples and replay checks, `npm run balance` for strategy comparisons, and `npm run build` followed by `npm run preview` for the installable version. On a phone, install from HTTPS, play through a period with different shipments on the two crossing paths, close, reopen offline and compare the next forecast with a continuous run. Test a second game under the same host for save and cache isolation. Build, installation and offline checks remain future work.

## Daily releases trial

In the optional `daily-1` campaign, each raw input restriction applies to one production day. Default inputs are 22. Holding, installing a store or changing the split admits the full input that day. Unused raw stock, the split and storage survive overnight. The regular rules 3 campaign keeps its standing input order. The [matched trial](campaign.html) supplies separate witnesses on the same 48 schedules. Use the [single-order checks](docs/Balance-Findings.md#when-an-input-order-lasts-one-day) when comparing the two campaigns.
