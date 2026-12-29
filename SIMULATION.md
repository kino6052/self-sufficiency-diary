# From diary experiments to a household simulation

Keep one decision visible at a time. Behind it, model one property over many seasons. A player taking a week off must return to the same world they would see after seven days of choosing rest.

## The continuous game

`dist/on-the-land.html` runs a household in `src/home`. Decisions append dated entries. The game replays a versioned seed, resolved configuration and actions. Private writing is chronological and excluded from AI evidence. A separate practice build uses the same daily rules with twelve constrained starts. It cannot import a game save.

**One day.** A seeded weather roll, availability and utility interruptions precede decisions. Actions reserve minutes, cash and energy immediately. At closing, the optional valve leaves the house allowance in the tank. Meals, water, heat, washing, commitments and bills settle before crop growth, rain collection and charging. Tomorrow’s usable time reflects fatigue. Repeated chores call the same actions. Seven days off close the same seven days without work.

**One bed.** Check a persistent texture and fertility state. A compost batch needs scraps and mild days. A frame needs boards and a borrowed drill. A fitted sheet increases warmth and excludes rain. Excess water drains, warm days dry soil and saturated clay can cost growth. A shortfall in usable growth reduces harvest weight. A reserved kilogram becomes a planting lot instead of a meal. Cleared beds retain their construction, previous crop and fertility. These are relative teaching rules, not agronomic parameters.

**One year.** The diary summarizes each calendar season, starting with a partial spring. The review shows independent balances. Meals count kilograms rather than nutritional adequacy. Cash received from work does not reduce recorded purchases. Material and weather inputs are fictional. The AI uses authored rules and recorded evidence. No remote language model or live climate data is used.

## Separate garden practice

The four garden chapters in `src/garden` share a deterministic run. Enter through soil to keep decisions through the following spring, or open a later chapter with its own initial conditions. The UI records the resolved settings, choices and private note under a versioned key per starting chapter and preset. Replay calculates outcomes. No machine clock or network service supplies game state.

`settings.ts` holds defaults, preset overrides, field labels and validation. The name of a person, plot or crop can change without changing the identity of an action. `model.ts` applies the choices, counts minutes and zł, and keeps an action history. The field guide and standalone builds run the same TypeScript. Every reachable path through the three linked presets is tested for completion and food, time and cash balances.

This slice has calendar arithmetic and a harvest loss parameter. It does not yet simulate daily weather, crop physiology, worker availability or cash constraints. Soil potential is an invented comparison index. Pooled kilograms are a bookkeeping exercise. Crop names are display names. Renaming a crop does not supply calibrated growing parameters.

## Procedural villages, version 1

The world generator in `src/world/generate.ts` runs before play. A seed identifies a setting. A save identifies a particular history of choices within that setting. Each save contains the generated world, resolved parameters, decisions and diary note. The world generator and save keys are versioned. Custom settings fork a new slot. Re-entering the seed alone regenerates the original defaults.

- **Place.** Terrain, names, weather, community events and equipment have separate deterministic random streams. The river crosses a road at one bridge. Tracks connect six occupied plots. Mapped travel distance and remaining road damage determine the default shop trip.
- **History.** Ten earlier years evolve flood damage and repairs. Repairs can lead to a packing group. Group membership and seasonal conditions affect the local grower’s availability and capacity. People are identified by roles internally, so changing a display name preserves the history.
- **Play.** The five-year orchard uses annual yield factors and two picking windows. Time and cash are cumulative. The household chooses where tools live and which loads get power. A single reserve must cover both greenhouse and recirculation during the same outage.
- **Limits.** This is a local map with a single road, fictional weather and two supporting characters. There is no regional migration, independent household economy, live ecology or continuous aquaculture model. The five chapters share state when continued from the same run. Other sandboxes have yet to adopt the generator.

For the integrated simulator, pass the same world record to each household subsystem. Generate locations and residents once with stable IDs. Keep a chronological event history so a changed road, friendship or seed lot persists after leaving the area. Separate generation from decisions and from rendering. Extend tests for deterministic output, reachability and resource conservation before widening the map.

## Design for the integrated game

1. **Configure the world.** Keep stable IDs separate from player-facing names. Give people, places, species, seed lots, skills, tools, suppliers and jobs their own records. Put household size, climate series, prices, labour, time windows, failure rates and available actions in versioned data. Resolve regional defaults, scenario overrides and player edits once. Validate units, bounds and references. Save the result with the ruleset version. Preserve provenance, dates and uncertainty for real data. Mark invented fixtures.
2. **Run a shared calendar.** At a given simulated time apply scheduled external events, complete due work, update resource balances and record observations in a stable order. Document ties such as whether a delivery at closing time counts. Advance to the next decision or interruption. A skip uses the same transitions as individual days. Replaying identical input must reproduce every state.
3. **Let systems compete for the same resources.** A bed stays occupied until clearing finishes. A tired person taking longer to clear it can miss a planting window. A pump outage can delay irrigation. A lower harvest changes reserve levels, grocery costs, paid work and leisure. A repair consumes parts and a person's time. Give each stock one owner and record transfers once.
4. **Separate evidence from reality.** Keep dated observations, estimates, sources, AI retrieval records and personal notes apart. An assistant can use only records it received. A new observation can revise a belief while preserving earlier advice. People remember commitments, have their own schedules and can decline a request.
5. **Show causes on demand.** A short diary line explains the current decision. An optional trace follows a shortage back to its contributing events, dates, quantities and assumptions. A separate spoiler view may reveal world facts without teaching the character.

