# Experiment plan

Prototype situations independently before building the common world. Keep a short experience playable even when its eventual dependencies are unfinished.

| Experiment | Change between runs | What to observe |
|---|---|---|
| Before the rain | Fatigue | Can a ten-minute walk change the priority? |
| A drill for one day | Available paid work | Cash versus time given to a neighbor |
| The last invoice | Winter bills | A one-off expense inside a recurring budget |
| The missing potatoes | Gifts and waste | Can evidence correct an earlier belief? |
| The drooping seedling | Root moisture | A familiar symptom with conflicting causes |
| A first potato bed | Weekly available time | How routine care limits scale |
| Four crates in the shed | Storage conditions | Harvest versus edible stock |
| Silence at the tap | Outage duration | A finite buffer concealing grid dependence |
| Four mornings at the barrel | Timing of rain | Daily allocation, shortage and overflow |
| The last good board | Stock length | How a trial cut changes feasible dimensions |
| A sticking gate | Location of movement | Symptom relief versus durable repair |
| A very confident sensor | Probe location | Whether a measurement represents the system |

## Working method

1. Pick one question whose answer changes a decision. Define a second starting condition where the obvious tactic has different consequences.
2. Write a focused failing test. Add a plain Lab in the relevant domain module and register it in the catalog. Keep the scenario free of browser state. For a substantially different interaction, experiment with a separate model before extending the shared runner.
3. Make the default action usable before investigation. Show evidence in the diary. Use the inspector for model assumptions and the retrospective for consequences.
4. Try both versions. Record what felt obvious, confusing or implausible. Prefer improving a consequential choice to adding more endings.
5. Before pushing, run npm run check. The traversal test enumerates paths in each small scenario. Keep long simulations on bounded tests when that becomes necessary.

## Integration later

First connect consumption, plot size and storage using explicit quantities in kg and periods in days. Check that a harvested kilogram cannot be counted twice. Test a single household season against the independent scenarios. Then bring in labor, leisure, money and equipment availability one dependency at a time. Keep the standalone experiments for comparison. No current sandbox changes another.

Current limits include authored outcomes, one use per action ID, compressed calendar jumps and illustrative inputs. Activity minutes exclude simulated overnight and seasonal jumps. Future experiments include conflicting research advice, failed repairs with material loss, borrowing with a return deadline, and competence that gradually compresses a familiar procedure.

## Independent simulation · One seedling

The thirteenth experiment lives in `sandboxes/src/grow` outside the short scenario runner. It tests recurring actions, delayed symptoms, learned techniques and a 45-minute daily attention budget. The player has three weeks to leave a friend a sturdy plant.

- To compare the two wilted starts, try watering each for several mornings. Restart, test the soil and consult the water guide. Observe when recovery becomes visible.
- To test the spare room, watch color and new growth over time. Try moving the plant and compare hot days with cloudy days.
- To assess the interface, check whether the drawing and diary support a hypothesis before opening the inspector. Player notes are deliberately separate from state transitions.

The model tracks surface and root-zone water separately, with a simplified daily transfer and fixed simulated weather. Root damage and residual stress can persist after conditions change. The plant has no species-specific calibration. The standalone model exposes begin, choices, act, observe, finish and run. A future integration can advance the same plant once per household day while charging actions against shared time.

## Independent simulation · The silent tap

The fourteenth experiment lives in `sandboxes/src/pump`. It separates the actual fault, the records the player has seen, the explanations consistent with those records and the player’s working theory. A correct guess can still leave alternatives open.

- Try two incidents using only the bathroom record. Compare the remaining uncertainty.
- In a fresh run, find the sketch and read the pressure history. Consult the notebook to see which records contradict each explanation.
- Try a general assessment, a targeted booking and a backup water request. Compare service cost, time and whether lunch goes ahead.

All recordings refer to the same fictional incident. One of five causes is always responsible and all instruments work. This makes elimination exact within the game. Failed sensors, interacting faults, water quality and repair procedures are outside the model. Future integration could carry elapsed time, cash spent and the promise to return Ania’s container into the household diary.

## Independent simulation · Two boards

The fifteenth experiment lives in `sandboxes/src/bed`. It tests spatial planning, irreversible material changes, rework and cash constraints. The player has two boards, an initial sketch and 36 zł. Compare a generous stock allowance, a narrow site and shorter salvaged timber.

