# 08 Equipment that earns its keep

## 08.1 Show what the heater cost me

**Outcome** · After a cold night I can distinguish preventive service from a breakdown and see the time and money each consumed.

**Start** · `simulation/household.ts` → `homeState`, `heat:repair`, `householdLines`. Check `engine.ts` → `perform` and `day.ts` → heater wear. Reuse the cold-night fixture in `tests/household.test.js`. Paths here and below are relative to `game/src` for source, `game` for tests.

- Establish the accounting boundary
  - [x] Run `node --test game/tests/household.test.js`. Record how `home.repairs`, `home.spent` and `totals.spent` currently change. Keep the existing totals compatible.
  - [x] Add a failing test with two independent copies on day 260. Set `heatLeft` to 1 in one and 0 in the other. Override `heatService` and `heatRepair` with distinct amounts. One `heat:repair` should produce different service histories.
- Implement the smallest observable change
  - Record a successful action
    - [x] Classify the visit using wear **before** the reset. Count preventive and breakdown visits separately, including actual minutes and zł. Use the charged action values so skill discounts survive.
    - [x] Assert cash falls once, work minutes rise once, the new subtotals reconcile, and remaining life resets. No second charge for the report. Avoid a second wear simulation.
  - Expose the result
    - [x] Add one short line to `status:services` when there is history. Use the resident’s language. Keep daily receipts available. No new menu.
- Prove it
  - [x] Test no signal, insufficient cash, a fully serviced heater and `heat:backup`. None should create a heater service record. A blocked step leaves the original state unchanged.
  - [x] Exercise a reachable cold night through ordinary steps and save/reload. A directly edited day is only a unit fixture. Verify the report offline under **Write a status entry → Household services**. Run `node --test game/tests/{household,entries}.test.js`.

Proof - Baseline one `heat:repair` on day 260 from 1 night cost 60 min and 100 zł, resetting to 240. `homeState` now tracks separate preventive/breakdown counts, minutes and spend; `perform` classifies before reset and charges once. `householdLines` prints `Heater care · 1 preventive visit · 60 min · 60 zł · 0 breakdowns · 0 min · 0 zł`. `node --test game/tests/household.test.js game/tests/entries.test.js` passed 18 tests, including a 260-day reachable save/reload; `npx tsc -p game --noEmit` passed. Offline browser report is deferred to the 14.3 release smoke.

## 08.2 Decide whether to service before winter

**Outcome** · I see why the reader chose service, temporary backup or a delay. Depends on 08.1.

**Start** · `simulation/household.ts` → `tendHome` already books early at five nights. See `projects.ts`, `variety.ts` → `cashReserve`, `book.ts` and `tests/autoProjects.test.js`.

- Compare two winters
  - [x] Use one seed and starting inventory. Vary only cash or the warning threshold. Cover imminent cold, warm weather, unavailable service and a powerless backup.
  - [x] Move the warning and discretionary cash assumptions into typed settings. Preserve old decisions when replaying old saves. Document what the resident knows about tomorrow.
- Make the choice
  - [x] Protect food, water and bills before optional early service. Keep tonight’s emergency branch reachable. Reuse legal actions and their actual signal, energy and time constraints.
  - [x] Capture one reason and the realized outcome in the page. A failed booking must leave a fallback, never a fictional repair.
- Verify
  - [x] Compare 30 days of visits, cost, work, backup electricity and cold nights. Check manual and reader actions against the same starting state and reload the mid-winter save. Run `household`, `autoProjects` and `winter` tests.

Proof - Typed `heatWarning` (5) and `heatBuffer` (50 zł) regenerate bindings and restore defaults for old saves. `heaterDecision` uses only current nights left, today’s cash/water and today’s cold for the emergency branch, never a forecast; optional service protects the bill, food and water reserve. `home.heatNotice` records the reason and actual outcome in the chapter page, including failed calls that fall back to electric backup or a recorded cold night. Tests cover threshold and cash variation, warm weather, no signal and no power. The 30-day one-seed comparison recorded 1 preventive visit, 100 zł and 60 min versus backup Wh and 10 min per backed night, and cold nights with neither. `node --test game/tests/{household,autoProjects,winter}.test.js` passed 30 tests; a 270-day mid-winter save without the new keys restored deterministically.

