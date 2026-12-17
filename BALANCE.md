# DAEDALUS · Provisional balance

Lesson / Standard / Distinction require 22 days and 8 funds / 22 and 11 / 24 and 11, with days counted per town. Standard uses a one-move bot. Distinction remains a stretch target with no per-board guarantee.

The bot evaluates every legal next order and its automatic consequences. It won **223/480 (46.5%)** on the calibration block and **223/480 (46.5%)** on the evaluation block. Both must fall between 30% and 50%.

## Three checks

1. **Winnable deals.** All twelve fixtures have replayed Standard wins. The browser checks a complete legal win for each requested campaign before dealing it. A search miss leaves the current game in place.
2. **Fixed orders.** The strongest of 53 tested scripts won 73 times. The cap is 120 of 480.
3. **Strategy concentration.** The one-move bot won 67 times with storage purchases disabled and zero times with inputs fixed at 2/2.

Each candidate files one order. The bot values service for the weaker town, total service, funds and storage, with a penalty for miss streaks. To value the two-day lag it includes the downstream effect of already released packets with standing settings unchanged. It selects no future orders.

The former 23 days and 10 funds gave this bot 269 wins on the evaluation sample. Raising the funds requirement and reducing the service requirement put the measured rate in range.

Run `npm run balance`. Set aside seeds 0–47, shuffle the rest deterministically and use two disjoint blocks of 480. Test historical probes, winning development scripts and example fixture wins on the second block. The strategy alarm is above 60%. These checks cover sampled plans and policies. They do not rule out a stronger plan or measure human difficulty.
