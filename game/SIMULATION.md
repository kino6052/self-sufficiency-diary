# From diary experiments to a household simulation

Keep one decision visible at a time. Behind it, model one property over many seasons. A player taking a week off must return to the same world they would see after seven days of choosing rest.

## The continuous game

`dist/index.html` runs a household in `game/src/simulation`. Decisions append dated entries. The game replays a versioned seed, resolved configuration and actions. Private writing is chronological and excluded from AI evidence. A separate practice build uses the same daily rules with twelve constrained starts. It cannot import a game save.

**One day.** A seeded weather roll, availability and utility interruptions precede decisions. Actions reserve minutes, cash and energy immediately. At closing, the optional valve leaves the house allowance in the tank. Meals, water, heat, washing, commitments and bills settle before crop growth, rain collection and charging. Tomorrow’s usable time reflects fatigue. Repeated chores call the same actions. Seven days off close the same seven days without work.

**One bed.** Check a persistent texture and fertility state. A compost batch needs scraps and mild days. A frame needs boards and a borrowed drill. A fitted sheet increases warmth and excludes rain. Excess water drains, warm days dry soil and saturated clay can cost growth. A shortfall in usable growth reduces harvest weight. A reserved kilogram becomes a planting lot instead of a meal. Cleared beds retain their construction, previous crop and fertility. These are relative teaching rules, not agronomic parameters.

**One year.** The diary summarizes each calendar season, starting with a partial spring. The review shows independent balances. Meals count kilograms rather than nutritional adequacy. Cash received from work does not reduce recorded purchases. Material and weather inputs are fictional. The AI uses authored rules and recorded evidence. No remote language model or live climate data is used.

## World differences and checks

`Lublin-17` and `Lublin-18` have different checked soil samples, dry trip times and weather. Repeating the same 366-day plan replayed exactly; the two properties diverged in rain, cold nights and state, and their weather differed on more than 300 days. Renaming the player or neighbour left 20-day outcomes and every weather draw unchanged. Opening the world report and using the forecast stream also left daily weather unchanged.

A dry bed of sand needed 70 L of irrigation while clay needed 50 L for the same potato crop; heavy rain left clay at 2.19 growth and no harvest against 4 kg from sand. A rough property's 96 min trip made a local purchase slower, and light rain held its prepaid spare one day; the 48 min property received the spare. The world status entry states how many beds are checked and lists sampled texture, fertility and moisture capacity only after a check. Reports, offered actions and advice do not name sand, loam or clay or reveal fertility first.

Evidence: [home tests](tests/home.test.js), [severe tests](tests/severe.test.js), [fieldwork tests](tests/fieldwork.test.js), [world entry](src/simulation/status.ts), [soil model](src/simulation/field.ts).

## Daily condition

Health starts at 5. Each night costs one point per unmet need among food, water and heat. Meeting all three restores one point. The range is 0–5. This indicator describes recent shortages and has no separate penalty. Fatigue already reduces the next day's time by 15 minutes per point. The diary projects fatigue if the player stops now, using the same calculation as closing the day. The projection includes the washing that accumulates overnight.

## Status entries

Choose **Write a status entry** to record the whole property, home supplies, beds and construction, village conditions or progress toward self-sufficiency. A report uses no minutes. Replay reconstructs the report from that point in the diary. Village conditions reflect the simulated road, weather, utilities, nearby shop and neighbour. Reports do not perform soil checks, reveal hidden pump faults or predict future events.

## Household advice and the evidence boundary

The assistant answers one decision at a time from the state the player can also see. A consultation separates dated observations, saved guide references and known equipment from unknowns and conflicts. It never reads private diary text, debug fields or the hidden well source. Two wells with the same visible record therefore produce the same question, available choices, cost, preview and advice before a lab result.

The answer names one available next check from the ordinary actions: a lab sample, treatment or cartridge, a new bore, bought drinking water, an inspection, or a waiting step when no action can help. Advice never changes the lab result and never certifies water. Only a completed sample report does that. A passed report is treated as current for 180 days, after which retesting is offered; this is a game rule, not a water-safety standard.

The diary keeps earlier answers. When a report or test status changes, the next consultation shows the old situation, the new one and the changed next check. Missing dates, a passed report with a pending sample and treatment with no filter capacity are flagged as conflicts. An online answer still needs connection and power; a tested local model answers without a connection but still needs a charged laptop. The assistant is authored and deterministic, with no network call.

`game/tests/adviser.test.js` compares two hidden sources, varies the available lab, treatment, retest, bore and bought-water actions, replays a report and its preserved answer, and checks stale, missing, contradictory, offline and unpowered cases.
## Monthly cash flow

Every month closes into a statement before the next month opens. The statement starts from cash and arrears at the beginning of the month and shows cash earned, purchases, the bill charged, bills paid and the amounts left at the end. Cash always reconciles as opening cash + earned − purchases − bills paid = closing cash; arrears always reconcile as opening arrears + new bill − bills paid = closing arrears. A partial first month starts on the arrival date, and February closes at 28 days when the calendar says so. A bill that cannot be paid stays in arrears and is settled from cash on a later day, including cash earned in a later month.

Orders, postage and travel meals are ordinary purchases in the same ledger, wherever the player added them. The month splits those outflows into unavoidable, optional and capital costs, and the three together equal purchases + bills paid. A planned project subtotal is shown as a memo *inside* those costs; project savings remain cash and are never added a second time. Help, exchange, gifts received and gifts given appear with their physical units and no cash value.

The month-end entry in the diary names the largest change from the previous month, its size and one concrete reason (for example paid jobs or the monthly bill). Its expandable daily record carries the two reconciliations, the cost split, the project memo and the help and exchange figures. The statement is stored with the month, not rebuilt from current prices, so it survives later months, a reloaded diary and a bill read in the middle of a reader page; closing a day manually produces the same entry.

## Offline study library

The study desk follows one chain: save the syllabus, cache and watch lessons, record a household check, verify it, index it, then download, test and back up a local model. A working backup can be restored after the monthly check fails. The first missing link was evidence age: an old count could still be presented as current. Records now carry the day they were made. A note older than 30 days is marked stale and the assistant states how old it is instead of quietly treating it as current. The monthly model check and unavailable connection or power each produce a short reason; the underlying dated record remains visible in the diary.

Study actions charge their 45 or 20 minutes and laptop watt-hours only when the work completes. With no connection, a cached lesson still plays on stored power. With no power, the same action is blocked and the state is unchanged. The search index is derived from verified notes: clearing it leaves notes, reading, solved cases and practical skill intact, and rebuilding it includes only verified records. A missing source never appears merely because the index was rebuilt. The field guide opens offline and keeps the chosen entry through actions and a restored diary.

`game/tests/learning.test.js` replays the whole chain through a monthly maintenance and restore, checks stale and due reasons, varies connection and grid independently, damages and rebuilds the index, and tests the reader's choice of book, cached lesson or leisure.

## Household reserve and purchase choices

The reserve keeps cash for the next bill, a week of food, a winter fuel top-up and service intervals already observed: pump or valve spare, heater service, filter cartridge and retest, truck or container service. Overlapping parts are one obligation. The planned project subtotal is cash, not a reserve part, so the report does not count it twice. Unknown lives and the unmodelled roof, tools, health, accidents and fire risks are named rather than given a made-up date. The report shows each unavoidable amount and how many paid jobs it takes at the configured wage; zero wage, no cell coverage, no signal and no shop produce a finite explanation, not a promise to earn.

A purchase comparison uses the same seed, household and prices. It compares buying now, saving, repairing and doing without. A composting toilet is compared with keeping the sealed tank: regular pump-outs and container service may save so little that the toilet does not pay back in the configured months, in which case the reader keeps the tank and postpones. The comparison entry uses no time and changes no cash; it reports which choice the household would make and why.

## Guide provenance and limits

Five sampled guide topics (soil, water, heat, storage and tools) now carry an audit beside their lesson: what was observed in the supplied material, where the advice applies, which figures are game assumptions, one practical next observation, and the status of its sources. The supplied book pages and seminar handouts remain outside the repository. The page and file numbers are references from the supplied edition, not independently checked text; the release notes must keep that limitation. The web sources recorded for those topics were not re-fetched for this pass, and local advice can change.

Retrieval uses stable topic IDs and searches only what the guide presents. Correct answers and explanations are excluded, so a search cannot reveal a hidden answer. A missing source returns no link rather than a fabricated citation, and the guide checks its internal references for dead ends. Renaming a resident or crop does not alter a topic's identity. The trace from a daily advice entry to its reference, the changed water test and the next day's retrospective is covered by `game/tests/guide.test.js`.

