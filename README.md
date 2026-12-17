# DAEDALUS · The Two Falls

Two towns share a river. A mill uses a drop of head to make goods for the opposite bank. The water keeps travelling downstream. Two days after an order, a town can have a warehouse full of goods and too little usable head to meet its needs.

Start with [the three-day trial](playtest.html). Try the mills or the battery line before opening the comparison. Predict when the release arrives, how many carriers arrive and how much head or charge they carry in total. The page runs locally with no installation or network access.

Open the [dispatch desk](dispatch.html) to sign a late-campaign release. Choose a practice or precision set, inspect the standing forecast, and try to keep both towns and the treasury above Standard. Each set offers one decision on each of five seeds.

## The campaign

Over 24 orders and two delivery days, manage the split, raw inputs and storage. The two towns have their own growth calendars. For a matched series, deal seeds 0, 1 and 3. The same search found 320–351 winning lines on these boards, and the leanest verified opening routes use 9–10 active orders after pruning. Seed 4 offers the tighter search with 49 lines. A Standard win needs 23 successful days at each town and 10 funds after investment. Four consecutive misses in either town end a run.

- [Rules and seed-zero walkthrough](DESIGN.md)
- [Settings and phone interaction](THEME_AND_UX.md)
- [Scenario checks](BALANCE.md) and [current findings](docs/Balance-Findings.md)
- [Twelve playtest boards](scenarios.json)

## Run locally

Use Node 20 or later. The simulator has no external dependencies.

```sh
npm test
npm run balance
npm run clocks
npm run head
npm run deal -- 0
```

The simulator covers the full campaign. The two offline trials cover the opening and selected late-campaign decisions. Build the campaign interface after players can follow the two-day delay and distinguish an exhausted carrier from a missing one.
