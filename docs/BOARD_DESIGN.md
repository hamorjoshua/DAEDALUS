# Daedalus board design spec

**Applies to The Two Falls, The Confluence and The Three Streams.** Use this document for board art, layout and motion decisions. [Maps](MAPS.md) describes the rules, routes and balance. Its original design draft is historical.

## Current design

**All three valleys now use the redesigned board.** The winged water emblem links the illustrated cover to the game. Each bank has a painted timber shed for its dry goods and quantities. Water costs sit beneath the head counts. The signing wheel sits on a fixed round mount with no connecting pipes.

[Cover](title-screen.jpg) · [The Two Falls on phone](portrait-board.png) · [Desktop ledger](wide-board.jpg) · [The Confluence](confluence.jpg) · [The Three Streams](streams.jpg)

## Water and goods

Each bank should be readable as a small working site. A player should be able to point to where water is stored and where goods are kept, even with every number hidden.

- Pair each vessel that handles goods with a recognizable little shed beside it. Give the shed a roof, structural supports, an open dry bay and a floor where the goods sit. Match the adjacent building's perspective, material, light and shadows. Keep the dry bay recognizable even when it is empty.
- Center the droplet and incoming head count in the glass. Center the red production cost directly beneath them on the lower glass rim. Hide zero costs. Use red ticks for town demand. Keep every dry item and its quantity outside the glass, including during transport. A water-only destination such as the Hamlet stays water-only.
- Put bales in the upper sheds, cloth in the loom and delivery sheds, and bolts at the dye works. Apply the same distinction to sacks, flour and bread on Three Streams. Preserve the yard, lock and any waiting or spoiled stock.
- Use the painted resource icon with a legible quantity. Omit visible resource words such as “bales” and “cloth” wherever the icon identifies the item, including input selectors. Keep stage and town names, dates, costs, service counts, miss lamps and action labels. Keep full resource names in accessible labels, glossary help and explanatory text.
- The shed remains in place at zero. Show a clear zero without implying stock is present. A fixed identifying icon can stay on the building. Keep the quantity anchored as it changes.
- Keep each bank's water and goods together until the water leaves its bank. Leave the river and route arrows visible between stages.

### The Confluence pool

At the Confluence, the two banks' water meets at the dye works. Show this as one central pool, not as a West cistern and an East cistern. A head in the pool belongs to neither bank, so a West or East glass at this stage would be misleading.

- Replace the two middle cisterns with one pool cistern on the centre line, beneath the yard. It holds West head plus East head after the sheds.
- Two outlets leave the pool. The Hamlet outlet runs left and is labelled with the Hamlet's share, one head for each West carrier after the first. The Market outlet runs right and carries the rest. Label both amounts, so the player can see the pool total split into Hamlet and Market.
- The Hamlet stays water-only. The Market's cloth shed stays on the right, apart from the pool.
- Show the mill race reading on the dye works panel as now. It shows whether the mill runs and does not take water out of the pool.

## Art direction

Give each valley the atmosphere of a hand-painted fantasy film. Carry its light and perspective across the landscape, stonework, weathered timber and bronze. Let small details move with the air, from petals above the falls to fireflies over the wheat.

| Valley | Visual identity | Gameplay the art must explain |
| --- | --- | --- |
| The Two Falls | Alpine daylight, waterfalls and a bridge | Bales cross to the opposite loom. Water stays on its bank. |
| The Confluence | Autumn sunset, a river town and a shared dye works | Bales meet in the yard and both banks' water meets in one pool. Show the pool dividing between the water-only Hamlet and the Market, the mill operation and the Market receiving cloth. |
| The Three Streams | Moonlit wheat terraces, warm windows and windmills | Three routes run clockwise. The East-to-West lock adds a day. Keep grinding and baking distinct. |

Keep the building, glass rim and dry bay aligned as the board scales. Render water, goods, live values and interaction targets independently. Keep numbers and labels out of the paintings.

## Signing wheel

- Center the bronze wheel between **Undo** and **Hold**, with **Sign release** directly beneath it. The wheel and caption share one button. Support tap, click, Enter and Space.
- Leave the landscape open below the town cisterns on every map. No connecting pipes, outlet fittings or junctions run to the wheel.
- Rotate only the handwheel on a fixed round mount. Use five spokes for The Two Falls and The Confluence, three for The Three Streams. One turn returns the wheel to its resting orientation.

## Release animation

Use the same icon, type, scale and contrast at rest and in motion so players can follow a quantity from its source to its destination. The frames stay fixed. No temporary box appears behind a moving count.

At the Confluence, keep the dye works panel the same color, size and opacity through every mill state. Reserve space for held and spoiled stock. Only readings that change should dim briefly. Bales enter the yard above the panel and finished bolts emerge from behind it, leaving the mill readings visible. Water from both upper glasses flows into the central pool during Produce. During Deliver, the pool drains through its two outlets: the Hamlet's share to the left and the rest to the Market.

| Phase | What the player sees |
| --- | --- |
| Sign | The wheel turns. Today's towns consume the previous delivery. |
| Drain | Bottom cisterns drain completely. Hide the old head count and leave the glass visibly dry, with no residual blue strip or premature refill. |
| Deliver | Water travels from the middle vessels toward the towns. At the Confluence, it leaves the single pool through the Hamlet and Market outlets. Begin filling each bottom vessel only when its incoming head arrives. A zero delivery leaves it dry. Goods travel between dry storage locations. |
| Produce | The upper release moves through the correct crossing, yard or lock. Water and wares follow their own routes. Advance each date with its delivery. |
| Reset | Replenish the upper stage. The final animated frame matches the next interactive board without a jump, flash or duplicate count. |

At normal speed the cisterns drain from 150 to 750 ms. Water departs at 900 ms and reaches the towns at 2,000 ms in a 4,800 ms release. Preserve the arrival dependency at every speed. Keep half speed, instant play, reduced motion, tap or Escape to skip, and immediate Undo. A skipped release commits exactly once.

## Board and demand

- Keep the board readable from top to bottom. The upper stage previews the new order, the middle stage shows tomorrow’s processing, and the lowest stage shows today's delivery. Mark West's additional day on Three Streams.
- Preserve the one-order rule, unchanged game math, route timing, targets, forecasts and settlement. Show current water need with red marks and consecutive misses with lamps. Keep the split, gate, feed and storage actions discoverable.
- Keep all town demand calendars together below the entire board, signing controls and ledger, off the initial play screen. **Demand** beside the day counter jumps there. **Back to board** returns to play. Keep today's row at the bottom, highlight shortages and slide the rows together inside stationary frames.
- Maintain phone and desktop layouts, readable icons and counts, keyboard access and 44 × 44 CSS pixel button targets. Keep the landscape visible around the controls.

## Implementation and review

[atlas.css](../atlas.css) positions the buildings, glass openings, dry bays and wheel in the 887 × 1774 landscape. [campaign.mjs](../campaign.mjs) draws the board and advances each release. [routes.mjs](../routes.mjs) handles cargo, the yard and the lock. The [cover](../cover.css) and [journal](../journal.css) have their own styles.

Review all three boards at 320 × 667, 390 × 844 and desktop width. Check empty and full sheds, long dates, water costs, a missed delivery and the delayed West route. Watch a half-speed release at departure, mid-flight and arrival. Check for dry goods crossing glass, temporary boxes and shifting fixtures. Confirm keyboard play, skip, reduced motion, Undo and both calendar links.

Run `npm test`, `npm run build`, `python -B tools/check_board.py` and `python -B tools/check_maps.py`. Update the [map checks](../tools/check_maps.py) and board screenshots when the geometry changes.
