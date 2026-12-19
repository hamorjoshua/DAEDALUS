# Daedalus board design spec

**Applies to The Two Falls, The Confluence and The Three Streams.** Use this document for board art, layout and motion decisions. [Maps](MAPS.md) describes the rules, routes and balance. Its original design draft is historical.

## Where to resume

The [merged baseline](https://github.com/hamorjoshua/DAEDALUS/commit/c97f9fe4c7edd1d3a4c9078b1319406502f49163) has the three painted valleys, working valves, timed cistern drainage and demand calendars below play. The [portrait](portrait-board.png) and [wide](wide-board.jpg) screenshots show that baseline.

**The next pass is still to build.** Give dry goods their own painted sheds beside the water vessels. Show the item icon and quantity without printing its resource name on the board. Remove the rounded box that flashes around moving values. The existing screenshots still show goods inside the glass and do not represent the target layout.

## Water and goods

Each bank should be readable as a small working site. A player should be able to point to where water is stored and where goods are kept, even with every number hidden.

- Pair each vessel that handles goods with a recognizable little shed beside it. Give the shed a roof, structural supports, an open dry bay and a floor where the goods sit. Match the adjacent building's perspective, material, light and shadows. A narrow floating badge or shelf alone does not convey a building.
- Keep water, its droplet and head count, water cost and demand marks in the glass. Keep every dry item and its quantity outside the glass, including during transport. A water-only destination such as the Hamlet stays water-only.
- Put bales in the upper sheds, cloth in the loom and delivery sheds, and bolts at the dye works. Apply the same distinction to sacks, flour and bread on Three Streams. Preserve the yard, lock and any waiting or spoiled stock.
- Use the painted resource icon with a legible quantity. Omit visible resource words such as “bales” and “cloth” wherever the icon identifies the item, including input selectors. Keep stage and town names, dates, costs, service counts, miss lamps and action labels. Keep full resource names in accessible labels, glossary help and explanatory text.
- The shed remains in place at zero. Show a clear zero without implying stock is present. A fixed identifying icon can stay on the building. Keep the quantity anchored as it changes.
- Allow enough room for the shed in the composition. Keep each bank's water and goods together, preserve a clear view of the river, and leave the pipes and route arrows legible. Recompose the painting if needed. Exact shed dimensions and placement are open.

## Art direction

Build each valley as one continuous, richly painted landscape. Use visible brushwork, natural depth, textured stone, weathered timber, aged bronze and lighting specific to that place. Avoid flat vector scenery, pasted-on fixtures, obvious seams and separate layers that change perspective. Rework old details freely to make the gameplay clearer.

| Valley | Visual identity | Gameplay the art must explain |
| --- | --- | --- |
| The Two Falls | Alpine daylight, waterfalls and a bridge | Bales cross to the opposite loom. Water stays on its bank. |
| The Confluence | Autumn sunset, a river town and a shared dye works | Bales meet in the yard. Show mill operation, the water-only Hamlet and the Market receiving cloth. |
| The Three Streams | Moonlit wheat terraces, warm windows and windmills | Three routes run clockwise. The East-to-West lock adds a day. Keep grinding and baking distinct. |

Paint the fixed architecture together, including vessel rims, sheds, pipe sockets, runs, junctions and the valve housing. Keep the moving handwheel, water, goods, live values and interaction targets independent. Static paintings should contain no baked-in numbers, labels or rotating wheel. Moving parts must look seated in the painting at every size.

## Wheel and pipework

- Center the low bronze signing wheel between **Undo** and **Hold**, with **Sign release** directly beneath it. The rim and caption share one button. Support tap, click, Enter and Space.
- Follow every outlet from its cistern to the valve. Seat each fitting flush against the actual wall plane. Match its angle, curvature, thickness, contact shadow and highlights to the wall. Keep the whole connection visible, with no gaps, floating flanges or disconnected ends.
- The two-bank maps have two pipes and a five-spoke wheel. Three Streams has a purpose-built three-way junction and its own three-spoke wheel. All three pipes must visibly enter the assembly. Never append a third pipe to two-pipe artwork.
- Rotate only the handwheel about the painted spindle. The housing, pipes and tank walls stay still. The wheel returns to its resting orientation after one turn.

## Release animation

The player should be able to follow each quantity from its source to its destination. Keep the same icon, type, scale and contrast at rest and in motion. **No squircle should appear or disappear when a value starts or stops moving.** Remove the temporary rounded backing on travelling numbers. Keep permanent frames fixed while the contents change.

| Phase | What the player sees |
| --- | --- |
| Sign | The wheel turns. Today's towns consume the previous delivery. |
| Drain | Bottom cisterns drain completely. Hide the old head count and leave the glass visibly dry, with no residual blue strip or premature refill. |
| Deliver | Water travels from the middle vessels toward the towns. Begin filling each bottom vessel only when its incoming head arrives. A zero delivery leaves it dry. Goods travel between dry storage locations. |
| Produce | The upper release moves through the correct crossing, yard or lock. Water and wares follow their own routes. Advance each date with its delivery. |
| Reset | Replenish the upper stage. The final animated frame matches the next interactive board without a jump, flash or duplicate count. |

The baseline drains from 150 to 750 ms, sends the next head at 900 ms and begins refilling on arrival at 2,000 ms in a normal 4,800 ms release. Preserve the arrival dependency at every speed. Keep half speed, instant play, reduced motion, tap or Escape to skip, and immediate Undo. A skipped release commits exactly once.

## Board and demand

- Keep the board readable from top to bottom. The upper stage previews the new order, the middle stage shows tomorrow’s processing, and the lowest stage shows today's delivery. Mark West's additional day on Three Streams.
- Preserve the one-order rule, unchanged game math, route timing, targets, forecasts and settlement. Show current water need with red marks and consecutive misses with lamps. Keep the split, gate, feed and storage actions discoverable.
- Keep all town demand calendars together below the entire board, signing controls and ledger, off the initial play screen. **Demand** beside the day counter jumps there. **Back to board** returns to play. Keep today's row at the bottom, highlight shortages and slide the rows together inside stationary frames.
- Maintain phone and desktop layouts, readable icons and counts, keyboard access and 44 × 44 CSS pixel button targets. Keep the landscape visible around the controls.

## Implementation and review

Start in [atlas.css](../atlas.css) for painted openings and alignment, [campaign.mjs](../campaign.mjs) for vessels, goods and release motion, and [routes.mjs](../routes.mjs) for the yard and lock. The current paintings are 887 × 1774. If they change, remeasure openings and spindles against the new paintings and update [the map checks](../tools/check_maps.py). Keep each moving item anchored to the correct shed or vessel.

Before accepting the next pass, review all three boards at 320 × 667, 390 × 844 and desktop width. Check zero and multiple goods, long dates, an empty cistern, a missed delivery and the delayed West route. Watch a release at half speed and pause at departure, mid-flight and arrival. Verify that no dry item crosses the glass, no temporary box flashes, and no fixture shifts. Confirm keyboard play, skip, reduced motion, Undo and both calendar links.

Run `npm test`, `npm run build`, `python -B tools/check_board.py` and `python -B tools/check_maps.py`. Refresh the board screenshots and compare one full release across all three maps. Update the status at the top of this document when the next pass ships.
