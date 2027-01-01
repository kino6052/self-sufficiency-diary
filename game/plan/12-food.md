# 12 Choose a manageable garden

## 12.1 Identify the real food gap

**Outcome** · I can see which nutritional need ran short, in which season, and how much was covered by purchases.

**Start** · `simulation/nutrition.ts`, `independence.ts`, `provisions.ts`, `pantry.ts` and `foodYear.ts`. Run `nutrition`, `diversity`, `preserves` and `firstHarvest` tests.

- Reconcile eaten food
  - [x] Follow one batch from seed through harvest, spoilage, storage and meals. Check kg, calories, protein, fat and vegetables against the existing weekly calculation and number of residents.
  - [x] Check opening food, traded food, produce held for seed and an early microgreen cut. Stored inventory earns credit only when eaten. Preserve the current garnish assumption unless a supported portion model is added.
- Report only what is known
  - [x] Show the weakest tracked target and the greatest seasonal gap. Distinguish enough overall food from enough homegrown food. Handle missing weeks and a partial year.
  - [x] Verify a potato-heavy diet cannot mask the gap. Label unmodelled dietary needs. Confirm an old annual entry stays unchanged after the next harvest.

Proof game/tests/nutrition.test.js · Lublin-18, one resident, potato batch from planting through storage and meals · kg/kcal/protein/fat/vegetables stay tied to residents, seasonal gap names Summer 2026 with fat weakest, purchases shown separately, partial year and missing days explicit, year-one entry text unchanged after harvest · npm run build:game passes; no interactive browser available in this environment

## 12.2 Compare one more bed with the existing plot

**Outcome** · I can decide if expanding next spring is worth it. This closes release item 16 in the historical sequence.

**Start** · `simulation/growingPlan.ts`, `ogorod.ts`, `rowSoil.ts`, `foodYear.ts`, `returns.ts`. Use `growingPlan`, `ogorod`, `rowSoil` and `returns` tests.

- Estimate with evidence
  - [x] Derive usable yield per bed or m² from last year’s own records. Keep crop units separate. For no observations, crop failure or complete spoilage, show uncertainty and avoid division by zero.
  - [x] Account for reserved land, access, orchard, greywater allocation, labour peaks, water and storage. Test a 2,000 m² plot and a plot with no space left.
- Compare legal alternatives
  - [x] Replay keeping the plan, adding a bed and shifting a small area into open rows with identical starting state and weather. Show marginal food points, cash, garden hours, busiest week and quiet evenings.
  - [x] Include a case where a purchase or a simpler crop mix wins. Keep the comparison read-only and allow accepting one feasible change through normal actions.
- Check the diary
  - [x] Show the limiting factor before showing percentages. Verify the selected plan replays. Mark the historical release item complete only after testing the complete decision.

Proof game/tests/gardenTrial.test.js · Lublin-18, one resident, large-garden rules · own potato yield replaces the planning estimate while carrot stays uncertain, 2,000 m² leaves 800 m² and 420 m² leaves no bed space, one-year keep/add/rows/simpler trial is read-only with food/cash/hours/busiest week/quiet evenings, purchase wins at no space and simpler mix saves hours, accepted bed and row-shift actions replay from saves, build:game passes

## 12.3 Let the reader stop expanding

**Outcome** · The reader can maintain a modest garden, scale down or try an improvement after conditions change.

**Start** · `simulation/projects.ts`, `independence.ts` → `pauseProjects`, `book.ts`, `effort.ts`, `mind.ts`, `returns.ts`. Use `balance`, `adaptation`, `effort`, `autoProjects` and `returns` tests.

- Protect time and wellbeing
  - [x] Compare the same food gain under abundant time, short days, high stress and a long break. Check an isolated burst against steady weekly activity. Never use tolerance to erase hunger, mistakes or overdue bills.
  - [x] Count daily checks as obligations even when short. Let microgreens pause during shortages and resume after recovery. Evaluate the optional rack against winter electricity and feed.
- Verify a real decision
  - [x] Compare one and two people with and without shared work. Treat roughly 80% food coverage and 20 beds per person as design aims. Keep configurable limits and report infeasibility.
  - [x] Show one reason to hold, shrink or expand and when to reconsider. Recheck next season. Keep the player’s explicit plan and control of the next action.

Proof game/tests/gardenDecision.test.js · Lublin-18, one and two residents · 80% food and 20 beds per person aims fit 2,000 m², a 12-bed limit and a 420 m² plot are reported, one and two residents reach about 80% with 20/40 beds, shared washing appears in the two-person run, the time trial compares one more bed under abundant time, short days, stress and a long break without advancing the diary, microgreens pause through a shortage and resume, the tray stays an obligation when the day is short, the rack records kWh/feed/water, tolerance leaves mistakes and arrears untouched, hold locks expansion until next-season review and an empty bed can be retired; balance, adaptation, effort, autoProjects, returns, mind, gardenTech, growingPlan, ogorod and entries pass; tsc --noEmit and build:game pass