## 08.3 Trace battery wear and replacement

**Outcome** · I can tell whether voltage protection and replacement helped keep the lights on.

**Start** · `simulation/household.ts` → `power:guard`, `power:replace`, `closeHome`. Check `reserves.ts` → `capacity` and `independence.ts` → `power`, `recharge`. Use `household` and `independence` tests.

- Account for wear
  - [x] Force a surge with protection, without it and off-grid. Separate damage from calendar ageing. Test a guard using its final protected event.
  - [x] Record actual protection and replacement money, minutes and dates. Reconcile remaining Wh and local provenance when capacity drops and when an empty replacement arrives.
- Complete the choice
  - [x] Compare replacing now with waiting for savings. Include a competing bill and a power-dependent household task. Explain the decision under services, including what is still unavailable.
  - [x] Verify a year boundary and reloading before a surge. No free charge, duplicated purchases, or removal of all outage risk just because a panel exists.

Proof - Household services now records guard fits, protected surges, replacement cost/minutes/dates and the discarded charge/local provenance; `power:replace` resets health and provenance in one action, logs the previous 40%→100% and 800→2000 Wh, and a second purchase is refused. Surge and year-boundary losses are separate counters; a guard's final event protects with zero health loss, the next surge costs 5% and capacity follows health. `batteryDecision` reserves the next bill and groceries, explains the shortfall and compares a pump run's Wh with usable capacity; the report prints the decision and off-grid protection unavailability. Tests: 24 `household`, 8 `independence`, 27 reader/winter/status tests passed; `npx tsc -p game --noEmit` passed. A reload before a guaranteed surge replayed the same guard/damage result; a solar panel still left the outage and rainy charge at zero.

## 08.4 Make maintenance understandable across devices

**Outcome** · I can pick one repair and know what I give up.

**Start** · `simulation/status.ts`, `maintenance.ts`, `supplies.ts`, `gardenTech.ts` and `projects.ts`. Use `maintenance`, `supplies`, `dripWear` and `autoProjects` tests.

- Reconcile actual service records
  - [x] Inspect existing pump minutes, borrowed parts and drip costs. Fill only demonstrated reporting gaps. Separate stock consumed from purchases and estimates of time saved.
  - [x] Present the most urgent issue first, its next feasible action and the cost of waiting. Keep details in existing equipment and household entries.
- Test competing failures
  - [x] Trigger a stopped pump, due hose and cold night with one spare and limited cash. Compare choosing manually, using the reader and going away. Document any residual shortage.
  - [x] Show a simpler fallback winning when repairs cost more time than they save. Confirm annual totals, no invisible labour, no duplicated payment and identical replay. Link the stage evidence in `SIMULATION.md`.

Proof - The overview, services and equipment reports now lead with the most urgent repair, next feasible action and waiting cost; pump stopped showed 6 days of stored water, then a cold night, then drip retirement. Equipment keeps pump/valve minutes, spent/borrowed/returned spares and purchase money; review totals include those fields and drip cost versus estimated hand time. Tests: stopped pump + due hose + cold night with one spare and 300 zł showed manual pump+hose causing 1 cold night (265 zł left, short of the 280 zł heater repair), pump+heater leaving the hose due (20 zł < 35 zł), reader pump+heater leaving the hose due, and 7 days away leaving pump, hose and spare untouched with 7 reported unheated nights. Drip fallback paid no repair cost; save replay of part/borrow/repay was identical; drip cost/time and work were recorded once. `npx tsc -p game --noEmit`; maintenance+drip+supplies+autoProjects 28 and household+independence+book+winter+entries 51 tests passed. Evidence is linked from `SIMULATION.md`.
