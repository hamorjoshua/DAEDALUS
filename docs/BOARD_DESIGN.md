# Daedalus board design spec

**Applies to The Two Falls, The Confluence and The Three Streams.** Use this document for board art, layout and motion decisions. [Maps](MAPS.md) describes the rules, routes and balance. Its original design draft is historical.

## Current design

A river courier in a straw hat and vermilion cape travels with a winged kitten. They first appear above an aqueduct on the [cover](title-portrait.jpg). The kitten perches on **Hold** and naps on a letter in the ledger. The sprouting winged droplet on the courier’s cloak ties the title, board header and app icon together.

Read each valley from top to bottom. Water costs sit beneath the head counts, goods occupy the dry bays and town lamps record missed deliveries. The signing wheel sits on a fixed round mount with no connecting pipes. The landscape, buildings and inked controls have separate layers so a change of order leaves the painting in place.

[Cover](title-screen.jpg) · [The Two Falls on phone](portrait-board.png) · [Desktop ledger](wide-board.jpg) · [The Confluence](confluence.jpg) · [The Three Streams](streams.jpg)

## Water and goods

Each bank should be readable as a small working site. A player should be able to point to where water is stored and where goods are kept, even with every number hidden.

- Pair each vessel that handles goods with a recognizable little shed beside it. Give the shed a roof, structural supports, an open dry bay and a floor where the goods sit. Match the adjacent building's perspective, material, light and shadows. Keep the dry bay recognizable even when it is empty.
- Center the droplet and incoming head count in the glass. Center the red production cost directly beneath them on the lower glass rim. Hide zero costs. Use red ticks for town demand. Keep every dry item and its quantity outside the glass, including during transport. A water-only destination such as the Hamlet stays water-only.
- Only the Confluence tells materials apart: cream wool from the West and golden flax from the East, because a bolt pairs one of each. The Two Falls uses one raw fibre, one bale and one cloth. The wool bale has a soft outline and crossed teal ties. The flax bale has straw ends and two dark bands. Use the same drawings in the shed, yard, overlay and release animation.
- Put bales in the upper sheds and in the waiting strip at the Mill, and cloth in the loom and delivery sheds. Apply the same distinction to sacks, flour and bread on Three Streams. Preserve the yard, lock and any waiting or spoiled stock.
- Use the painted resource icon with a legible quantity. Omit visible resource words such as “bales” and “cloth” wherever the icon identifies the item, including input selectors. Keep stage and town names, dates, costs, service counts, miss lamps and action labels. Keep full resource names in accessible labels, glossary help and explanatory text.
- The shed remains in place at zero. Show a clear zero without implying stock is present. A fixed identifying icon can stay on the building. Keep the quantity anchored as it changes.
- Keep each bank's water and goods together until the water leaves its bank. Keep the river visible between stages. Draw route arrows only when a flow overlay is active.

### The Confluence dye works row

At the Confluence, both banks' water meets at the dye works and divides between the Hamlet and the Market. The middle row shows where that water goes. It does not show which bank it came from.

- **Hamlet share (left).** One head for each West carrier after the first, so 1 to 3 head. The Hamlet always needs two, so its glass reads full at two, here and at delivery. A third head spills: it is lost, or kept in a Hamlet tank. Use a narrow, water-only facade. The Hamlet and the Mill share a terracotta roof design and a single central glass.
- **Mill (centre).** A timber waterwheel sits behind the Mill. Only the outer paddles peek out along its right wall beside the Market. Leave the river clear below them. While the mill runs, the paddles turn slowly between orders and make one full turn during a release at either playback speed. Pause or resume at the current angle as the water supply changes. Keep the paddles still under reduced motion. The glass shows how much water turns the wheel. That is East head plus at most one spare West head, less two head that bypass the wheel for washing. The glass reads full at the three head the mill needs, so a full glass means the mill runs. Water above three does nothing more for the mill. A stalled mill shows a part-full glass and a tinted count. The race takes no water from the towns.
- **Market (right).** The cloth bay and the rest of the water. The Hamlet share and the Market water add up to everything both banks passed on.
- **Waiting bales.** A small strip on the Mill's roof, in place of a label, counts the bales waiting to be paired: a cream wool bale for West and a golden flax bale for East, each with its count. It has no "Yard" label. When the yard overflows, the lost bales show as a red loss, like the costs on the upper glass. Bales fly into the strip from the sheds above. Cloth leaves it for the Market bay down the open lane beside the Mill glass.
- No route row runs between the sheds and the dye works, and there is no separate mill panel. Avoid slash readings such as "0 / 0" or "5/3". Where a glass has a fixed need, show it full at that need. Show stock as icons in slots.