## Bad-year rehearsal

The comparison starts from the current diary and runs the same household, seed and weather for the next 365 days. Uninterrupted supplies are the reference. Each stress run adds one existing interruption: a blocked road (deliveries and collections), no cell signal (paid work) or a stopped pump. The runs are clones; reviewing or repeating the comparison adds only a status entry and uses no simulated time, cash or history.

Each run reports its first current unmet need (food, water, heat or an unpaid bill), the first need beyond the uninterrupted baseline, the first reserve shortfall and whether the reserve recovers, and paid jobs gained or lost. A run that is still short at the horizon says so and gives no recovery date. The report names one preventive decision: keep or buy a spare where it is affordable, or hold the known reserve. The annual report and release notes disclose the costs the model does not price: dental care, seasonal illness, mental health, coping, accidents and fires. These scenarios stay visible in the report panel for later work.

## Winter rehearsal

Both runs start at the current decision. Each uses the same seeded weather and everyday actions. Both try to honour commitments, lift one ready bed per day, take paid jobs when cash runs low and do routine chores. Neither plants new beds. The preparation run also tries to seal the house and build a food store, ordering boards and borrowing the drill as required. Limited time, access, electricity or cash can prevent completion.

Food and heat figures cover the morning of 1 December through the start of 1 March. Starting during winter compares only the remaining days. The work and purchase differences include preparation from today onward. Purchases exclude bills. Comparing two combined strategies cannot isolate the effect of any single intervention.

The comparison adds one diary entry. Continuing a strategy replays it in its own saved diary. The original stays at the current decision. This deterministic rehearsal can reveal future weather and outcomes.

## Pump wear

Every run uses one unit of pump life, including partial fills. The household gets a warning at two remaining runs by default. Early service uses 30 minutes and one spare shared with the valve. Both the warning and service time are configurable. A stopped pump can be inspected first. Some faults need no replacement part.

The comparison runs ordinary chores for 30 days with the same seed. Early service uses available spares at the warning threshold before chores. Both runs respect reservations for planned tasks and neither buys spares. Pump care time includes service, diagnosis and repair attempts. A stop need not cause a shortage if stored water lasts.

## Spare deliveries

One prepaid spare may be in transit at a time. A phone order needs signal, minutes and cash for the part and postage. The supplier is independent of the village shop. By default the spare reaches the bridge after two days. A clear road brings automatic delivery that morning. Mud holds it for collection at the current round-trip time. The supplier retries each morning without charging again.

The 30-day comparison checks the shelf before daily chores. One plan orders when empty. The other waits until a diagnosis shows a spare is needed. Both rely on home delivery and skip orders when time, cash or signal is missing. The comparison reports new order costs, muddy mornings, water shortfalls and stock remaining. No delivery fee is counted twice.

## Repair priorities and maintenance records

The overview, household services and equipment entries start with the most urgent repair. The line names the next feasible action and the cost of waiting. The equipment entry then keeps the detailed pump, valve and spare history. It separates spares used on the property, spares bought, spares borrowed and spares returned or shared. Pump and valve service minutes are kept beside their repair counts. The annual review sums the same records with drip spending and actual drip minutes.

A stopped pump, a due drip line and a cold night were compared with one spare and 300 zł. Choosing the pump and hose took 35 zł, left the spare used and caused one cold night because the remaining 265 zł was short of the 280 zł heater repair. Choosing the pump and heater left the hose due with 20 zł, short of the 35 zł repair. The reader fixed the pump and heater and still left the hose due. Seven days away left the pump stopped, the hose due and the spare unused; the entry reported seven unheated nights without counting away nights as household cold shortages. The residual maintenance shortage stays visible rather than being repaired for free. When a repair costs more time than it saves, autopilot retires the drip lines and pays no repair cost. A save replay of purchase, borrowing and repayment matched direct play exactly.

Evidence: [maintenance tests](tests/maintenance.test.js), [drip-wear tests](tests/dripWear.test.js), [equipment checklist](plan/08-equipment.md).

## Residents and helper availability

With the same house and weather, two residents use twice the food and water of one: after one day the test household ate 1 vs 2 kg, drew 8 vs 16 L including drinking, and added 1 vs 2 units of dirt and toilet use. Heated nights cost the same 3 bundles for both, and both diarists had the same 300 free minutes. The second resident changes needs; only a matching helper availability can offer time.

One helper is configured with a stable id `helper-1`, a display name and help on the first configured number of days in each seven-day block. Availability is also limited by `people`: a one-person household shows no helper. The house entry names the diarist and helper and shows the helper’s remaining daily minutes. The helper’s minutes reset once at day close. The helper currently has no skill, energy, inventory or wages and no action uses their time yet. A two-resident day with the helper offered therefore produced the same food, water, heat, cash and dirt as the same day with zero helper days. Family and status entries can distinguish residents who are present from work that still has to be done. Old saves without these settings restore with zero helper availability.

Evidence: [helper tests](tests/helper.test.js), [helper settings](src/needs/settings.ts).

## Helper washing

A named helper can take one washing load when the diarist is tired or cannot fit the job. The handoff uses the same 12 L, greywater and dirt reduction as washing alone, once. The helper spends 30 minutes of their own daily budget; the diarist spends 5 minutes handing the load over and keeps the other 25 minutes. The entry records the helper’s work, the coordination time and the retained time separately. The diarist’s work and effort records count only those 5 minutes, and the helper earns no skill credit for the diarist. The helper cannot work with a minute too little, and a second handoff for the same load is blocked when the dirt is gone. The reader offers the handoff only for a real time or energy constraint; an unconstrained diarist washes alone so the helper can rest. Rain does not make washing free, a water shortage blocks both forms, and a rested one-person household washes for themselves. The saved diary replays the handoff exactly.

Evidence: [helper tests](tests/helper.test.js), [helper settings](src/needs/settings.ts), [washing action](src/simulation/actions.ts).

## Autopilot and household progress

The clock only chooses when to turn a page. Each page plays legal household actions and ends each simulated day normally. The first fourteen days have individual entries. Later pages cover up to a week, stopping at turning points. The expandable daily record and Markdown export retain the underlying decisions. Opening an existing diary starts paused. Debug copies and exercises have no automatic playback.

The reader tries to harvest before shopping, buys when less than three days of food remain, and seeks paid work when cash runs low. If buying fails it can trade for food. Explicit player plans still take precedence. Each year the household can mark out up to two more beds after harvesting, within the configured plot limit.

New household diaries enable continuous microgreens. One windowsill tray uses 1 L up front and 5 zł in supplies by default. Ten days of care lead to a cut the following morning. Autopilot sows again when water, money, rest and meals permit. Two missed checks can lose the tray. Only the first cut resets the wait for the first outdoor harvest. Garnishes earn no staple credit.

With automatic projects enabled, the reader checks the current household against available actions each day. It protects groceries, bills and quiet time, then chooses a feasible upgrade or saves toward one. By default it can take one dedicated project job every seven days. Routine jobs still cover running costs. Savings remain available for emergencies. **Is the work worth it?** records the next candidate, funding gap and completed upgrades.

The default 24-month payback check compares toilet service with truck visits, values time saved by a seeder at the editing wage, and discounts potential drinking-water savings by the chance of a successful bore. A failed treatment can lead to one drilling attempt and a new test. Screens, voltage protection and a gate after an intrusion are preventive decisions. Drip lines must save watering time. The powered spinach rack remains an explicit garden setting. These are game estimates.

Annual food figures count what was eaten from each source. Purchases, gifts, spoilage and remaining stock are accounted for separately. A day fed from the garden requires the full household allowance from homegrown food. Even a long run of those days says nothing about nutritional completeness, grid use or unavoidable bills.

The neighbour runs a separate pump with a seeded initial condition and configurable repair interval. Its spare inventory, loan deadline and replacement delivery persist. A stop consumes a spare if one is available. Otherwise the neighbour waits for repayment, help or a delivery. The delivery uses the same road conditions. The neighbour's finances and the supply of food available in exchange are still simplified.

## Self-sufficiency index

The household aims for 100. Its score is the arithmetic mean of the following percentages over the last 365 completed days, using the available history for new diaries. Water, heat and power use totals across that window. Food uses weekly coverage. A category with zero demand is omitted. The first night establishes the first score. Only full coverage earns 100.

| Need | Supplied on the property | Denominator |
|---|---|---|
| Food | Nutrition from homegrown food actually eaten | Weekly energy, protein, fat and vegetable targets |
| Water | Well and rain litres used for the household allowance | Required household litres, including shortages |
| Heat | Bundles gathered here and burned | Bundles needed given the weather and insulation |
| Electricity | Solar Wh used directly or drawn from the battery | Wh used by simulated devices |