- Measure and sketch before cutting on one run. On another, cut an end to the full outside width first. Observe how the corner detail changes the available marks.
- Compare placing loose boards against fastening immediately. Dismantling returns the four pieces and takes time. It cannot replace timber lost during cuts.
- Compare a larger growing area with the cost of extra fill. Time is recorded without a deadline. Stopping is a valid outcome.

The same pure functions drive the illustrated plan and the tests. Each cut splits a numbered piece and removes 3 mm. Fill uses internal dimensions and a fixed 150 mm depth rounded up to whole litres. Preset lengths, reusable fasteners, level ground and fictional prices keep the experiment small. There is no physical tool simulation. Future integration could transfer the inner area, unused stock, remaining soil, time and cash to the household.

## Independent simulation · One thing today

The sixteenth experiment lives in `sandboxes/src/day`. It tests how deliberation, fatigue, leisure and limited information affect a three-day weekend. The only things shared across the three starts are the decisions and the initial list. Weather, a neighbor’s deadline and initial fatigue vary.

- Commit to a priority and question it before and after asking for information. An inquiry can uncover a shorter errand. A walk can reveal a smaller garden experiment.
- Try putting a project aside. Its work choices disappear until tomorrow or until the list is reopened. Rain and commitments continue to matter while the project is hidden.
- Count time lost to repeated research. Compare the result after taking time for a novel, a call or a Saturday film. Closing early is valid. Sunday records consequences without awarding a productivity score.

All durations and fatigue rules are fictional. The day runs from 09:00 through 20:00 with uninterrupted activities. Fatigue of five or more increases selected durations by half. Matching a priority saves ten minutes on those tasks, while switching to unrelated work adds fifteen. Overnight rest removes four fatigue points. The weather forecast is exact. Personal notes stay outside the simulation. Later integration could replace the single build decision with the standalone bed experiment while keeping the surrounding deadlines active.

## Independent simulation · Four pegs

The seventeenth experiment lives in `sandboxes/src/skill`. It explores how a person moves from reading a technique to using it in a slightly different situation.

- Try completing the first layout without a guide. A failed template check makes a previously hidden measurement available. The pegs stay where you left them.
- Ask for guidance on one layout and work independently on the next. Compare failed checks, time spent and predictions. Two independent completions at a site unlock an optional routine for familiar layouts.
- Test whether the method transfers when someone else has prepared the rear string. The last layout challenges an assumption about the side lengths.
- Repeat the set to practise with previously acquired knowledge. Results are scoped to the selected site.

The model fixes two front corners and restricts the rear pegs to a parallel line at the intended depth. It uses planar distances, 5 cm movements, tape readings rounded to a millimetre and an exact template check. It abstracts away terrain, knots, tape tension and physical dexterity. An independent result means no hints from Ania on that layout. It does not certify real-world ability. A future connection could use a measured footprint from Two Boards and transfer the elapsed time to One Thing Today.

## Independent simulation · The first walk

The eighteenth experiment lives in `sandboxes/src/land`. It tests the difference between the physical property, the character’s observations, a previous owner’s claim and a provisional decision. Three parcels have the same visible entrance. Each has a different combination of shade, puddles and hose reach.

- Explore paths to reveal neighboring landmarks. A first walk to a destination takes 20 minutes. A return visit takes 10.
- Compare the kitchen strip, orchard and meadow in two time windows. A single shower leaves visible evidence only on day two. An unchecked condition remains unknown.
- Find a measuring tape and compare the route to the available hose. The sketch shows connections rather than surveyed distances.
- Pencil in a plot. Change the mark as the evidence changes. At commitment the retrospective reveals any conditions that failed and what the character had yet to verify. Deferring preserves uncertainty.

The site criteria belong to this fictional trial. The model omits seasonal sun paths, variable rainfall, drainage tests, water quality and actual crop requirements. A future integration could pass a chosen site and the survey evidence to Two Boards while keeping observed and unobserved facts separate.

## Independent simulation · Twelve Sundays

The nineteenth experiment lives in `sandboxes/src/money`. It explores cash timing, recurring expenses and the time cost of avoiding purchases.