## First integration test

Replace the garden’s fixed clearing interval with a scheduled job. Use the same worker, week and plot as the diary. Compare a rested worker with a delayed worker under identical weather. Verify the last available planting day, crop handover, seed lot identity, paid purchases and leisure. Then interrupt at each stage, reload and compare the full ledger. Check that changing only names leaves the numeric outcome unchanged.

Before connecting each legacy sandbox, extract its embedded scenario values, names and dialogue variables into validated records. Keep its focused tests as reference cases. The existing independent sandboxes still have separate saves.

## Design references

- [Cataclysm: Dark Days Ahead, JSON inheritance](https://docs.cataclysmdda.org/JSON/JSON_INHERITANCE.html) demonstrates deriving content from a base definition. The garden starts with one defaults record and explicit overrides.
- [DFHack Lua API](https://docs.dfhack.org/en/stable/docs/dev/Lua%20API.html) distinguishes simulation ticks and calendar intervals from rendered frames. This is an interface to Dwarf Fortress. It provides no basis for claims about the game's internal implementation.
- [Wageningen Environmental Research, PCSE engine](https://github.com/ajwdewit/pcse/blob/master/pcse/engine.py) coordinates time, weather and management with configurable simulation components. Its separation of inputs informs the future crop model. The garden uses no PCSE code or calibration data.

## Recurring commitments · A Weekend Away

Keep complexity in the model. The diary shows the next decision, its cause and the time still available. A player can open the rota to examine individual constraints.

- Each week generates separate shifts, conflicts and rain from the village seed and week number. Asking in a different order leaves those events unchanged. Display names never determine availability.
- Each helper travels from their own plot, along the road and back. The grower crosses the bridge, pays for unrepaired damage and has more time if the packing group formed. Rain increases travel time when Friday’s forecast arrives.
- The planner enumerates morning and evening assignments together for each day. It minimises uncovered visits, then helper minutes. A helper must have agreed, completed a handover and have enough free time for every assigned trip. The player can stay home either day or postpone.
- Calls, handovers and personal visits consume this week’s time. Each helper used earns one favour, paid from next week’s budget. Replies expire each week. The diary retains previous plans. Replaying the same decisions reconstructs the same obligations.

This rehearsal assumes two visits per day, personal coverage on weekdays, a fresh handover each week and a single weekly time budget. It omits animal health, husbandry, supply costs and the neighbours’ own households. All times and event rates are fictional. The rehearsal shares village generation with the garden experiments but has an independent timeline.

## A shared calendar for learning

The apprenticeship uses the rota’s calendar for the same village and week. The grower doubles as a teacher. A Saturday class needs a free morning and enough teaching time. A learner needs the introduction, the class time and a round trip including road and rain delays. Calling reveals availability. Going without a reply risks losing the journey. The offline assistant uses a fixed set of rules and cannot see an unconfirmed reply.

Garden time varies from 60% to 140% of a configurable weekly baseline on an independent random stream. It is a reservation, excluded from the study ledger. Excess work and outstanding favours take priority in following weeks. Starting from a completed rota advances the date and keeps the time ledger. The rehearsal ends there, so chicken visits do not recur during study.

The course defaults to six weeks. Talking to a neighbour and attending two supervised sessions unlock a choice to continue studying. This fictional milestone does not model competence, colony biology, safety, site approval or legal requirements. Equipment records a purchase without a household cash limit.

## Harvest Week

Standalone play uses the fifth-year yield of one early tree and one late tree. The orchard branch takes the actual two picking windows, including any planting delay. It carries prior spending and time forward and books picking once. Both modes compress the season into a week. An early lot arrives on Monday and the seed sets a second date between Thursday and Saturday.

Separate random streams determine household time demands, delivery timing and power cuts. Past road damage is a fictional proxy for infrastructure disruption. The neighbour needs a free evening and sufficient travel time on the village calendar. Meals and collections each have one daily slot. Machine loads compete for time and storage. Each load takes the same number of minutes, even when only partly filled.

The annual model’s kitchen capacity becomes a single shared winter store in this exercise. Previously occupied space stays unavailable. Quantities measure incoming fruit mass. The ledger separates future arrivals, waiting fruit, stored fruit, meals, gifts and losses. Stock leaves the oldest lot first. The queue limit is an invented exercise deadline and gives no information about food safety. Only stored fruit carries into Fruit Through Winter.

## Fruit Through Winter

The orchard, kitchen and pantry can run on one saved timeline. Only Sunday's stored fruit enters October. Fruit consumed, given away, left in the queue or lost belongs to the harvest week ledger. The pantry keeps prior time and spending in the diary and starts a separate fruit budget.

October through February use the same month names as the food-year exercise. Demand, storm exposure and shop prices use independent random streams. Each month samples a Saturday on the village calendar for a possible exchange. The neighbour must have a free slot and travel time. Helping takes time immediately. Purchases are limited to whole kilograms within the remaining budget, and shopping needs a round trip. Both sources go directly to that month's meals.

A storm threatens a configurable quantity of stock at month end. Moving the stock consumes time and avoids the simulated loss. The ledger balances opening stock against withdrawals, losses and closing stock. It separately balances fruit wanted against withdrawals, purchases, exchanges and unmet demand. Time renews monthly. Cash and stock carry forward.

These are fictional fruit equivalents. The exercise omits nutrition, actual shelf life, packaging and other household spending. It does not transfer the four other crops from The Hungry Gap.