Opening stock, purchases, borrowed resources and exchanges earn no local credit. Water, fuel and battery inventories mix proportionally. Garden watering and washing draw from the mixed tank but do not increase the household water allowance. On grid days solar first serves devices and then recharges the battery. During outages the battery supplies devices and solar recharges it at day end. The battery earns no credit until its energy is consumed.

Cash dependence is reported alongside the index as purchases plus bills incurred in the same window. Earnings never offset it. A high score can coexist with compulsory expenses and a limited diet. Unused devices and unmodelled needs are outside the score.

After immediate needs and existing plans, autopilot ranks eligible improvements by the fraction of a need still met externally or missing. Options include a solar kit, another growing bed, insulation, gathering fuel and pumping water. The kit requires enough money left for arrears, the next bill and a week of groceries under the selected plan. This is a decision heuristic. It cannot guarantee the best possible outcome over future years.

## Nutrition

Each household has four adjustable game targets per person per day. Energy (2,000 kcal), protein (50 g) and fat (70 g) use the [EU adult food labelling reference intakes, Annex XIII](https://eur-lex.europa.eu/eli/reg/2011/1169/oj/eng/pdf#page=44) as game benchmarks. The [WHO fruit and vegetable guideline](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) informs the 400 g produce target. Only carrots and tomatoes count toward it in this model. Sunflower kernels use rounded [USDA composition data](https://www.ars.usda.gov/ARSUserFiles/80400535/Data/SR/SR28/reports/sr28fg12.pdf#page=383). The other crops use the shared game estimates with approximate fat values.

Count backwards from yesterday in seven-day blocks over the last 365 completed days. Divide each amount eaten by the household target for that block and cap it at 100%. Average the four results equally. Cap this average at the fraction of the one-kilogram daily ration actually supplied. Average the blocks by their number of days, including a partial block at the start. A surplus cannot cancel another target’s deficit or carry into another week.

**What I ate** shows the calculation twice. Only homegrown intake contributes to the index. All sources also includes purchases, opening stock and exchanges. Food lots represent weekly ingredients, and the daily inventory deductions simplify how those ingredients are portioned. The game omits micronutrients, individual requirements, preparation losses and long-term health effects. The health indicator still checks immediate shortages. A full score cannot establish dietary adequacy.

The same entry names the weakest of the four homegrown targets and the meteorological season with the lowest homegrown score. Each figure is shown beside its all-sources value, so purchases, opening stock and exchanges are visible separately instead of raising homegrown credit. Seasonal coverage is recalculated inside each season (December–February, March–May, June–August, September–November); a weekly block cannot lend food across a boundary. A new diary reports a partial year and any days missing from its own counter rather than implying a full year. Vitamins, minerals, fibre and individual requirements remain unmodelled and the report says so.

Evidence: [nutrition tests](tests/nutrition.test.js), [food checklist](plan/12-food.md).

## Food variety

The diary counts kilograms eaten by crop over the same rolling window as the index. It groups completed days into seven-day blocks counting back from yesterday. A week qualifies if the household ate at least three different crops. Any older partial week contributes only to the weight totals. This measure says nothing about nutritional adequacy and awards no index points.

Both plans rehearse 365 day endings starting from the current moment. Potato first buys the staple when possible. The mixed plan avoids repeating a bed’s previous crop when possible, then favours crops in fewer beds and crops eaten less often. New diaries default to this plan. One trip buys 2 kg each of dry beans and carrots and 1 kg each of potatoes, tomatoes and sunflower kernels per person. Older diaries retain their previous shopping policy until the player chooses **Use the new weekly basket**. Scores update on replay. If time, space or cash rules that out, it tries the usual individual purchases. Both plans use the same prices, weather and spoilage rules. The comparison counts new purchases and bills from now onward. Groceries bought today before the rehearsal are already in stock.

## Preserving tomatoes

The game estimates how much fresh food the household can eat before each lot expires. Only surplus homegrown tomatoes qualify. When a glut arrives, **Pantry & work** offers jars and a preserving action. A jar occupies the same pantry space as its contents. Preserving keeps the original lot and source. The index credits only the food eventually eaten.

The default game budget is one reusable jar per kilogram, 2 zł per new jar, 60 minutes and one fuel bundle per batch of up to 4 kg. The shop trip takes extra time. Autopilot protects tonight’s heat and water and keeps the cash reserve for groceries and bills before buying jars. These settings and the simulated 240-day shelf life are adjustable. This is a resource model. It omits processing methods, safety checks and changes in weight.

Autopilot shops around the winter reserve. The household can open jars early to avoid hunger or expiry. From December it eats perishable food first, then released jars, then longer-lived stocks. Eating or discarding the contents returns the jar. A jar given away goes with the food.

The comparison runs the same household and weather twice until the morning of 1 March. Both copies keep existing jars. Winter meals count from 1 December or today if winter has already started. The other amounts cover the entire rehearsal. Purchases exclude bills. The score keeps its usual rolling window.

## Annual garden

### Open rows on 20 sotok

In **Notebook → New household → Garden plans · 2,000 m²**, choose 1 or 2 residents and **See year three**. Both plans use the equipment described below and one worker. The shop fills food gaps. The 80% goal applies to the food score over the last 365 days.

**Aim for 20 h/week** starts checked for open rows. Autopilot buys movable drip lines for 280 zł when cash reserves allow. They water beds only and need filter flushing. The optional spinach rack remains a separate choice. Bed planting follows the fraction of spring elapsed. Before each open-row job, the worker checks the last six days plus today and leaves 15% of the weekly target for bed care. Imminent deadlines override that budget. Custom households can change the target or enter zero to disable pacing. Existing diaries keep their previous schedule.

The following year-three comparisons predate the open-row soil cycle. Older saves retain those rules. They use the earlier compact setup without all current setup-panel switches; current runs are in [Household calibration](#household-calibration).

| Lublin-18, year three | Food | Garden hours | Peak week | Days without gardening |
|---|---:|---:|---:|---:|
| One resident, paced | 86% | 168.5 | 17.4 h | 246 |
| Two residents, paced | 86% | 319.4 | 30.3 h | 212 |

Across Lublin-17 through Lublin-21, one resident reached 86–88% food with peaks of 16.7–18.1 h. Two residents reached 86–89% with peaks of 28.6–31.3 h. The same person does all the work. A day without gardening can still involve other chores. In Lublin-18 pacing added 17 garden-free days for one resident and cost two for two residents.

**Original schedule** with pacing unchecked

| Residents | Beds including paths | Open rows | House and access | Free | Year-three food | Garden hours per year | Peak week |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 16 × 10 m² | 510 m² | 400 m² | 930 m² | 87% | 206.1 | 27.1 h |
| 2 | 32 × 10 m² | 1,020 m² | 400 m² | 260 m² | 81% | 398.1 | 44.4 h |

These are standard-budget Lublin-18 results. Seeds Lublin-17 through Lublin-21 gave 85–88% for one resident and 81–83% for two. Peak weeks reached 49.7 hours for two. Garden hours exclude other household work.

Each resident gets 34 m² of potatoes, 391 m² of dry beans and 85 m² of sunflowers. Beans need the most land under the fixed menu below. Beds grow carrots and additional sunflower kernels. In custom setup the property size, house and access, bed footprint, bed limit, row area and section size can change. Open rows reserve space for planned beds first, up to 20 per resident, and shrink to fit.

Work proceeds in sections of up to 50 m². Pay for seed and plant in spring. Hoe after three weeks. Weeds slow growth after five weeks. Harvest each section once within three weeks of maturity. Check **Beds & building** for overdue work. Only stored food that gets eaten contributes to the food score.

These are game estimates for already workable ground. Each square metre can yield up to 2.2 kg potatoes, 250 g beans or 150 g kernels after 105, 100 or 125 days respectively. Rain replenishes a small moisture reserve. Dry or excessively hot or cold days cost growth. The model assumes the sod has already been cleared. New open-row diaries use the [soil cycle](#soil-and-compost). It bundles processing into harvest time and assumes no separate trip to purchase seed. The results do not predict real harvests or nutritional adequacy.

### Beds only

The default household still has room for 12 beds. Household setup allows up to 120. Enable **Grow for a full year** for a planting plan that works back from a fixed menu. The plan assumes the standard nutrition targets even when the player edits them. It estimates the following amounts for 53 seven-portion batches for one adult. Bed estimates include 12% extra for losses, rounded up. The field simulation determines actual yields.

| Crop | kg per batch | Annual kg | Estimated kg per bed | Beds |
|---|---:|---:|---:|---:|
| Dry beans | 2 | 106 | 2 | 60 |
| Sunflower kernels | 1 | 53 | 3 | 20 |
| Carrots | 3 | 159 | 18 | 10 |
| Potatoes | 1 | 53 | 22 | 3 |

Under **Pantry & work**, planning portions takes 15 minutes. It reserves actual homegrown lots with enough shelf life for seven portions. The ingredients remain in pantry capacity, keep the earliest expiry and count toward the index only as each portion is eaten. The four modeled targets omit micronutrients and dietary variety beyond these crops.

### One more bed or open rows

The garden report starts with the limiting factor: land and access after the house, paths, beds, orchard and greywater allocation; the bed limit; water; the busiest labour week; storage; or the cash reserve. It then shows the last year’s own stored yield per bed and per square metre, keeping each crop separate. A crop with no lifted batch, a failure or nothing reaching storage stays an uncertain planning estimate. Records older than 365 days are ignored.

**Compare the plot** rehearses one year from the same seed, weather and starting pantry while holding the current plot size: keep the plan, add a bed, shift one bed’s area into open-row sections, or try a simpler mixed basket. It reports food points, cash spent, garden hours, busiest week, quiet evenings, shortfall and bought kilograms. A purchase or a simpler basket can win. With no free land both expansion branches report why they cannot run. The comparison advances no day; accept a bed with **Mark out bed N** or the row shift with **Shift one bed’s area into rain-fed rows**. Restoring a path with either action reproduces the change.

Evidence: [garden trial tests](tests/gardenTrial.test.js), [food checklist](plan/12-food.md).

### A manageable garden

**Write a status entry → Garden & fields** now reports the garden scale before the marginal comparison. The design aims are 80% homegrown food and 20 beds per person. The report shows the current beds and food coverage, whether the 20-bed aim fits the land or is capped by the configured bed limit, the next limiting factor, one suggested reason to hold, shrink or expand, and the next season’s review date. Land, bed, water, labour, storage and cash limits remain configurable; an aim that cannot fit is named instead of being rounded away.

**Hold the garden** records an explicit plan for the current plot, and **Retire empty bed N** removes one empty bed and lowers the configured bed limit. While a hold or shrink plan is active the reader does not expand; the plan expires at the stated next-season date so the decision is rechecked. Choosing the next action remains with the player. **Compare under short days or stress** runs the same one-bed comparison under abundant time, short days, stress 3 and a long break, with no day advanced. Conditioning changes the perceived load, never hunger, mistakes or overdue bills; a single weekly burst does not train as much as steady activity.

Microgreen trays now count as a daily obligation even when little time remains. Continuous greens wait during food or water shortage, arrears, fatigue or high stress and resume after recovery. The rack report adds cumulative tendings, electricity, feed cost and water alongside its daily use and remaining seed and feed. Shared washing is compared in the two-person run; it adds helper loads without changing the garden aim.

Evidence: [garden decision tests](tests/gardenDecision.test.js), [food checklist](plan/12-food.md).

Drying requires the food store. The game assumes the store includes a dryer. It accepts homegrown carrots, potatoes and sunflower kernels once per lot portion. A batch takes 45 minutes of work, 1,200 Wh and 2 zł per kg, at most once a day. The 450-day shelf life is a game assumption. The simulation tracks fresh-weight equivalents and ignores processing losses. These rules do not establish safe storage times.

The **Full annual plan** in **Garden plans · 2,000 m²** uses village seed Lublin-18. It starts with space for 96 beds, loam, 192 compost batches, a 600 kg pantry, a 600 L tank, a 400 L pump using 800 Wh per run, an empty 24 kWh battery and 12 kWh of solar generation per dry day. The grid is disconnected. The time budget is 600 minutes per day and the dryer takes up to 8 kg per batch. Starting infrastructure has no acquisition cost in this on-land scenario.

The household prepares 93 beds, earns planting money, builds the store and starts sowing the following spring. It staggers planting, waters dry beds and schedules drying on sunny days. The year-three shortcut replays 1,095 ordinary autopilot days. A full year of homegrown meals can still require purchased seed, equipment, paid work and bills. Subsequent harvests depend on fertility, weather, labour and storage.

## Fieldwork and mistakes

New households include field risks and exertion. Older saves replay with these effects disabled. Practice scenarios stay separate. These numbers are adjustable game estimates.

- Each growing bed needs a weeding round every 14 days. Up to six beds can be weeded at once at 12 minutes per bed. After three days overdue, weeds halve growth on otherwise productive days. The reader does at most one round per day.
- On eligible days there is a seeded 6% chance of a wilting patch. It can affect up to six neighbouring beds after ten days of growth and before the final six days. Only one patch is active at once. Rain and clay favour trapped water. Other possibilities are runoff above dry roots or pests.
- The first observation looks the same. A five-minute soil or leaf check reveals evidence. The offline adviser uses only checked observations. A separate 15-minute reading teaches the inspection routine. One targeted intervention is possible per day. Routine surface irrigation does not resolve the underlying patch problem.
- The next morning reports the outcome. A wrong intervention spends the full labour and any water. Unresolved wilting stops otherwise productive growth without delaying harvest. The growing-day loss is summed over affected beds. A day already lost to weather is counted only once.
- An inexperienced reader may assume thirst or repeat the last successful treatment. A failed attempt prompts reading and checks. The simulation simplifies this learning process and assumes reliable checks and one underlying problem per patch.
- A correct fix supported by the field reading marks the guide page as verified by that outcome. A later evidenced fix on an independent patch counts as a transfer; two transfers mark the skill mastered. Reading, downloading, lucky guessing or repeating a failed answer never earns that credit. The reader defers the field reading while fatigued and can take it later.
- Six hours of direct fieldwork adds two fatigue points before normal recovery and rest. Field hours include marking, checking soil, clearing, compost, planting, irrigation, inspection, field reading, treatment, weeding and lifting. They exclude supply trips, general pumping, equipment, processing and paid work. The peak week is the busiest seven consecutive days in the last 365 completed days.

## Garden tools

The large garden offers two runs of Lublin-18. The equipped option enables purchases from the shop once the next bill and food reserve are covered. Both runs use the same 93-bed plan. Manual players can buy either tool separately. Adjust equipment under **People, property and rules → Garden tools**.

- Movable drip lines cost 280 zł and take two hours to fit. One 20-minute pass uses the valve power setting and waters up to six dry, growing beds. Each still needs 10 L. The house keeps its daily allowance. The filter stops after 24 passes until a 15-minute, 5 L flush. Hand watering remains available.
- With household upkeep, a connector shows wear in the last 10% of its 180 passes. Swapping it before it splits costs 35 zł and 25 minutes. Waiting adds 45 minutes. Either repair adds 90 passes once. The next failure requires replacement or retirement. Flushing removes grit only. These configurable lifetimes are play assumptions. Zero disables wear for older saves.
- Autopilot compares a full pass with hand watering the same number of beds. It keeps a reserve for bills and food, leaves an hour for other chores and respects retirement. At replacement time, autopilot retires lines that have saved no time overall. **Fieldwork and mistakes** compares actual setup, watering and service minutes with a hand-watering estimate for the same beds. The estimate uses the configured minutes per bed before skill bonuses and excludes pumping from both sides.
- The indoor spinach rack costs 500 zł and takes 150 minutes to assemble. Its staggered trays take six minutes, 2 L and 960 Wh per tended day. After 35 growing days, a tended rack supplies one cup per day across the household. A missed day loses one day of growth. Seed and feed cost 20 zł per 35 tended days after the starter pack. These are gameplay assumptions. The model assumes suitable room temperature and simplifies lighting, growth and losses.
- One cup of raw spinach represents about 145 µg of vitamin K according to the [NIH food table](https://ods.od.nih.gov/factsheets/VitaminK-HealthProfessional/). Only a side served with a meal counts. The rack cannot replace a staple portion or raise the four-target score. The diary tracks up to 365 days of sides separately. A perfect score leaves other dietary needs untested.

With book and online gardening study switched off, in the third year on Lublin-18 the garden took 640.0 hours by hand and 527.8 hours equipped. Peak seven-day work fell from 55.2 to 45.4 hours. This counts direct garden actions including rack upkeep. Pumping, paid work and food processing are separate household tasks. Purchases and bills over that year rose from 3,847 to 4,153 zł. These results are specific to this seed and setup.

## Garden seminars

The guide adapts 15 Russian-language seminar handouts supplied by the project owner. The English cases summarise selected ideas. English topic labels support search. The original file numbers link each case to its handout. File 15 on berry bushes says seminar 16 inside. The guide omits advertising, medical claims, guaranteed yields and product recipes. The original Word documents stay outside the repository.

A simulated internet connection and laptop power are needed to cache the course for 15 minutes of study time. Reading a saved case takes 20 minutes. Each attempt takes five more. Every step uses the configured laptop energy. The player can browse all cards freely. Solving a case unlocks practice. The reader tries a case on a weekly evening with spare time, low fatigue and essential supplies. Older saves retain their original schedule unless the player starts the course manually.

Three cases change the reader’s field decisions immediately. All fifteen also lead to practical tasks. Harvest still depends on field conditions.

- **3 · Mulch.** One batch of finished compost and 15 minutes cover one bed. In this model the next weeding is seven days later and hot days lose one less moisture unit. A mulch layer lasts until harvest. This use of compost competes with soil improvement.
- **5 · Shelter.** When the covered bed would exceed the game’s heat threshold, the reader spends ten minutes lifting a cover. A cooler day may make that choice costly.
- **6 · Rotation.** The annual plan checks the preceding crop before planting. Where possible it selects another cleared bed to avoid repetition, including potatoes after tomatoes. It remembers one previous crop per bed. The ordinary growth calculation still decides the harvest.

## Hand-powered row tools

The [EarthWay seeder description](https://earthway.com/products/precision-garden-seeder) informs the plate choice and prepared seedbed requirement. [Illinois Extension on weeding](https://extension.illinois.edu/blogs/know-how-know-more/2015-05-21-my-tools-choice-weeding) describes wheel hoes for small weeds between rows. Prices, timings and jam probabilities are configurable game estimates. They have not been calibrated to a specific Polish supplier or measured plot.

The pair costs 1,200 zł plus a shopping trip and 45 minutes of assembly. The player can test a seed lot for five minutes. An unchecked plate has a seeded 15% chance of jamming on the first strip. A failed pass costs time and leaves the beans available for another attempt. The hoe works between straight seeded bean rows on dry days with recent weeds. The work includes hand finishing. Heavy rain or saturated soil limits tool use. Both hand options remain available. The model assumes the tools last throughout the comparison and omits blade replacement and depreciation.

### Comparison on Lublin-18

For this comparison, switch off practical skills and book study. One adult starts with 1,900 zł, the large garden preset, drip lines and rack purchases enabled. Replay 1,095 goal days. The third run buys the row tools before the first day. All results are simulated.

| Choice | Total harvest over three years | Garden hours in year three | Peak week in year three |
|---|---:|---:|---:|
| Keep cash, skip course | 980 kg | 525.5 | 44.5 h |
| Keep cash, study course | 1,049 kg | 525.8 | 44.4 h |
| Buy row tools, study course | 1,049 kg | 496.6 | 44.4 h |

The study run changed 31 planting sites and mulched 26 beds. Harvest includes produce that may later spoil. Garden time excludes study, pumping, paid work and processing. All three runs reached the four food targets in year three. Results depend on seed, weather, prior crops and equipment.

## Practical skills

After a solved seminar, the first eligible job opens a field note. One note stays open until reviewed. The next morning you can check it for five minutes or make a decision from memory. Each decision takes ten minutes. A mistake reveals the clue and leaves the review open. The reader tries a first impression and learns to inspect after a mistake. Reviews wait when the household lacks supplies or the reader is tired.

After two successful reviews of work done on separate days, subsequent jobs take 15% less active time, rounded to whole minutes with a one-minute minimum for tasks that take time. These are adjustable game assumptions. The same material, energy and growth requirements still apply. New households enable practice by default. Diaries saved before this feature keep the previous rules when replayed.

| Seminar | Task to practise |
|---|---|
| 1 · Natural gardening | Spread compost |
| 2 · Soil and compost | Start a compost batch |
| 3 · Weeds and mulch | Mulch a planted bed |
| 4 · Green manure | Clear old cover from a bed |
| 5 · Shelter and irrigation | Water by hand |
| 6 · Rotation | Sow beans by hand |
| 7 · Rose garden layout | Mark out a bed with room for access |
| 8 · Seedlings | Tend the lit spinach rack |
| 9 · Tomato supports | Build a frame |
| 10 · Peppers and aubergines | Handle tomato planting stock |
| 11 · Onions and garlic | Load a drying batch |
| 12 · Strawberry runners | Weed by hand |
| 13 · Potatoes | Plant potatoes |
| 14 · Fruit tree roots | Lift carrots or potatoes |
| 15 · Berry sites | Check soil texture |

Watering, rotation, rack and soil observations use the state of the job. Other details, such as how tangled roots were, are seeded notebook exercises. Several lessons transfer a technique to another crop. The simulation still has no separate rose, orchard or berry harvest.

With book study switched off and the same row tools, 1,900 zł and Lublin-18 seed as above, practice reduced third-year garden time from 496.6 to 450.2 hours and the peak week from 44.4 to 40.2 hours. Three-year harvest went from 1,049 to 1,050 kg. The reader mastered 11 tasks. Garden skills counts savings on all practised chores since arrival, including drying and construction. Fieldwork reports direct garden work and review time over the last 365 days. These totals cover different periods and activities.

## The Self-Sufficient Backyard

The full game uses the 48 existing field guide lessons and six additional exercises on mulch, rotation, irrigation, cold frames, seedlings and transplanting. The original PDF stays outside the game and repository. References point to the supplied edition. The diary adapts the ideas to the simulated property. The AI, modern equipment, numeric thresholds, practice reviews and time savings are game design choices.

Every third day the reader considers a 20-minute offline lesson, provided essentials are covered, fatigue is low and at least 50 minutes remain. A failed pump, wilt, harvest, covered crops and water needs can move a topic up the list. Read manually at any time with 20 minutes available. Old diaries replay with book automation disabled. New households can switch **Use The Self-Sufficient Backyard** off to reproduce the earlier rules.

| Book pages | Example in the diary |
|---|---|
| 35, 52–53 | Check the pump service record. Leave room for rain when the household already has its reserve. |
| 100, 128–129 | Inspect a wilting plant before guessing. Review moisture after hand watering. |
| 108–110, 113–114 | Choose a different preceding crop where possible and use available compost for mulch. |
| 119–125, 134 | Check trays and transplants. Lift covers when heat builds up. |
| 175–176, 181 | Check reach from paths and practise building supports. |
| 184–186 | Label a saved bean lot. The annual plan assumes suitable planting stock and charges one kilogram against harvest. |
| 217, 219–220, 254 | Practise drying, lifting roots and starting compost. |

All 15 practice tasks can start from the guide without downloading the online course. The two routes share progress. A completed related chore can mark a lesson once, including when the reader would have done that chore anyway. The count measures matches, not causation.

Over three years on Lublin-18 with the same 1,900 zł budget, row tools, drip lines and rack, the book-only reader read 54 lessons, matched 17 to chores and mastered 12 tasks. The simulated harvest was 1,055 kg and the busiest week in year three took 40.2 hours. Adding the online course produced the same figures on this seed.

## Mental load

A household can meet every food and energy target while the owner spends every evening thinking about the property. The diary tracks stress separately on a 0–5 scale. **What’s on my mind** shows the last 30 evenings and days at stress 3 or above since arrival. These are game assumptions, independent of health and the self-sufficiency score.

The household routine includes 40 configurable minutes for cooking, dishes and tidying when upkeep is enabled. These are outside the free-time budget. Washing, deep cleaning and other chosen tasks also use their actual action time.

Each 15 minutes of physical work adds 0.1 stress. Each outing adds 0.2. Consecutive jobs in the yard share one outing. A wrong answer, seeder jam, failed field remedy or lost tray adds 0.8 once the outcome is known. A break halves the day’s effort contribution. At least half of that day’s original effort carries into the next morning, except on a quiet day off. Time away also allows recovery. These values are adjustable game assumptions.

Fitness and tolerance change overnight on separate 0–100 scales. Fitness starts at 40 and tolerance at zero by default. An active day closes 1/56 of the gap to the fitness target and 1/28 of the gap to the tolerance target. The target follows average activity over the past seven days. A day qualifies for gains at 45 minutes and contributes at most 90 minutes. Half the routine housework counts, capped at 30% of the full target. Travel time does not count toward fitness. Higher fitness raises the tolerance target. Active days maintain existing gains even if the target is lower. Exhaustion or poor health pauses gains.

A week of light days preserves conditioning. Longer inactivity gradually reduces it, including days away. Evening leisure after physical work still aids recovery. Full tolerance reduces stress from physical work and trips by 35%. Mistakes and unmet needs keep their full impact. These rates model gameplay and can be changed in the household settings. The reader also budgets for fuel on short winter days when the supply is down to five similar nights.

The live reading includes today’s work. The chart records stress after the evening’s recovery and discoveries. Three other sources of pressure enter the evening calculation.

- Immediate worries include a stopped pump, shortages, unpaid bills, a promise due today or unexplained wilting. Each adds two points of pressure.
- Open jobs add one point per concern. A single weeding round across many beds counts once. A plan can set one nonurgent concern aside.
- Four different responsibilities in one day or three days on call without a break add two points once. A growing crop, the spinach rack or a stopped well pump keeps the owner on call. This approximates attention demands even if the player skips a day. Planning can ease the pressure of repeated checks for one night.

Two pressure points raise stress by one and four raise it by two. Even with little immediate pressure, three consecutive busy evenings can raise stress. A quiet evening requires no urgent worries, at most one pending concern and either a real break or an hour left without divided attention. It lowers stress by one. Reading fiction, watching a film or visiting resets the on-call streak and lowers stress by two on a quiet evening or one otherwise. Recovery and pressure can occur together.

At stress 3 or higher the reader postpones optional study and new improvement projects, and tries to leave time for a break. Essential chores and the annual food plan continue. The suggested manual action can also be a novel when urgent concerns are clear. The health line previews what happens if the player ends the day now.

Settings control whether to track mental load, the number of responsibilities, the free minutes and the number of busy evenings. Existing saves without these settings replay with mental load off.

## Protecting evenings

New households default to protecting evenings. A high score is useful only if the household can sustain the work. The index still measures local supply. It gives no extra points for resting. Use **Is the work worth it?** to compare the outcomes together.

The reader pauses optional upgrades for a need once local coverage reaches 95%. Optional projects also wait if fatigue or stress reaches 2, if fewer than five of the last seven evenings were quiet, or if the job would take the reserved evening time. When stress looks likely to rise, the reader can take a break before optional study. Ordinary food, water and heating actions still run. These rules apply to discretionary projects, not every chore. The threshold and evening reserve are configurable. Older saves retain their previous schedule.

The beds-only Protect evenings plan starts with a 60-bed limit and uses the shop for shortfalls. Select the full annual plan to replay the earlier 93-bed strategy. Both use the same menu and nutritional targets. The limit is an example chosen from trial runs, not a universal optimum or guaranteed level of coverage.

On Lublin-18 with 1,900 zł, row tools, drip lines and the spinach rack, the two policies produced these simulated results.

| Measure | Full plan | Protect evenings |
|---|---:|---:|
| Year-three local food coverage | 100% | 95% |
| Year-three garden hours | 450.3 | 308.5 |
| Peak week in year three | 40.2 h | 30.1 h |
| Year-three purchases and bills | 4,207 zł | 3,079 zł |
| Quiet evenings over three years | 893 | 1,071 |
| High-stress days over three years | 7 | 0 |
| Recorded leisure over three years | 153 h | 250 h |

Both the plot limit and the reading policy change in this comparison. Recorded leisure includes films and novels. Unscheduled minutes and time with neighbours are separate.

## Leaving the property

Pause playback and open **Plan a break or repeat chores**. Check a three-, seven- or fourteen-day trip. The check uses current planting dates, commitments and pantry expiries. It costs no time and cannot predict the weather. Use **Prepare before leaving** to do ordinary tasks at their normal cost, then check again. Choose **Leave** to advance the diary.

Everyone travels together by default. The household pays for a mixed food basket per person per week before departure. Meals and water are external and earn no home coverage. Travel, lodging and off-site utilities have no separate price. Each night away counts as a quiet evening and relieves one point each of stress and fatigue. The model assumes a restful trip. That legacy choice remains unchanged, including the helper being absent for the whole trip.

When there are two residents, **Check a trip alone** sends only the diarist. The diarist pays for a one-person travel basket; the helper stays home. At-home meals, water and heat are charged to the stores separately from travel meals and travel cash. The helper is still a resident: they eat, drink, use the toilet and need the house heated while the diarist is away. Each night away still counts as a quiet evening for the diarist.

While everyone is away, nobody pumps, washes, waters by hand, heats the house or picks crops. Rain, solar charging, the automatic valve, food expiry, bills and missed promises still count. The valve needs power and water above the household reserve. Movable drip lines require a person. Cold nights reduce heating coverage but do not harm absent residents. The model omits freezing damage to the building and pipes. A helper who is at home takes one unblocked harvest action and one unblocked hand-water check on each available day, up to their daily minutes. These are existing actions, so tools, water reserve and knowledge prerequisites apply. A completion has one owner. The helper cannot work while absent, cannot spend the same minutes twice, and cover changes neither a neighbour's debt nor a promise. A missed harvest remains possible.

The return entry shows losses, ready crops and a suggested job. **Daily record** keeps events from the trip, helper work included. Growth loss adds up across beds. For instance, four beds stalled for two days each lose eight growing days. This measures delayed growth separately from kilograms left unpicked. After an alone trip the entry also reports the helper's at-home consumption and a seven-day check: peak work for each worker and combined, rest, food per person, total cash and whether cooperation actually freed time.

### Watering during a break

Choose **Prepare before leaving** after a trip check. Each task uses normal time and materials and updates the check. Study the mulch lesson from *The Self-Sufficient Backyard* (p. 114), clear weeds and use one finished compost batch per bed. In the game mulch delays the next weeding and slows drying on hot days.

The optional gravity kit costs 320 zł and takes 90 minutes to fit. Its outlets stay on the first four growing beds until moved. Transfer water from the house tank while leaving one day's household allowance. Each dry connected bed can receive a 10 L dose before the powered valve runs. Exposed beds skip watering in rain. The 160 L reservoir needs manual refilling. After 16 doses the filter clogs. Cleaning takes 15 minutes and 5 L from the reservoir. Check **House, pantry & beds** for remaining water and doses.

These adjustable game assumptions represent a low-pressure system with moisture-sensitive outlets. The simulation omits elevation, pressure variation, leaks and uneven flow. The kit cannot irrigate open rows.

In a 14-day Lublin-18 trip starting on day 800, all 16 beds already had mulch. The comparison used the same paid work before both trips. Fitting and filling the kit reduced dry bed-days from 48 to 36. Four beds used 40 L and 120 L stayed in the reservoir. A dry bed-day means one growing bed had no moisture for one simulated day. Weeds and wilting still cost 80.5 growing days across beds in both runs.

## Orchard

Both open-row plans offer fruit as an option. The one-resident plan uses 32 m² and 130 zł. Two residents get a second tree for a total of 52 m² and 200 zł. Autopilot buys nursery stock in April or October if room and money remain after reserving funds for food and bills. Custom households can change names, areas, mature yields and prices.

- Currants first ripen in July of the following year. Apples first ripen in September two calendar years after planting.
- Prune in February or March. The game reduces unpruned yields by 30%. Study the fruit tree or berry seminar to save 15 minutes when planting the corresponding crop.
- First harvests start at half the mature yield and reach full production two harvests later. Dry spells longer than five days from April to the harvest month reduce yields. The model assumes suitable pollination and survival through winter.
- The household eats one 200 g serving per person per day from a separate fruit bowl. Picking takes time. Fruit left on plants at month end or left too long in the bowl counts as waste. There is no fruit preservation yet.
- Only eaten fruit adds to nutrition. A serving contributes an illustrative 100 kcal and 1 g of protein. It does not replace a staple portion or count toward the vegetable target.

Before the soil update, with weekly pacing on Lublin-18, one resident ate 54 servings over three years and lost none. Year-three gardening took 173.1 hours compared with 168.5 without the orchard. Peak work stayed at 17.4 hours. Two residents ate 76 servings over three years and lost none. Over five years the respective households lost 12 and 24 servings as harvests increased. The game uses scenario estimates throughout.

## Soil and compost

Use **Garden plans → Open rows → See year ten**. Toggle **Rotate rows and compost residues** to change what autopilot does. The land still depletes with the option off. Manual actions are under **Choose another task → Open rows**. **Write a status entry → Soil and compost** shows fertility, repeated crops and available compost.

1. Before sowing, move the three crop blocks along a fixed map. The rotation lesson reduces planning from 25 to 10 minutes. With 391 m² of beans on 510 m², at least 272 m² must grow beans again after a fully planted year.
2. Each square metre starts at 100 fertility. Harvest or expiry removes 3 points for beans, 10 for sunflower or 12 for potatoes, down to 40. Planting the same crop the following year takes another 6 points off that season's yield factor. Each section uses its mean factor. Whole kilograms enter the pantry. Remainders combine within each crop and season.
3. Collecting a harvest saves residues in proportion to growth. Every 20 m² equivalent makes one batch. A pile holds up to eight batches and needs 21 days at or above 5 °C. Unpiled material expires on 1 April. The separate kitchen pile continues to process scraps.
4. Spend one finished batch to restore up to 16 points on up to 50 m² of the poorest unoccupied ground at 90 or below. Autopilot reserves a batch per planned bed first. Manual spreading can use that reserve.

### Lublin-18 after 3,650 days

Earlier open-row configuration: both runs include fruit and the 20-hour weekly target with extra seasonal events off, with the older compact setup rather than current setup-panel defaults. Current runs are in [Household calibration](#household-calibration). Figures cover the last 365 days except fertility, which is measured at the end.

| Residents | Automatic row care | Food | Row fertility | Garden hours |
|---|---|---:|---:|---:|
| 1 | On | 89% | 96 | 176.8 |
| 1 | Off | 59% | 63 | 175.5 |
| 2 | On | 87% | 91 | 331.8 |
| 2 | Off | 41% | 63 | 325.5 |

This comparison combines rotation, compost production and spreading. Beds also draw from the shared stock. The game uses a fertility score and abstract compost batches. It does not model soil tests, individual nutrients or actual compost mass. The starting stock of 192 batches can mask shortages for several years.

## Seasonal risks

New households started in the diary use a 40% annual chance for each of four events. These are independent game settings. They have no calibration to historical Polish weather. Use **No extra seasonal events** to reproduce the earlier garden comparisons. Older saves and practice scenarios retain their original daily weather.

- **May frost.** The temperature in the diary is the daytime value. A separate overnight frost can damage established uncovered crops, open rows and orchard blossom. A frame with a cover protects a bed but also excludes rain.
- **June outbreak.** Eligible beds can develop a patch of wilting. It can spread to an adjacent growing bed every second untreated day. Check roots and leaves to distinguish causes. The event needs field risks enabled, eligible plants and no other active case.
- **July drought.** A hot spell lasts 12–18 days without rain. **Open rows** offers one emergency watering per day when a section dries out. A 50 m² section costs 250 L from the tank and 60 minutes. Autopilot reserves water for the household and dry beds first and checks the weekly labour target. No one does this on a trip.
- **August downpour.** Four to seven wet days muddy roads and pause open-row growth. Ripe beans left outside lose 6% of remaining yield per wet day. Autopilot can override the weekly work target to bring them in.

A reading page ends at the onset of severe weather. Pause playback to intervene. **Village & weather** records exposure since arrival. The game counts each affected bed each frost night, so the same bed can appear more than once.

### Lublin-18 after 3,650 days with seasonal risks

Earlier open-row configuration: open rows, fruit, automatic soil care and a 20-hour weekly target, with the older compact setup rather than current setup-panel defaults. Current runs are in [Household calibration](#household-calibration). Food coverage and peak gardening hours refer to the final 365 days.

| Annual chance per type | Food, one resident | Peak week | Food, two residents | Peak week |
|---|---:|---:|---:|---:|
| 0% | 89% | 18.0 h | 87% | 30.2 h |
| 40% | 75% | 18.0 h | 75% | 38.1 h |
| 100% | 66% | 18.0 h | 60% | 38.8 h |

The 40% runs experienced five frost nights, 85 drought days and 14 days of heavy rain across ten years. All six households could buy enough to avoid recorded food shortages. A single seed cannot establish the typical outcome across properties.

### Household services

New household diaries enable upkeep. Older saves, practice scenarios and the simplified plan keep the previous resource model. In the notebook, write a Household services entry to review costs and remaining capacity.

The well scenario is seeded or selected. A test can reveal metals. Treatment needs verification, cartridges run out and a new bore can fail. A 20 L drinking-water purchase costs USD 10 converted at the configured rate. Rain and utility supplies cannot fill a drinking deficit.

The model assumes an existing greywater area within the house allocation. Washing and cleaning use it. The sealed toilet tank needs a pump-out truck, normally every 30 days. A composting toilet redirects the daily utility allowance to cleaning and requires separate container service. Old tank contents remain until collected.

Heat demand depends on cold and insulation. Equipment ages, live mains can damage connected equipment and outages interrupt grid use. Pantry pests and yard intrusions can cost food and materials. These are scenario assumptions for play, not engineering or water safety specifications.

## Household calibration

These are current setup-panel defaults, not bare `begin()`. New households start with `seasonChance 40`, `microgreens: true`, `autoProjects: true` and `upkeep: true`. Compact plans use `compactGarden(n)` plus those four switches, `wellCase 0`, `soilCare: true`, `gardenHours: 20` and `smartGarden: false`, on seed `Lublin-18`. New-household runs use both `Lublin-17` and `Lublin-18`.

`npm run calibrate` records the git revision, Node version, resolved settings, seed, action path and horizon; `--json` prints the full resolved configuration. This run was made at revision `e8f1cf3`; Node `v24.22.3`. The new-household path is `book:goalDay` × days. Compact paths add `status:growing` before the days and `status:balance` after them. `npm run calibrate` reruns the exact recorded scenarios. These are comparisons within the simulation, not guarantees for real land.

The earlier table was recorded at revision `08b11cd` before the household, money and food stages merged. The merged candidate moved year 1 Lublin-18 water 83→76%, power 71→65%, year 3 Lublin-18 repair spend 325→605 zł, compact 2 high-stress days 14→11, and the decade compact run's high-stress days 9→34. Compact 1's home food (76%) and peak garden (18.6 h) are unchanged. The current table below is authoritative.

| Run | Seed | Days | Food home kg | Food home target | Food all target | Water | Power | Cold | Bills zł | Arrears zł | Repair zł |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Arrival 14 d | Lublin-17 | 14 | 0% | 0% | 24% | 58% | 0% | 0 | 65 | 0 | 150 |
| Arrival 14 d | Lublin-18 | 14 | 0% | 0% | 24% | 23% | 0% | 0 | 65 | 0 | 150 |
| Year 1 | Lublin-17 | 365 | 3% | 3% | 91% | 98% | 73% | 0 | 780 | 0 | 175 |
| Year 1 | Lublin-18 | 365 | 3% | 3% | 93% | 76% | 65% | 0 | 780 | 0 | 150 |
| Year 3 | Lublin-17 | 1095 | 6% | 6% | 90% | 100% | 10% | 6 | 2340 | 0 | 350 |
| Year 3 | Lublin-18 | 1095 | 5% | 5% | 92% | 34% | 6% | 7 | 2340 | 0 | 605 |
| Compact 1 | Lublin-18 | 1095 | 76% | 76% | 91% | 81% | 100% | 0 | 2340 | 0 | 125 |
| Compact 1, soil care off | Lublin-18 | 1095 | 75% | 75% | 93% | 81% | 100% | 0 | 2340 | 0 | 125 |
| Compact 2 | Lublin-18 | 1095 | 77% | 77% | 92% | 92% | 100% | 0 | 2340 | 0 | 200 |
| Adverse, compact 1 | Lublin-17 | 365 | 0% | 0% | 18% | 27% | 100% | 72 | 780 | 324 | 0 |
| Adverse, compact 1 | Lublin-18 | 365 | 0% | 0% | 22% | 30% | 100% | 75 | 780 | 195 | 0 |
| Year 10 | Lublin-18 | 3650 | 75% | 75% | 88% | 99% | 100% | 0 | 7800 | 0 | 550 |

Food home kg is the homegrown share eaten; targets are the four-nutrient coverage from home and from all sources over the available window (the last 365 days for longer runs). Bills and repair spend are cumulative. Repair spend combines heater service and breakdowns, battery replacements, voltage guards and spare purchases. Arrears are at the end of the run.

| Run | Seed | Peak garden h | Leisure h | Quiet nights | Stress | High-stress days | Max stress | Tolerance | No-work days |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Arrival 14 d | Lublin-17 | 8.9 | 5 | 13 | 0.7 | 0 | 2.3 | 20 | 0 |
| Arrival 14 d | Lublin-18 | 8.6 | 5 | 12 | 0.9 | 0 | 2.2 | 23 | 0 |
| Year 1 | Lublin-17 | 8.9 | 95 | 346 | 0.4 | 0 | 2.7 | 69 | 0 |
| Year 1 | Lublin-18 | 8.6 | 104 | 329 | 0.2 | 7 | 5 | 75 | 1 |
| Year 3 | Lublin-17 | 10.0 | 285 | 1036 | 0.3 | 4 | 3.6 | 83 | 3 |
| Year 3 | Lublin-18 | 10.1 | 323 | 1000 | 0.2 | 18 | 5 | 84 | 3 |
| Compact 1 | Lublin-18 | 18.6 | 274 | 1058 | 0.1 | 7 | 5 | 93 | 0 |
| Compact 1, soil care off | Lublin-18 | 17.8 | 273 | 1058 | 0.1 | 5 | 3.5 | 94 | 3 |
| Compact 2 | Lublin-18 | 35.1 | 341 | 1062 | 0.3 | 11 | 4.9 | 99 | 0 |
| Adverse, compact 1 | Lublin-17 | 9.3 | 157 | 27 | 5 | 329 | 5 | 18 | 44 |
| Adverse, compact 1 | Lublin-18 | 9.9 | 168 | 0 | 5 | 363 | 5 | 23 | 73 |
| Year 10 | Lublin-18 | 18.4 | 1007 | 3505 | 0.1 | 34 | 5 | 98 | 1 |

Peak garden hours is the largest seven-day sum of field minutes. Leisure is cumulative; quiet nights and high-stress days are since arrival. No-work days are days on which recorded work minutes did not rise; this separates them from days with gardening, and it excludes study and leisure actions, but not the 15-minute planning action.

**Wilting fix.** The earlier reader only hauled water when the tank was below the day's immediate use. With a wilt caused by a dry crust, a failed pump and a small tank, the soak action needed more water than that threshold, so the reader repeated the problem for weeks. The fix hauls water until the soak dose is covered, then treats. On the branch where it was made, same-settings compact 1 on Lublin-18, 3-year run moved no-work days 2→0, days at maximum stress 40→0, maximum stress 5→3.7, high-stress days 52→6, food home 72→76%, peak garden 17.3→18.6 h. After the later household, money and food stages merged, the candidate at e8f1cf3 has 0 no-work days, one day at stress 5, maximum stress 5, 7 high-stress days, 76% home food and 18.6 h/week peak. The causal regression is in [fieldwork tests](tests/fieldwork.test.js); it still charges the water, trip and treatment time and leaves a failed pump unresolved.

**Unpriced backup heat.** In the new-household Lublin-18 run the heater first stopped on day 959. The reader used 76 nights of electric backup, drawing about 171 kWh from the mains, and repaired it on day 1056 for 280 zł; the run ends with 7 cold nights. Backup has no use-based charge beyond the fixed bill, so the 280 zł repair can still be postponed while backup is available. That is a misleading incentive, not a solved bug. Pricing power would be an invented tariff; it remains a disclosed limitation for [stage 13.3](plan/13-world.md#133-publish-the-limits-of-the-model) and later calibration. The 3,650-day compact run kept its solar supply and had no cold nights.

**Sensitivity.** One changed assumption, automatic soil care off, moved compact 1 home food 76→75%, all-source food 91→93%, no-work days 0→3 and peak gardening 18.6→17.8 h. The small food effect is why the 80% miss is recorded rather than corrected by a single setting.

**Targets that are missed in the current defaults.** Compact 1 and 2 reach 76–77% home food, below the 80% food goal; compact 2 peaks at 35.1 h/week against the visible 20 h/week target, with 11 high-stress days; compact 1 has 7 high-stress days and reaches maximum stress 5. The earlier runs without all current switches reached higher food shares and are not the current panel configuration. The 20 h label is effectively a one-worker budget; the model's note already says one person does all the work.

**Adverse case.** With 150 minutes, a failed well, no bore fallback, 60% outage chance and 75% signal loss, the compact-1 household holds stress at 5 for 329 of 365 days on Lublin-17 and 363 of 365 on Lublin-18, with 44/73 no-work days, 72/75 cold nights, 18–22% all-source nutrition and 195–324 zł arrears. This is the intended punishing corner, not a single stuck action; no fix was made. The 3,650-day compact run has one no-work day and no arrears, so the all-year household is not persistently at maximum stress.

Evidence: [calibration script](../scripts/calibrate.js), [calibration tests](../scripts/tests/calibration.test.js), [fieldwork tests](tests/fieldwork.test.js). Run `npm run calibrate` for the full current table. These comparisons describe modeled plans and cannot promise a real harvest, income or saving.

## Evidence provenance

The numbers below are the practical coefficients most likely to be read as advice. Settings and formulas stay in TypeScript; `npm run generate` writes the numeric bindings and `npm run check` tests the need map and bounds.

| Group | Representative values and units | Kind | Basis and uncertainty |
| --- | --- | --- | --- |
| Crop yields | bed plan 2/3/18/22 kg per bed; open rows 2.2 kg potatoes, 0.25 kg beans or 0.15 kg sunflower kernels per m² per season | invented / derived | Bed plan is derived from annual targets with 12% loss. Open-row yields are game estimates. No local plot has been measured. |
| Crop timing | beds 90 d base plus crop offsets (potato 90, bean 78, carrot 95, tomato 105, sunflower 110 d); open rows 105/100/125 d; tray 10 d; rack 35 d | invented | Season and labour bounds in settings and crops. Not calibrated to a Lublin growing season. |
| Heat demand | `ceil((10 - T)/6)` bundles, with house/insulation adjustments; 1,500 Wh backup per bundle; heater life 240 cold nights; warning 5; repair 280 zł | derived / invented | Formula in `needs/catalog.ts`. Temperature is seeded weather and the coefficients are game assumptions. |
| Water | 8 L/person/day; wash 12 L; pump 50 L/run; tank 120 L; bed 10 L; filter 3,000 L | invented | No measured household use, well yield or rainfall capture. |
| Power | 100 Wh pump; 20 Wh valve; 30 Wh laptop; 1,200 Wh/kg drying; 960 Wh/day rack; 400 Wh battery; 150 Wh solar panel | invented | Device duty-cycle assumptions. No measured load or panel output. |
| Recurring costs | 65 zł/month bill; 120 zł pump-out; 35 zł per ten fuel bundles; 2 zł jar; 90 zł cartridge; 280 zł heater repair | invented | Not tied to a Polish tariff, supplier or date. |
| Activity thresholds | 90 min/day activity; 7 light days; 28/56-day adjustments; 0.1 stress per 15 min; 0.2 per outing; 0.8 per error; 4 responsibilities; 60 min quiet; 3 busy evenings | invented | Game thresholds, not measured fatigue or stress. |
| Repair intervals | 25 pump runs; 240 cold nights; 40 voltage swings; 14 valve runs; 16 gravity doses; 180 drip passes; 3,000 L filter | invented | Wear counters are game rules, not manufacturer intervals. |
| Nutrition targets | 2,000 kcal, 50 g protein, 70 g fat and 400 g vegetables per person/day | sourced | EU adult reference intakes and the WHO produce guideline; sunflower composition from USDA. Other crop composition uses game estimates. |
| Exchange | 400 groszy per USD; 20 L drinking water for USD 10 | derived | Rounded configured rate, not a live exchange rate. |

**Measured:** no local Lublin coefficient has been measured for this build. The simulation measures its own state and coverage; those observations do not validate real yields, costs, health or labour. The only sourced practical figures are the nutrition references above.

## Limits and unattainable targets

- **80% food goal.** Current setup-panel defaults reach 76–77% homegrown food in the compact one- and two-person plans, below the visible 80% goal. The earlier compact setup reached about 86% but uses different switches. Reproduce with [calibration](#household-calibration).
- **20 h/week goal.** The compact two-person plan peaks at 35.1 h/week with 11 high-stress days. The model assumes one worker, so the visible weekly target is effectively a one-worker budget. The same default cannot keep two residents within 20 h/week. Reproduce with [calibration](#household-calibration).
- **Backup heat.** A new-household Lublin-18 run has a heater break on day 959, uses 76 backup nights and about 171 kWh from the mains, and repairs it on day 1056 for 280 zł; the run ends with 7 cold nights. There is no electricity usage price, so the model can postpone the 280 zł repair while backup is available. Adding a tariff would add an invented cost coefficient; this remains unresolved.
- **No local validation.** Eastern Poland near Lublin is a provisional setting. Soil, weather, yields, prices, wear and stress thresholds are synthetic; no local trial, supplier quote or household measurement supports the point values. Use the reproducible comparisons as model evidence, not a guaranteed outcome.

The full current table, the wilting fix and the adverse run are in [Household calibration](#household-calibration). The script records revision, Node, settings and path; the test checks the recorded UI switches and metrics.