- A translation contract takes twelve hours to invoice. Cash arrives one to three weeks later. Compare that with tutoring for immediate income.
- Check the appliance records before accepting an assignment. A booked freezer service can become a repair project or a commitment to help Ania the following week.
- Collect fruit during weeks two through six. Shopping falls only while stored fruit lasts. Compare total cash spent with hours kept free at the end of the season.
- Preview a single action against known obligations. Every Sunday settles costs, carries outstanding bills forward and records the closing balance. The next week begins with promised work and arriving payments.

Prices, service timing and labor are fictional. Bills can remain unpaid without interest, supply interruption or collection. Work is available once per week per type. Recovery and storage are simplified. In a shared simulation, repair events and harvest quantities could come from the equipment and garden models.

## Independent simulation · The hungry gap

The twentieth experiment lives in `sandboxes/src/food`. It tests whether shopping receipts represent meals and whether annual yield translates into food available when needed.

- Plan from receipts, then reconcile a month of stock, gifts and waste. The first forecast is preserved when starting without an audit.
- Compare one-person and two-person households with different growing areas. The poor harvest applies a fixed yield reduction.
- Compare root storage and tomato preservation. Harvests enter the pantry in specific months. The oldest usable stock goes first, surplus may exceed capacity and expired food becomes loss. Each missing kilogram is purchased.
- Read both years’ crop balances. A crop can exceed annual demand while leaving a spring shortage. Compare energy, protein, mass and grocery expense for the same mix.

All quantities refer to ingredient weights. Tomato preservation is modeled as a loss of usable input, with remaining stock tracked in fresh-equivalent kilograms. No preservation procedure is simulated. One month of consumption repeats. The model excludes the rest of the diet, substitutions, labor, growing inputs, processing equipment and storage costs. A future integration could send monthly grocery purchases to Twelve Sundays and charge available hours for harvest and storage.

## Independent simulation · The winter notebook

The twenty-first experiment tests learning and technology as ongoing household activities. The desk in `shared/learning/desk.ts` manages lesson access, field evidence, indexing, the local model and its backup. The winter domain owns the house, forecast, cold spell, fuel orders, emergency costs and time budget.

- Ask for a baseline before studying. Each answer names the evidence or defaults used. Compare the assistant’s original projection with actual demand for the same months in spring.
- Download the syllabus and cache a lesson. Watch it offline, perform its field check, verify the record and rebuild the index. Reading alone cannot establish local facts.
- Prepare a local model, test it disconnected and keep a snapshot. Compare an outage with and without laptop power. A paper worksheet made from checked records remains usable without either network or laptop.
- Compare study and maintenance with time for a novel or film. Each emergency delivery reduces the next month’s discretionary time.

The model uses fictional heat units, prices, outages and software events. Only a small slice of each month is scheduled. Service interruptions affect the selected evening. Emergency fuel always arrives, and negative cash is allowed. The course videos are represented through narrated learning events. The software and knowledge base are simulated with authored choices and structured records.

## The borrowed drill

The twenty-second experiment follows one week of favors. Compare an agreed extension with a refusal, then try returning a drill late and talking to Ania about it. Compare setting up Marek’s call with leaving enough time for him to practise independently. Check what each person can do by Friday.

The model tracks specific agreements, missed visits and availability. Each evening has 90 discretionary minutes. Prices, travel time and neighbors’ schedules are fictional. AI preparation is scripted and saves 15 minutes in this exercise. The Sunday review keeps missed promises visible even after a second visit or an apology.

## Ask the AI

The twenty-third experiment separates what the player has measured, what they have attached to a request and what the AI used in its last answer. Compare the same initial order on four properties. At the red gate two errors cancel out. Checking just one input can make the recommendation worse.

The shop gives the player 40 minutes. Each crate costs 12 zł. Crates on a property are identical and the packed weight is repeatable. All measurements, records and replies are simulated. The closing review compares orders with actual packing needs and leaves any unused time free.

## 24 · My AI Homestead Assistant

Compare four potato pickups across five evenings. The local model uses the winter desk’s installation, test, snapshot and restore rules. Ask how much leisure remains after setup and use, how much cash left the household and which orders missed their pickup. The assistants do identical arithmetic. A paper table covers this one repeated calculation. Software events are scripted and the prices and times are fictional.

## 25 · My Second Brain