### The Three Streams gates, lock and bakeries

- Use the same colours and borders as the feed controls on the other maps. The chosen gate is recessed and red. It loses one carrier on five. The next gate clockwise is raised and blue. It gains one carrier on seven. The third gate sits flush and stays cream. Grey the buttons out when a change is signed and retain the three depths for the next two releases. Centre the “Unlocks day N” pill across the bottom edge of the grey row, clear of the counts and Granaries date.
- Show the lock as a [brass tank and open grain bin](../pieces/lock.webp) on the same line as the Mills date, centred above the mill it feeds. Use full-size water and sack icons. Two curved arrows behind the containers show the current grain direction, clockwise above West and counterclockwise above East.
- Start above West. Before a reversal, the tank and bin show the amounts at risk. Include both quantities in the lock’s accessible label and tooltip. Tapping either container hides the arrows and slides the empty lock to the other bank. Instant playback and reduced motion skip the slide. Show zero head and zero sacks and leave all mill readings unchanged. Keep the lock usable when the gates are grey.
- During a reversal preview, keep the three gates active unless a signed gate change is still in effect. Allow gate selection before or after the reversal. Keep the chosen gate recessed and red. Only signing a different gate starts the three-release commitment.
- While previewing a reversal, disable the lock, **Hold** and tank purchases. Enable **Undo** even on day 1. It restores the lock contents and arrows and keeps the latest gate choice. Signing brings back the arrows in the new direction on the next day. Undoing that release reopens the preview, so a second **Undo** cancels the reversal.
- On signing, the lock loses its contents. The mills deliver their existing loads as usual. Refill the lock with water from the granary above it and sacks from the far bank. The mill below misses its next load, so the town receives no fresh water or bread two days after signing.
- Each mill passes on its whole remaining head to its town. The town glass shows that amount with a red bake cost of one head per loaf. The level and the need mark use what is left after baking. No number changes in flight.

## Art direction

The courier’s world runs on wind and water. Look for signs of ordinary life at the edges of the puzzle, from pennants above the falls to drying cloth at the dye works. Use a high horizon, luminous gouache skies and open stretches of water between rows. Painted shop fronts have warm ink contours, curved eaves and distinct silhouettes at phone size. Reserve the quietest part of each roof for live information. Let small details move with the air, from petals above the falls to fireflies over the wheat.

Cream paper, dark teal ink, honey-coloured brass and vermilion seals carry from the title to the ledger. Match the droplet on the split handle to the glasses. Keep the handle distinct from the coin beside the funds count. The kitten has a fixed pose for each valley, independent of the selected order or its outcome.

| Valley | Visual identity | Gameplay the art must explain |
| --- | --- | --- |
| The Two Falls | A clifftop palace, a rainbow over crossed footbridges, spring blossoms and golden carp | Bales cross to the opposite loom. Water stays on its bank. |
| The Confluence | Cable cars, maple leaves, copper domes and indigo cloth at sunset | Bales meet in the yard. Both banks' water divides between the water-only Hamlet and the Market. The mill race shows whether the mill runs, and the Market receives cloth. |
| The Three Streams | Lantern boats, indigo roofs, wheat and windmills at twilight | The lock adds a day to the route between the outer banks. Its position shows which mill waits. Grinding is the red cost on each mill glass, and baking is the red cost on each town glass. |

Keep the building, glass rim and dry bay aligned as the board scales. Render water, goods, live values and interaction targets independently. Keep numbers and labels out of the paintings.

## Signing wheel

