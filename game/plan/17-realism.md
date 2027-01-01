# 17 Check what the household can afford and sustain

## 17.1 Price backup heating without double billing [High]

**Outcome** · I can see when temporary electric heat costs more than servicing the heater.

**Start** · `simulation/household.ts` → `heat:backup`, `independence.ts` → `power`, `day.ts`, `money.ts`, `needs/settings.ts`, `game/tests/{household,money}.test.js`.

- Establish assumptions
  - [x] Trace fixed bills, energy drawn and existing charges. Define exactly what the fixed bill includes. Use a dated, applicable source for any real tariff claim. Support a configurable scenario rate in zł/kWh with explicit scope and legacy behavior.
- Follow one cold night to the monthly bill
  - [x] Prove a known Wh draw changes the variable charge once. Carry fractional costs consistently. Check no demand, outage, insufficient cash, month rollover, arrears and replay. Show consumption and variable cost beside the fixed bill.
  - [x] Compare the same cold spell with backup, service and repair. Verify the reader accounts for cost without sacrificing essential heat. Recheck the recovery story from 16.4 under two rates.

Proof household.test.js and money.test.js · Direct grid draw, battery fallback, no demand, arrears, service, repair, outages and monthly carry passed. [Billing scope](../REVIEW.md#cost-and-workload-boundaries) gives the scenario rates and rounding.

## 17.2 Audit food, labour and household size [High]

**Outcome** · A garden recommendation includes the work and nutrition a real household would depend on.

**Start** · `simulation/nutrition.ts`, `ogorod.ts`, `fieldwork.ts`, `helper.ts`, `gardenTrial.ts`, `scripts/calibrate.js`, `game/SIMULATION.md` household comparisons.

- Follow a harvest through a winter
  - [x] Trace one crop from area and planting stock through field losses, labour, storage, spoilage and actual meals. Reconcile kg, home nutrients and purchased nutrients. Check that a garnish cannot erase an energy deficit.
  - [x] Compare one resident, two with one worker and two with scheduled help. Report peak rolling seven-day hours per worker, total time, attention, rest, areas, food gaps and external inputs. Investigate the recorded 35.1 h peak against a 20 h target.
- Test uncertainty
  - [x] Vary a consequential yield or labour estimate in both directions. Cite the applicable source and units or label the estimate provisional. Update the recommendation if its feasibility changes. Keep the model’s limits visible in the diary and replay tests.

Proof transition.test.js, nutrition.test.js and scripts/transition.js · 10 m² yielded 19 kg stored. Two residents peaked at 35.15 garden hours. [Sensitivity and helper runs](../REVIEW.md) include 10, 20 and 40 minutes per bed.

## 17.3 Check whether rest allows recovery [High]

**Outcome** · I can tell why I am overwhelmed and which obligation I could drop.

**Start** · `simulation/mind.ts`, `effort.ts`, `condition.ts`, `book.ts`, `game/tests/{mind,effort,adaptation}.test.js`, adverse scenarios in `scripts/calibrate.js`.

- Explain sustained stress
  - [x] Trace a normal week and the adverse case that reached stress 5 on 363 days. Separate unmet essentials, chores, mistakes, attention, work, fitness, tolerance and lost leisure. Check for duplicate charges or recovery that can never occur.
  - [x] Branch from the same stressed state. Compare continued overload, essentials plus recovery, and a long inactive break. Verify short rest helps, tolerance changes slowly and no adaptation erases missed needs.
- Demonstrate a way out
  - [x] Verify that removing a real burden can restore discretionary time and reduce sustained pressure. Explain when external help is needed. Report high-stress days, quiet days, uncompleted chores and cost. Preserve adverse outcomes when essentials remain unavailable. Keep clinical claims and deferred healthcare events out of scope.

Proof adaptation.test.js, effort.test.js and mind.test.js · Same stressed state improves after a break. Missing water still hurts. [Pressure trace](../REVIEW.md#cost-and-workload-boundaries) compares stopping, continuing and 363 high days in the adverse year.

## 17.4 Recheck the whole household after calibration [High]

**Outcome** · A reader can see where a recommendation works, fails or depends on an estimate.

**Start** · `scripts/calibrate.js`, `game/SIMULATION.md`, `simulation/status.ts`, evidence from 16.1 and 17.1–17.3.

- Compare the same runs
  - [x] Run `npm run --silent calibrate -- --json` on the revised rules. Compare matched days and seeds against 16.1 and 16.4. Include a second resident, a hard case, a second seed and a long horizon. Keep a compact table with settings and revision.
  - [x] Investigate any apparent gain paid for with hunger, cold, arrears, overwork or loss of rest. Explain unavoidable trade-offs. Verify the score, diary and exported figures agree.
- Record boundaries
  - [x] Distinguish measured values, sourced ranges and game estimates. Update model notes and in-game limits. Keep healthcare and emergencies visible as unpriced risks. Hand stage 18 one ordinary success, one rational stopping point and one recovery story with exact paths.

Proof npm run --silent calibrate -- --json · 2c27d1f, Node 24.22.3, 12 scenarios through 3,650 days. [Review](../REVIEW.md) records settings, measured trade-offs, practical limits and three playable paths.
