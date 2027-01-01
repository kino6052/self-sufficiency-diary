# 13 Test the world and its assumptions

## 13.1 Make two properties feel meaningfully different

**Outcome** · The same plan has different consequences for understandable reasons on different land.

**Start** · `shared/world/generate.ts`, `shared/world/map.ts`, `simulation/state.ts` → `weather`, `severe.ts` and `field.ts`. Use `home`, `severe` and `fieldwork` tests.

- Establish determinism
  - [x] Select two existing seeds with distinct observed soil, access, weather or water constraints. Repeat the same seed and actions. Compare state and weather through a year boundary.
  - [x] Change the player and neighbour names. Outcomes must stay the same. Opening a report or adding an independent event stream must not shift weather draws.
- Show consequences
  - [x] Trace one soil or rainfall difference into water use and crop growth, and one access difference into a delayed service or purchase. Repair missing links only where player decisions change.
  - [x] Let the world entry explain observations with one small drawing or short line. Check that diagnosis, advice and tooltips never reveal hidden quality or future outcomes before a check.

Proof - `Lublin-17`/`Lublin-18` show different loam/clay samples, 50/48 min trips and weather; a 366-day plan kept state and weather distinct, replay matched, and more than 300 days differed. Renaming player/neighbour kept 20-day totals identical; `status:world` and `forecast` left daily weather unchanged. Dry sand took 70 L vs clay 50 L for the same crop; heavy rain cut clay harvest 4→0 kg; Cottage's 96 min trip held a spare one day while Lublin-18's 48 min trip delivered. The world entry shows 0/2 beds checked and no quality; after a check it shows the sample. `node --test game/tests/home.test.js game/tests/severe.test.js game/tests/fieldwork.test.js` 26 passed; `npx tsc -p game --noEmit` and `npm run build:game` passed.

## 13.2 Calibrate whole households

**Outcome** · The team knows where the game is easy, punishing or misleading and can reproduce each finding.

**Start** · `simulation/state.ts` → `begin`, `engine.ts` → `run`, `diary/mount.ts` → new household options, `simulation/growingPlan.ts` → `compactGarden`. Compare `game/SIMULATION.md` tables against current settings.

- Capture reproducible runs
  - [x] Record revision, Node version, exact settings, seed, action sequence and horizon. Use both Lublin-17 and Lublin-18. Reproduce actual UI defaults explicitly. Bare `begin()` has different switches.
  - [x] Run a new arrival for 14 days, a first year, and a three-year household. Compare compact one- and two-person plans. Run an adverse case with 150 available minutes, a failed well and unreliable supply. Include one 3,650-day run before release.
- Interpret results
  - [x] Record food from home and all sources, water and power shares, cold nights, bills, arrears, repair costs, peak garden hours, leisure, quiet evenings, stress and tolerance. Count days with no manual chores separately.
  - [x] Investigate the earliest divergence or stuck loop with a small fixture. Look for repeated impossible actions, long runs at maximum stress, permanent free resources, lost work and unexplained windfalls.
  - [x] For each fix, add one causal regression and compare the same settings before and after. Preserve plausible losses. Record the sensitivity of the result to at least one changed assumption.

Proof - `npm run calibrate` records revision, Node v24.22.3, resolved settings, seed, path and horizon; the run covers Lublin-17/18 at 14 d, 1/3 y, compact 1/2, adverse, soil-care sensitivity and 3,650 d, with all metrics and definitions in `SIMULATION.md` (no-work days 2→0 and days at stress 5 40→0 after the water-hauling fix). The fix has a causal fieldwork regression; the unresolved new-household heater loop (82 backup nights, ~180 kWh mains, no repair) and compact 2's 35.1 h/week peak against 20 h are recorded. `node --test game/tests/fieldwork.test.js scripts/tests/calibration.test.js` 12 passed.

## 13.3 Publish the limits of the model

**Outcome** · A learner can distinguish simulation evidence from a promise about real land.

**Start** · `game/SPEC.md` → Fidelity and evidence, `game/SIMULATION.md`, `needs/settings.ts`, `needs/catalog.ts`, `scripts/tests/needs.test.js`.

- Audit the numbers used for decisions
  - [x] Check crop yields and timing, heat demand, water and power, recurring costs, activity thresholds and repair intervals. Label measured, sourced, derived and invented values with units.
  - [x] Replace stale sample runs or label their original configuration. Keep settings and rules in TypeScript. Generate bindings, then check the need map and parameter bounds.
- Check what is actually promised
  - [x] Verify the in-game explanation of the index, rolling windows, omitted nutrients, time budgets and household costs. Include Eastern Poland assumptions, local uncertainty and unresolved evidence.
  - [x] Document cases where the design targets are unattainable. Link the reproducible comparison, never a guaranteed outcome.

Proof - `SIMULATION.md` now labels invented, derived and sourced practical coefficients with units (crop yields and timing, heat demand, water, power, costs, activity thresholds, repair intervals and nutrition), notes that no local Lublin value is measured, and marks earlier sample runs as the older compact configuration. The in-game **What this model assumes** panel explains the 365-day index and seven-day blocks, omitted nutrients, the 300-minute day, the 65 zł bill, the provisional Eastern Poland setting, local uncertainty and unresolved heater/target evidence; the built HTML embeds all three new paragraphs. [Limits and unattainable targets](SIMULATION.md#limits-and-unattainable-targets) links the reproducible calibration for the 80% food miss, 35.1 h/week peak and free backup-heat loop. `npm run generate` left bindings unchanged. `npm run build:game` and `npx tsc -p game --noEmit` passed. A full `npm run check` on the final code and docs ran 249 tests with 248 passing; the sole failure was this slice still showing `Proof pending`. After adding the proof, `node --test scripts/tests/plan.test.js scripts/tests/needs.test.js scripts/tests/calibration.test.js` 8 passed.