- Center the red handwheel between **Undo** and **Hold**, with **Sign release** directly beneath it. The wheel and caption share one button. Support tap, click, Enter and Space.
- Leave the landscape open below the town cisterns on every map. No connecting pipes, outlet fittings or junctions run to the wheel.
- Give the handwheel an open red rim and a brass crank near the edge. The small mount and curved arrows stay fixed while the rim, spokes and crank turn clockwise. Use [five spokes](../pieces/wheel.webp) for The Two Falls and The Confluence and [three](../pieces/wheel-three.webp) for The Three Streams. One turn returns the wheel to its resting orientation.

## Release animation

Use the same icon, type, scale and contrast at rest and in motion so players can follow a quantity from its source to its destination. The frames stay fixed. No temporary box appears behind a moving count.

At the Confluence, keep the Mill facade and the yard fixed in size and position through every mill state. Only the yard dims briefly while its slots change. Bales from both sheds fly into the yard. Finished cloth flies from the yard down to the Market bay without crossing any glass. The middle glasses, the Mill included, drain as yesterday's water leaves for the towns.

Show the water in the order the rules use it, so every number that arrives adds up from numbers that left:

1. West's water forks. The Hamlet share flies to the Hamlet glass and one head crosses the weir to the Mill. East's water flies to the Mill. The Mill briefly shows everything that entered the race.
2. Two head leave the Mill for washing, and the Mill settles on the wheel water. West's remaining head bypasses the mill.
3. The wheel water rejoins the wash and the West bypass. All three fly to the Market, which then shows their total. The Mill keeps its reading, because the race uses no water.

| Phase | What the player sees |
| --- | --- |
| Sign | The wheel turns. Today's towns consume the previous delivery. |
| Drain | Bottom cisterns drain completely. Hide the old head count and leave the glass visibly dry, with no residual blue strip or premature refill. |
| Deliver | Water travels from the middle vessels toward the towns. Begin filling each bottom vessel only when its incoming head arrives. A zero delivery leaves it dry. Goods travel between dry storage locations. |
| Produce | The upper release moves through the correct crossing, yard or lock. Water and wares follow their own routes. Advance each date with its delivery. |
| Reset | Replenish the upper stage. The final animated frame matches the next interactive board without a jump, flash or duplicate count. |

**The hand-off between animation and static art must be imperceptible.** Tie water ripples to the page clock so redrawing a glass preserves its phase. Bales entering the smaller roof slots ease down to the size of their destination icons over the last 300 ms of flight. Aim for the icon even when the adjacent quantity or loss grows wider. At the last frame, glass levels, counts, positions and opacity should already match the next board.

At normal speed the cisterns drain from 150 to 750 ms. Water departs at 900 ms and reaches the towns at 2,000 ms in a 4,800 ms release. Preserve the arrival dependency at every speed. Keep half speed, instant play, reduced motion, tap or Escape to skip, and immediate Undo. A skipped release commits exactly once.

## Board and demand

- Space the board as five blocks with the gates above the three rows and the wheel below. On the Two Falls and Confluence the day captions sit 32 painting units above the roofs.
- On Three Streams space the roofs and day captions at equal intervals of 404 painting units, or 400 on short boards. Centre the Mills and Delivery captions in the gaps between buildings. Align the storage pair with the Mills date and keep both lock positions clear of the date even on two-digit days.
- Keep the board readable from top to bottom. The upper stage previews the new order, the middle stage shows tomorrow’s processing, and the lowest stage shows today's delivery. Each ribbon shows only its stage and day. The position of the lock identifies the delayed route, and the town glasses show the baking cost.
- Preserve the one-order rule, unchanged game math, route timing, targets, forecasts and settlement. Show current water need with red marks and consecutive misses with lamps.
- Hang each town's four miss lanterns from its roof, one lit per consecutive miss, and put the town tally (name and served count) on a plaque below the building. The [bronze oil lamps](../pieces/lanterns.webp) have dark blue glass when unlit and a bright amber glow when lit. Keep the split, gate, feed and storage actions discoverable.
- End each board with the signing controls. A 4 px red, cream and teal striped border separates the painting from the demand figures on phones and runs along the top of the right column on desktop. Place town names and navigation below the figures. The tank upgrades, flow controls and delivery ledger follow.
- **Demand** beside the day counter jumps to the town schedules. **Back to board** returns to play. Keep today’s row at the bottom, highlight shortages and slide the rows together inside stationary frames.
- Maintain phone and desktop layouts, readable icons and counts, keyboard access and 44 × 44 CSS pixel button targets. The wide feed buttons have a 32 px minimum height. The Three Streams gate keys occupy only part of their 44 px tap targets. Keep the landscape visible around the controls.