The garden has moved. Check the date and endpoint of a 15 m hose recommendation. Compare ordering directly, keeping a private note and adding a dated route to the library. Filing, indexing and requesting an answer are separate actions. Search is simulated for one query. A measured route already includes slack.

## 26 · Learning from Scratch

Choose a saved outline, demonstration, printed exercise or AI question. Leave time to compare two outlets. A single cup can give the expected result while hiding an uneven bench. No online services are contacted. The 200 mL target belongs to the fictional measuring exercise.

## 27 · The Missing Skill

Count independent pours, demonstrations and misses separately. A two-second sample can reveal a changed flow before an error. Flow is constant within each round. Setup and cleanup take minutes, while the pours take seconds. This tests reasoning about a measurement, without simulating physical dexterity.

## 28 · Automate or Do It Myself?

Compare six weeks of manual work against the full time cost of a timer. On the gate bench, a timer already installed in week three develops a fault. Checking allows a hand round before the delivery is missed. Repair restores future operation. Money, time and missed deliveries remain separate. No crop yield or equipment resale is calculated.

## 29 · My Dependency Map

The chapter 1 exercise compares the same morning twice. Trace the pump, router and phone, then choose fallbacks within a shared 30 minutes. A charged phone still works during a grid outage when the cellular network is up. The reserve lasts one morning. Replenishment and multi-day disruption belong to a later exercise.

Numbers follow the proposed roadmap.

## 36 · A Complete Potato Season

The trial runs from an April site inspection to a January review. Compare the same choice on three lanes. Plot size affects planting stock, summer care, water hauling and lifting time. A wet spring, drought and storm affect different decisions. Waiting can help in a wet patch. The higher plot takes longer to water. When supply falls short, trade time for food or pay the shop.

The kitchen goal uses four months of audited potato consumption and the shop price from The hungry gap. Count lifted weight separately from sorting losses, later losses, seed reserve and food. Harvest left in the ground is outside the weighed balance. This exercise uses fictional timing, yield penalties and condensed labour. The two labelled lots perform alike. The reserve still needs a suitability check next season.

## 31 · The First Thirty Days

Play 17 April through 16 May with one discretionary activity per evening. Leaving evenings free advances the same clock as deliberate choices. The longer rest option stops at the next scheduled decision. Look for the consequences of a bill falling before a client pays, or a grocery run colliding with an invitation. A drainage check can open another site. A failed trial can be moved.

Weekly supplies are abstracted. Automatic deliveries and credit allow recovery. Only the listed expenses are counted. The garden project ends at establishment. Neither simulation shares progress with another sandbox.

## 30 · The Unnecessary Project

The kit is already paid for. Two evenings spent designing the rack cannot be recovered. A cupboard test and a conversation can change the number of crates that fit. Cutting closes the refund option. The shop takes back any uncut kit and all rack projects have the same capacity.

## 32 · The Exhausted Homesteader

Eight correctly labelled packets are due Friday. Rushing, checking and taking an evening off affect later work. The count on screen includes undetected errors until an inspection. The exercise uses invented error thresholds and recovery rates. It models five discretionary evenings and assumes a final independent check.

## 33 · Living Alone

Each day has one evening plan. Private sketching, a shared creative activity and a conversation affect different parts of the diary. A Friday invitation can lead to a second outing. The fictional characters have different preferences for time alone. Phone calls and visits count as contact. A plan to meet does not.

## 34 · The Annual Review

Three households ate 40 kg of carrots. Their harvests, storage losses and gifts differ. Compare repeating the original plan with checking both dated records, writing a conditional rule and revisiting it in spring. The second season holds yield per bed constant and changes the contributions of storage and gifts. The review tracks labour separately from surplus and grocery demand.

## 35, 37, 38 and 39 · Linked garden

- **Understanding My Soil** compares a mixed report with separate plot records. The same mixed value can conceal reversed plots.
- **The Garden Calendar** compares waiting for the final picking, clearing one week early and preparing an alternate bed. The next crop needs both an open planting window and enough weeks to finish.
- **The Failed Harvest** compares ordering against an estimate, counting stock and helping a neighbour. An uncounted reserve can turn a purchase into surplus.
- **Saving Seed** compares an outer label, a duplicate record linked to inner IDs and pooled lots. A missing second crop leaves no new lot.

