# 09 Share work without inventing free labour

## 09.1 Separate mouths to feed from hands available

**Outcome** · Adding a resident increases needs. Help depends on actual availability.

**Start** · `needs/settings.ts` → `people`, `minutes`. Inspect `simulation/state.ts` → `begin`, `condition.ts`, `day.ts`, `saves.ts`. Use `condition` and `home` tests.

- Define the smallest useful model
  - [ ] Record one- and two-resident baseline food, water, sanitation, heat and time. Identify shared versus per-person costs. Keep one diarist.
  - [ ] Write a failing two-resident case with zero helper availability. A second person still eats and drinks. The player gains no free minutes.
- Add an opt-in helper
  - [ ] Start with one configurable helper, stable ID, display name and weekly availability. Keep the helper within `people`. Use zero availability for legacy saves.
  - [ ] Show who is available today in an existing status entry. Their daily budget resets once at day close. No transferable skill, energy, inventory or wages by assumption.
- Verify
  - [ ] Compare one resident, two with no help and two with help offered. Availability alone changes no production. Save before the weekly rollover and replay.

Proof pending

## 09.2 Hand over one real chore

**Outcome** · A named helper can do the washing while I rest or finish a job.

**Start** · `simulation/actions.ts` → `wash`, `engine.ts` → `perform`, `effort.ts`, `mind.ts`, `household.ts`. Run `effort`, `household` and a new helper scenario.

- Split shared resources from individual costs
  - [ ] Test a helper with just enough time and one a minute short. A blocked handoff changes nothing.
  - [ ] Reuse washing’s water, greywater and dirt changes exactly once. Charge helper time, record any coordination time, and keep the diarist’s effort, fitness and skill credit honest.
- Give the reader a reason
  - [ ] Offer delegation only when it relieves a real constraint. Protect helper rest. Write who did what and what the diarist actually did with the time.
  - [ ] Verify one clean load cannot be washed twice. Compare a rainy day, a water shortage and a rested solo player. Confirm replay after the handoff.

Proof pending

## 09.3 Carry the same rules into harvest and absence

**Outcome** · A household can cover time-critical work without assuming everybody is always on call.

**Start** · `simulation/growingPlan.ts`, `ogorod.ts`, `away.ts`, `plans.ts`, `neighbour.ts` and `status.ts`. Run `away`, `tomorrow`, `ogorod` and helper tests.

- Extend only after 09.2 works
  - [ ] Choose one harvest task and one water check. Reuse existing actions. Require sufficient time, tools and knowledge. Record exactly one owner per completion.
  - [ ] Distinguish the diarist leaving from everyone leaving. Preserve legacy trip semantics. Track at-home consumption separately from travel costs and meals.
- Expose trade-offs
  - [ ] Compare a weekend away with and without cover. A missed harvest must remain possible. A helper cannot work while absent, spend the same hour twice or erase a debt to a neighbour.
  - [ ] Check seven-day peaks per worker, combined work, rest, food per person and total cash. Explain in one diary entry whether cooperation actually freed time.

Proof pending