## Flow overlays

The **Water flow** and **Goods flow** buttons sit below the tank upgrades. Each turns on an overlay. Tap the active one again to hide it. Only one shows at a time, and the choice is saved on the device. The board carries no fixed route arrows. The overlays replace them.

- **Water overlay.** Arrows show where each glass's water goes on the next release, each labelled with its head count. On the Confluence they follow the West fork to the Hamlet, the weir into the Mill, the West bypass, and the Mill water on to the Market. On the Three Streams, the lock delays water for the mill beneath it.
- **Goods overlay.** Arrows show where each shed's bales or sacks go, and where the middle row's cloth or flour goes, each with its icon and quantity. That covers the Two Falls crossing, the Confluence waiting bales and the Three Streams lock.
- During a reversal preview, both overlays show the incoming refill. The empty lock has no outgoing arrows. Keep the existing routes from the mills to the towns.
- Every arrow shows what the next Sign moves. So a middle glass can show today's contents leaving for the towns while its incoming arrows add up to the new contents. Arrows use the same quantities as the release animation, and zero flows are left out. A light wash dims the painting under the arrows. The overlay hides while a release plays and redraws for each new order.
- Blue arrows trace water and gold arrows trace goods. A dot marks each departure. Routes begin beyond the visible cost and bend around the mill, lock and dates. Keep the date ribbons, waiting strip and lamps above the wash.

## Illustration files

- The four WebP paintings are the [cover](../cover.webp), [Two Falls](../falls.webp), [Confluence](../confluence.webp) and [Three Streams](../streams.webp). The map selector uses the top of each valley painting.
- The [alpine](../pieces/alpine.webp), [autumn](../pieces/autumn.webp) and [night](../pieces/night.webp) buildings use three painted 640 × 396 frames stacked vertically, from the upper stage through delivery. Use bold timber beams, bright roof tiles and a few leaves at the eaves.
- In [The Two Falls](portrait-board.png), two footbridges cross in the background between the sheds and the Looms date. Keep that space clear of bars and stationary bale icons. The crossing adds no storage or delay. Animate the bales directly from each shed to the opposite loom. [Goods flow](crossing.jpg) shows the same routes on request.
- The top of the glass sits 45% down each frame. On a standard building, the glass and goods are centred at 29.5% and 70.5% of its width before mirroring. The Hamlet and fulling mill share a [single-glass facade](../pieces/hamlet.webp). The [oak paddles](../pieces/mill-wheel.webp) rotate on a separate layer behind the mill.
- [Goods](../pieces/goods.svg) uses two rows of five icons. The first row contains loose fibre, flax, the Two Falls bale, cloth and the wool bale. The second holds dyed fabric, a sack, flour, bread and the flax bale.
- The [companion](../pieces/companion.webp) has three 320 × 160 frames in map order. The [journal illustration](../pieces/journal-landscape.webp) is shared by the campaign postcard, tips and ledger. The [icon source](icon.svg) uses the same [crest](../pieces/crest.svg) as the title.

## Implementation and review

[atlas.css](../atlas.css) positions the buildings, glass openings, dry bays and wheel in the 887 × 1774 landscape. [campaign.mjs](../campaign.mjs) draws the board and advances each release. [routes.mjs](../routes.mjs) handles cargo, the Confluence mill race and yard, and the Three Streams lock. [overlay.mjs](../overlay.mjs) calculates the routes for both [flow overlays](../flows.css). The [cover](../cover.css) and [journal](../journal.css) have their own styles.

Review all three boards at 320 × 667, 390 × 844 and desktop width. Check empty and full sheds, long dates, water costs, a missed delivery and both lock directions. Watch a half-speed release at departure, mid-flight and arrival. Check for dry goods crossing glass, temporary boxes and shifting fixtures. Confirm keyboard play, skip, reduced motion, Undo and both calendar links.

Run `npm test`, `npm run build`, `python -B tools/check_board.py` and `python -B tools/check_maps.py`. Update the [map checks](../tools/check_maps.py) and board screenshots when the geometry changes.
