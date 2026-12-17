# DAEDALUS · Theme and mobile interface

Five candidate settings for the [mechanics in DESIGN.md](DESIGN.md). **The Two Falls** and **The Accumulator Line** share the [first playable comparison](playtest.html). The setting and title remain open.

[Original five-game study · earlier terminology and rules](docs/Five-Games-Theme-and-Interface-Studies.pdf) · DAEDALUS occupies pages 18–22.

## 1. The Two Falls

*A manufacturing valley under a water compact*

**Your role** · Keeper of the headgates and the two raw allotments

Two mill towns share a reservoir above the valley. A batch of water has two useful drops. Each wheel takes one. Water that travels in a bypass keeps its height for the next level.

The western mill spins wool for the eastern looms. The eastern mill sends flax yarn west. Each lower town needs cloth and water with enough drop left to drive its pumps. Every mill has a right to run whenever it has an input. You control the gates and the bales released upstream.

The water compact sets the order in which mills may draw.

> “Spent water is worked before fresh head is drawn.”

A mill must first use water with **one drop left**. It may then draw on batches with two drops. A batch with no drop travels on, too low to drive another wheel. Put the clause on the gate permit beside the obligation to work every available input up to capacity. The priority comes from water rights.

The crossing is the point. Withhold one bale in the east and the western loom has less work to do. Its town can now run the pumps. A useful forecast follows that missing bale across two days.

**Visual language** · A sectional engraving with three elevations. Thin copper lines carry yarn. Blue channels carry water. Give the spent water its full volume and no remaining drop.

> “The looms exceeded their order. At the lower pumping house the water passed beneath the wheel.”

## Four other settings

### 2. The Heat Exchange

Two geothermal cooperatives cascade hot fluid through processing sheds. Upper nurseries supply the opposite finishing houses with young plants. Each settlement requires a finished crop and usable heat. Draw temperatures as two steps on a thermometer. Cooling makes compulsory consumption immediately intelligible.

### 3. The Accumulator Line

An electric railway leases charged industrial batteries to paired assembly towns. Components travel across the valley while batteries move down their own lines. The last lift needs a reserve charge. A two-cell battery is the most economical visual explanation of grade, though the landscape has less character.

### 4. The Pass Service

Two relays send teams down opposite sides of a pass. Loading or hauling uses one of two available shifts. Cargo crosses on a cableway. The settlements need supplies and rested teams. A duty roster can explain remaining labor. Avoid suggesting that exhaustion is the same as a missing shipment.

### 5. The Cold Houses

Two fishing ports share a mountain ice concession. Each handling stage can use a layer of ice. Packing material goes across the harbor while chilled containers continue along their own quay. The terminal needs packed goods and intact cooling capacity. Frosted cross sections would carry much of the explanation.

### When to choose The Accumulator Line

Run both in the first playtest. Under the railway lease a workshop uses a partly charged battery before a full one. A flat battery reaches the lift with its casing intact. If people read the arrival count correctly only with batteries, the water drawing needs work. If both versions are clear, the mills have the advantage of showing gravity and time on the same slope.

## Portrait study · Follow one missing bale

*Day 1 · previewing day 3 · static preview*

<img src="docs/portrait-study.png" alt="Two wool bales and one flax bale leave both towns with two usable batches on day 3. Only the east earns an export." width="400">

Two wool bales and one flax bale leave both towns with two usable batches on day 3. Only the east earns an export.

## Let gravity do the explaining

### Use the length of the phone

Put the reservoir at the top, the two works beneath it and the towns at the bottom. Water always descends on the same side. Yarn crosses once. Draw a little bridge at the crossing so it cannot be mistaken for a valve. Only working gates have handles.

### Separate quantity from usefulness

Three batches can arrive with only one capable of work. Show all three vessels. Give each two recessed marks, filled according to the drop remaining. A spent batch keeps its outline. Removing it would teach the player that the mill consumes water.

### Trace a failure backward

Tap the western pump. Trace a line to the western loom and pause. Then trace the copper line across to the eastern spinner. A third tap opens the bale order. The action that fixes an incident should be reachable by following the cause of the incident itself.

## The most important number is a date

### Let two days stay identical

The opening deliveries have already left. Switching the upper inputs from two and two to two and one changes neither of the first two days of terminal service. Place “First change on day 3” beside the order. A player who sees no immediate effect may otherwise conclude the control is broken.

