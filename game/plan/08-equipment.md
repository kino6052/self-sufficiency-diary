# 08 Equipment that earns its keep

## 08.1 Show what the heater cost me

**Outcome** · After a cold night I can distinguish preventive service from a breakdown and see the time and money each consumed.

**Start** · `simulation/household.ts` → `homeState`, `heat:repair`, `householdLines`. Check `engine.ts` → `perform` and `day.ts` → heater wear. Reuse the cold-night fixture in `tests/household.test.js`. Paths here and below are relative to `game/src` for source, `game` for tests.

- Establish the accounting boundary
  - [ ] Run `node --test game/tests/household.test.js`. Record how `home.repairs`, `home.spent` and `totals.spent` currently change. Keep the existing totals compatible.
  - [ ] Add a failing test with two independent copies on day 260. Set `heatLeft` to 1 in one and 0 in the other. Override `heatService` and `heatRepair` with distinct amounts. One `heat:repair` should produce different service histories.
- Implement the smallest observable change
  - Record a successful action
    - [ ] Classify the visit using wear **before** the reset. Count preventive and breakdown visits separately, including actual minutes and zł. Use the charged action values so skill discounts survive.
    - [ ] Assert cash falls once, work minutes rise once, the new subtotals reconcile, and remaining life resets. No second charge for the report. Avoid a second wear simulation.
  - Expose the result
    - [ ] Add one short line to `status:services` when there is history. Use the resident’s language. Keep daily receipts available. No new menu.
- Prove it
  - [ ] Test no signal, insufficient cash, a fully serviced heater and `heat:backup`. None should create a heater service record. A blocked step leaves the original state unchanged.
  - [ ] Exercise a reachable cold night through ordinary steps and save/reload. A directly edited day is only a unit fixture. Verify the report offline under **Write a status entry → Household services**. Run `node --test game/tests/{household,entries}.test.js`.

Proof pending

## 08.2 Decide whether to service before winter

**Outcome** · I see why the reader chose service, temporary backup or a delay. Depends on 08.1.

**Start** · `simulation/household.ts` → `tendHome` already books early at five nights. See `projects.ts`, `variety.ts` → `cashReserve`, `book.ts` and `tests/autoProjects.test.js`.

- Compare two winters
  - [ ] Use one seed and starting inventory. Vary only cash or the warning threshold. Cover imminent cold, warm weather, unavailable service and a powerless backup.
  - [ ] Move the warning and discretionary cash assumptions into typed settings. Preserve old decisions when replaying old saves. Document what the resident knows about tomorrow.
- Make the choice
  - [ ] Protect food, water and bills before optional early service. Keep tonight’s emergency branch reachable. Reuse legal actions and their actual signal, energy and time constraints.
  - [ ] Capture one reason and the realized outcome in the page. A failed booking must leave a fallback, never a fictional repair.
- Verify
  - [ ] Compare 30 days of visits, cost, work, backup electricity and cold nights. Check manual and reader actions against the same starting state and reload the mid-winter save. Run `household`, `autoProjects` and `winter` tests.

Proof pending

## 08.3 Trace battery wear and replacement

**Outcome** · I can tell whether voltage protection and replacement helped keep the lights on.

**Start** · `simulation/household.ts` → `power:guard`, `power:replace`, `closeHome`. Check `reserves.ts` → `capacity` and `independence.ts` → `power`, `recharge`. Use `household` and `independence` tests.

- Account for wear
  - [ ] Force a surge with protection, without it and off-grid. Separate damage from calendar ageing. Test a guard using its final protected event.
  - [ ] Record actual protection and replacement money, minutes and dates. Reconcile remaining Wh and local provenance when capacity drops and when an empty replacement arrives.
- Complete the choice
  - [ ] Compare replacing now with waiting for savings. Include a competing bill and a power-dependent household task. Explain the decision under services, including what is still unavailable.
  - [ ] Verify a year boundary and reloading before a surge. No free charge, duplicated purchases, or removal of all outage risk just because a panel exists.

Proof pending

## 08.4 Make maintenance understandable across devices

**Outcome** · I can pick one repair and know what I give up.

**Start** · `simulation/status.ts`, `maintenance.ts`, `supplies.ts`, `gardenTech.ts` and `projects.ts`. Use `maintenance`, `supplies`, `dripWear` and `autoProjects` tests.

- Reconcile actual service records
  - [ ] Inspect existing pump minutes, borrowed parts and drip costs. Fill only demonstrated reporting gaps. Separate stock consumed from purchases and estimates of time saved.
  - [ ] Present the most urgent issue first, its next feasible action and the cost of waiting. Keep details in existing equipment and household entries.
- Test competing failures
  - [ ] Trigger a stopped pump, due hose and cold night with one spare and limited cash. Compare choosing manually, using the reader and going away. Document any residual shortage.
  - [ ] Show a simpler fallback winning when repairs cost more time than they save. Confirm annual totals, no invisible labour, no duplicated payment and identical replay. Link the stage evidence in `SIMULATION.md`.

Proof pending
