# 09 Share work without inventing free labour

## 09.1 Separate mouths to feed from hands available

**Outcome** · Adding a resident increases needs. Help depends on actual availability.

**Start** · `needs/settings.ts` → `people`, `minutes`. Inspect `simulation/state.ts` → `begin`, `condition.ts`, `day.ts`, `saves.ts`. Use `condition` and `home` tests.

- Define the smallest useful model
  - [x] Record one- and two-resident baseline food, water, sanitation, heat and time. Identify shared versus per-person costs. Keep one diarist.
  - [x] Write a failing two-resident case with zero helper availability. A second person still eats and drinks. The player gains no free minutes.
- Add an opt-in helper
  - [x] Start with one configurable helper, stable ID, display name and weekly availability. Keep the helper within `people`. Use zero availability for legacy saves.
  - [x] Show who is available today in an existing status entry. Their daily budget resets once at day close. No transferable skill, energy, inventory or wages by assumption.
- Verify
  - [x] Compare one resident, two with no help and two with help offered. Availability alone changes no production. Save before the weekly rollover and replay.

Proof - `helper-1` has a configurable name and weekly availability; legacy saves restore with zero availability. One resident vs two showed 1 vs 2 kg food, 8 vs 16 L water, 1 vs 2 dirt/toilet use, shared 3 heat bundles and 300 min; zero helper days gave the second resident no extra minutes. Offering 60 helper minutes changed no production or diarist time. Seven-day replay matched; `status:house` names available people. `node --test game/tests/helper.test.js` 7 passed; baseline tests and typecheck pass.

## 09.2 Hand over one real chore

**Outcome** · A named helper can do the washing while I rest or finish a job.

**Start** · `simulation/actions.ts` → `wash`, `engine.ts` → `perform`, `effort.ts`, `mind.ts`, `household.ts`. Run `effort`, `household` and a new helper scenario.

- Split shared resources from individual costs
  - [x] Test a helper with just enough time and one a minute short. A blocked handoff changes nothing.
  - [x] Reuse washing’s water, greywater and dirt changes exactly once. Charge helper time, record any coordination time, and keep the diarist’s effort, fitness and skill credit honest.
- Give the reader a reason
  - [x] Offer delegation only when it relieves a real constraint. Protect helper rest. Write who did what and what the diarist actually did with the time.
  - [x] Verify one clean load cannot be washed twice. Compare a rainy day, a water shortage and a rested solo player. Confirm replay after the handoff.

Proof - `helper:wash` costs the helper 30 min and the diarist 5 min; 12 L, greywater and dirt are applied once, and a second load is blocked once dirt reaches 0. Exactly 30 helper min worked; 29 was blocked without changing state. The diary records who washed and the 25 min kept; diarist work/effort rose by only 5 min. The reader used the handoff for a tired diarist, not a rested one; rain kept the full water cost, water shortage blocked it, and a one-person household washed alone. Save replay matched. `node --test game/tests/helper.test.js` 12 passed; typecheck and build pass.

## 09.3 Carry the same rules into harvest and absence

**Outcome** · A household can cover time-critical work without assuming everybody is always on call.

**Start** · `simulation/growingPlan.ts`, `ogorod.ts`, `away.ts`, `plans.ts`, `neighbour.ts` and `status.ts`. Run `away`, `tomorrow`, `ogorod` and helper tests.

- Extend only after 09.2 works
  - [x] Choose one harvest task and one water check. Reuse existing actions. Require sufficient time, tools and knowledge. Record exactly one owner per completion.
  - [x] Distinguish the diarist leaving from everyone leaving. Preserve legacy trip semantics. Track at-home consumption separately from travel costs and meals.
- Expose trade-offs
  - [x] Compare a weekend away with and without cover. A missed harvest must remain possible. A helper cannot work while absent, spend the same hour twice or erase a debt to a neighbour.
  - [x] Check seven-day peaks per worker, combined work, rest, food per person and total cash. Explain in one diary entry whether cooperation actually freed time.

Proof - A helper at home reuses `lift` and `irrigate`: at 45 min they took the ready harvest, 44 min left it for loss, and low water blocked the water check. Completions had one owner, helper work stayed inside each daily budget, and a helper away on the legacy trip did no work. On a three-day alone trip the helper ate 3 kg, used 24 L and 9 heat at home while the diarist bought 3 travel meals; everyone leaving bought 6 meals and consumed nothing at home. With cover the field lost 0 kg, without cover 28 kg. A missed neighbour debt stayed due and trust fell. The seven-day check reported peak and combined work per worker, rest, food per person, cash and a cooperation line; save replay matched. `node --test game/tests/cover.test.js game/tests/away.test.js game/tests/helper.test.js game/tests/tomorrow.test.js game/tests/ogorod.test.js` 36 passed; typecheck and build pass.
