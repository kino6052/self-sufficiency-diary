# 15 Protect existing diaries and household resources

## 15.1 Recover old reader saves [High]

**Outcome** · Opening an existing diary preserves its history, private notes and next legal choice. Do this before changing reader decisions.

**Start** · `simulation/saves.ts`, `engine.ts` → `run`, `book.ts` → `readPage`, `diary/mount.ts` → `load`, `game/tests/replay.test.js`.

- Reproduce using the previous code
  - [x] Export `git archive b0546d6 game/src shared package.json` into a temporary directory. With that revision’s `fresh('home', 'Lublin-18', {seasonChance:40, microgreens:true, autoProjects:true, upkeep:true})`, record ten `book:goal` actions. Save the JSON and old expected state as fixtures. The old balance was 185 zł, the candidate gives 280 zł.
  - [x] Append `study:backup`. Verify the old engine succeeds and capture the candidate’s unavailable-action error. Also preserve a current `cfb74db` diary and compare the two formats. Check whether they can be distinguished reliably.
- Protect existing work
  - [x] Introduce explicit rules versioning for new saves. Trace the first divergent action and preserve historical page boundaries. If an old format is ambiguous, offer a verified recovery choice with a preview. Never skip actions, guess silently or overwrite the original.
  - [x] Compare day, balance, inventory, learning, notes and continuation after load, next action, export and reload for both fixtures. In offline Chromium test import and startup with multiple slots. An unreadable slot must allow recovery or raw export without hiding healthy slots.

Proof replay.test.js · The b0546d6 and cfb74db fixtures retain 185 and 280 zł. Old study, notes, export, continuation, preview and broken-slot recovery passed offline Chromium.

## 15.2 Reserve water for everyone staying home [Medium]

**Outcome** · A helper waters the garden only after reserving household water for all residents at home.

**Start** · `simulation/away.ts` → `helperCover`, `actions.ts` → `irrigate`, `day.ts` → `homePeople`, `reserves.ts`, `game/tests/cover.test.js`.

- Reproduce the shortage
  - [x] Start Lublin-18 with three people, upkeep, seven helper days, 60 helper minutes, no rain, ample drinking water, one dry growing potato bed and 15 L utility water. Send one resident away for three days. On day one the helper currently spends 10 L and causes a 5 L shortage.
- Fix and verify the boundary
  - [x] Use the actual number staying home for helper irrigation. Keep the diarist’s normal reserve and whole-household trip behavior. Check one litre short and exactly enough for the bed plus everyone’s utility needs.
  - [x] Assert the first night separately from later shortages, compare two and three residents, and replay the trip. Check that blocked work consumes zero helper minutes and water.

Proof cover.test.js · Three residents with 15 L kept the first night covered. Only subsequent nights ran short. The 2–4 resident boundaries book no irrigation or helper minutes one litre below the reserve.

## 15.3 Reconcile solo travel for larger households [Medium]

**Outcome** · I can tell what I bought on the road and what everyone else consumed at home.

**Start** · `simulation/away.ts` → `tripPlan`, `trip`, `day.ts` → `travelMeals`, `money.ts`, `game/tests/{cover,away,money}.test.js`.

- Test the receipt
  - [x] Compare 2, 3 and 4 residents with one traveller for three days. On the candidate, purchased kg rise from 3 to 6 to 9 while travel meals stay at 3. Assert the purchase delta follows travellers, and pantry use follows residents at home.
- Make the diary agree
  - [x] Reconcile cost, cash, purchased food, meals, nutrition and the monthly ledger. Verify an everyone-away trip and a home food shortage. Avoid charging twice.
  - [x] Attribute shared consumption to the group at home. Keep the helper’s name on work they did. Use consistent currency precision in preview, return and status. Check reload.

Proof cover.test.js, away.test.js and money.test.js · A three-day solo trip buys 3 kg at every household size. Two at home ate 6 kg. Preview, cash and travel totals agree. Whole-household and reload cases passed.

## 15.4 Make a smaller garden reversible [Medium]

**Outcome** · A seasonal decision to retire a bed leaves the original property limit intact.

**Start** · `simulation/actions.ts` → `plan:shrink`, `plan:review`, `gardenDecision.ts`, `returns.ts` → `gardenLock`, `game/tests/gardenDecision.test.js`.

- Verify the failure
  - [x] From bare Lublin-18 retire the last empty bed, run `book:goalDay` to the recorded review date and choose `plan:review`. The configured cap currently falls from 12 to 1 permanently.
- Separate capacity from choice
  - [x] Preserve the configured cap, land and row constraints. Keep automatic expansion paused until review. Check selection, irrigation references and planned actions for a removed bed. Never discard a crop.
  - [x] Prove a legal expansion works again after review, costs time once and survives reload. Test a space-limited plot too. Recheck historical fixtures from 15.1 after all three fixes.

Proof gardenDecision.test.js · Review restores expansion for one marking cost. Limits remain 12 beds normally and two on 420 m². Replayed the constrained route and both historical fixtures.