### Compare useful deliveries

At full production each town gets two finished units and one usable batch on day 3. Both earn an export payment and both miss service. With one fewer eastern input, the west gets one finished unit and the east gets two. Each receives two usable batches. Both towns work.

### Preserve the memory of success

A town’s sixth success raises its periodic cloth demand. Its twelfth raises its demand for working water. When an old plan starts failing, let the town display the date it outgrew the plan. Keep the final two delivery days visible before the last gate order, when spending to change an upstream input can still matter.

## First playtest

### Read two calendars

Pin the next large cloth order and the next high-water requirement beside each town. Mark the output day of a drafted release on those same calendars. If the towns diverge, show both dates. A player should be able to explain why the same split works this week and fails next week.

### Does the player still see the batch?

Counterbalance which setting appears first in [the paired trial](playtest.html). Before revealing day three, ask the player to point to each spent batch or flat battery and predict whether it can still serve the town. Then ask which input caused the shortage and on which day it was sent.

On a fresh example explain the compact once. If people can repeat the clause but still delete the spent batch in their forecast, remove the extra legal explanation and try a persistent batch with two visible uses. Compare that result with the battery reading before choosing a setting. Give a standing order a visible next delivery date, with a stop at the first projected shortfall.

> Point to a failed western pump. Can the player find the eastern control that would have saved it, identify the earliest affected day and explain the lost export payment?

### Paired trial

Open [the mills first](playtest.html#mills) or [the railway first](playtest.html#battery). Alternate the starting setting between players. Keep the same opening split of three carriers per branch, two inputs on each side, no storage, and the same first two days of service. Before revealing the outcome, ask for the first affected day, the western arrival count and the usable count. Record the first unaided answers separately from any second attempt.

After the reveal, ask the player to rescue the west by changing the east. Compare `2 / 2` and `2 / 1`. Ask which export was lost. Then switch the setting without changing the order and ask the player to trace a spent carrier. Treat that second view as a test of explanation, since the player already knows the outcome.

The [comparison](playtest.html#compare) uses the first three periods of the reference simulation. Use `npm run playtest` to refresh the six embedded cases after a rule change. Answers stay on the device until reset or reload. The full campaign remains last in the build order.

### Before the first order

Show the position for five seconds and hide it. Ask “Who are you, what can you change, and what is about to happen without you?” If someone remembers the scenery but cannot answer, improve the visible relationship between office and action.

### After the first reversal

Ask for the cause of one surprising result. Let the player start at the injury. Count how many screens they must leave to find the responsible order. Aim for a single inspection sheet on the same board. Test again with all animation disabled.

### After a night away

Resume a saved position with two decisions already in motion. Ask the player to name a commitment, an approaching deadline and one option still open. A return summary should recover that knowledge without spoiling the choice.

## Shared interaction across the five games

### One place worth remembering

On return to a town, mark the upstream release that supplied today’s delivery. Show the day it left and the work it did along the way.

### One habit to carry between games

Tap a place to inspect it. Draft an order. Compare it with the current plan. Confirm once. Reopen the result to see who acted and why. Keep those movements familiar while letting the thing under the finger change from a calendar to a chart, a decree, a channel or a building.

### A narrow field of authority

Give the player an office with a precise jurisdiction. An excellent setting makes it obvious why the player can return a judge, book a boat or change a gate, yet cannot simply choose which city prospers. The uncooperative parts of the world give these games their scale.

## Phone controls and accessibility

### Spend the bottom third on the decision

Keep the active place in view above a short sheet. Put the draft, its cost and the verb that commits it within thumb reach. When detail runs long, scroll the sheet within its own space. Avoid moving the map just as the player is comparing two positions.

### Make comparison work with one hand

Tap once to pin the current plan, again to return to the draft. Preserve the selected place and date in both. A held press can provide a quick look. Offer a tap for every drag or scrub, with controls at least 44 points tall in the first phone prototype.

### Give the small marks a second reading

Make the whole group of water marks selectable. Offer a reading such as “Three batches. Two usable. One spent.” At larger type sizes, put the details in a scrollable sheet and keep the selection visible on the board.

### Respect an interruption

Save the selected place and forecast date with a draft. On return, mark the draft as unsigned. After confirmation, save the complete turn and let the player replay the explanation. Closing the phone during a result should never spend a second turn.