A linked run carries work, purchases, crop allocations and the surviving lot through all four stages. Direct entry starts a separate scenario. See [the model design](SIMULATION.md) for simplifications and future work.

## 40–44 · A generated village

Start from the compost pile for a linked run or enter any chapter alone. Each world stores a seed, a generated map and history, edited names and settings, and the current run. The map uses invented locations. The timings, weather and production numbers are fixtures for learning.

| Chapter | Decision | Consequence |
|---|---|---|
| 40 · The Compost Pile | Check readiness, wait or travel to the shop | A missed household deadline shifts bearing years |
| 41 · The Five-Year Orchard | Mix picking windows or concentrate production | Kitchen capacity and neighbour availability determine losses |
| 42 · The Accessible Garden | Test clearance, change layout and position tools | Reach and travel affect a manual visit |
| 43 · The Automated Greenhouse | Use time or electricity during an outage | The remaining reserve passes to circulation |
| 44 · Aeroaquaponics | Choose the scale of a recirculation trial or defer | Compare costs and a simplified output estimate against the available energy |

The final exercise is a resource budget only. Its linear response to energy availability is fictional. It does not predict animal, plant or water-system behaviour.

## 45 · A Weekend Away

Open `dist/sandboxes/pages/rota.html` or the chicken chapter. The default seed `spring 2` lets you try the same week twice. First rehearse with the nearer neighbour alone. Check Friday’s replies. Then start a new run with the same seed and prepare both helpers. Who covers Sunday evening? How much time is left next week?

Try `Lublin-17` to visit the village from the compost experiment. This is a separate rehearsal with independent saves. Open **My week** to inspect individual replies, travel and free time. Change the weekly time budget in **Names and simulation settings** to explore when a workable plan falls apart.

## 46 · Before the First Hive

Open `dist/sandboxes/pages/bees.html` for a fresh apprenticeship, or finish a week in **A Weekend Away** and choose **Try a beekeeping course next week**. The second route keeps your village, week, diary and promise to return favours.

Watch the introduction. Try travelling without calling, then replay the same seed with a call. Compare supervised lessons, wasted journeys and time left for yourself. Open **Other plans** to discuss the site, buy equipment, watch a film or postpone. The course gives no honey income or qualification.

## 47 · Harvest Week

Open `dist/sandboxes/pages/kitchen.html` or choose **Play harvest week in the kitchen** before picking the fifth orchard crop. This branch ends with the Sunday ledger. The annual orchard choices still lead to the accessible garden.

Try the same seed with two early trees and with one of each. Write a prediction before the first action. How many kilograms will reach winter storage? When the machine is unavailable, weigh the benefit of waiting against sharing fruit while a neighbour can collect it. Only the unallocated fruit in the oldest expiring batch is lost at day’s end.

## 48 · Fruit Through Winter

Open `dist/sandboxes/pages/pantry.html` or choose **Open the October pantry** after Sunday in **Harvest Week**. Direct play starts with 16 kg. A linked run opens with the actual stored amount, even if it is zero.

On seed `Lublin-17`, try two winters. First use your own fruit and leave the store alone during storms. Then repeat, moving the remaining stock during a warning. Compare the February ledger. Can you cover the last gap by helping a neighbour? How much time did that cost compared with shopping?

## 49–60 · Household experiments

Use **Household experiments** in the guide or open `dist/sandboxes/pages/experiments.html`. In **Notebook → Choose an experiment**, select a starting condition. Each has an independent review and can continue past it. These starts never change the main game.

| No. | Exercise | Decision |
|---|---|---|
| 49 | Rain for the beds | Leave water for the house or irrigate now |
| 50 | One charge left | Split the battery between pumping and study |
| 51 | Beyond the bridge | Carry boards or wait for the road |
| 52 | Due back tomorrow | Build and return a borrowed tool |
| 53 | A draught by the door | Spend materials on insulation or replace fuel |
| 54 | The last planting window | Clear and plant before time runs out |
| 55 | Who ate the harvest? | Separate meals from gifts and losses |
| 56 | The bill on the table | Balance earnings against recurring obligations |
| 57 | The washday backlog | Catch up without draining the tank |
| 58 | A promise at the gate | Keep a commitment during planting |
| 59 | Offline by morning | Cache lessons or install and test the model |
| 60 | The silent pump again | Inspect the fault before using a spare |
