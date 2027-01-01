# 16 Make the default reader teach a sustainable transition

## 16.1 Find where the beginner gets stuck [Medium]

**Outcome** · We can explain why the default household and the compact garden diverge.

**Start** · `scripts/calibrate.js` → `UI`, `compactUI`, `capture`, `diary/mount.ts`, `simulation/book.ts`. Keep this diagnostic work outside the game UI.

- Compare like with like
  - [x] Run the actual UI defaults and compact preset on Lublin-18 for 14, 365 and 1,095 days. Label food by kg, home nutrition and all-source nutrition separately. Candidate year-three food/water/power shares were 5/34/6% and 76/81/100%. Record changes after stage 15.
  - [x] Compare the reader’s `book:goal` pages with `book:goalDay` at matching day boundaries. Capture seed, switches and revision. Check another seed before suggesting a cause.
- Locate the first missed opportunity
  - [x] Trace one stalled project from need through prerequisites, time, cash reserve, stress, skill and competing choices. Separate decisions the player can change from setup-only advantages. Record a compact example and a repeatable command for 16.2.

Proof scripts/transition.js --baseline · Compared 14, 365 and 1,095 days and 45 pages on seeds 17 and 18. The old reader skipped open rows. See [comparison](../REVIEW.md).

## 16.2 Choose one achievable improvement [Extra High]

**Outcome** · A beginner learns why one project matters today and what would justify postponing it.

**Start** · Evidence from 16.1, `simulation/book.ts`, `projects.ts`, `independence.ts`, `moneyPlan.ts`, `game/tests/{book,projects}.test.js`.

- Build the smallest useful decision
  - [x] Turn the first missed opportunity into a failing test. Compare doing nothing, buying or repairing, and one practical local alternative. Use only information available that day. Do not inspect future weather or hidden outcomes.
  - [x] Protect food, safe water, heat, bills, promised work and recovery time. Prefer affordable purchases before exchanges. Choose one feasible next step or record the blocker and a meaningful trigger to reconsider.
- Show what changed
  - [x] Execute through the same legal action as manual play, preserving explicit plans. Compare resource deltas, effort and skill with manual play. Check that a blocked project neither loops nor consumes time for free.
  - [x] Write a short reason at the decision and a receipt at the outcome. Verify pause, takeover, new-save replay and the previous rules version. Keep setup defaults unchanged.

Proof transition.test.js and [manual comparison](../REVIEW.md#verification-and-recommendation) · Lublin-18 day 3 offers rows at 165 zł and treatment at 900 zł. Both routes matched direct actions. Short days and hold defer expansion. Offline takeover and reload passed.

## 16.3 Grow beyond the starter garden [Extra High]

**Outcome** · A reader can progress from quick feedback to staple harvests without choosing an advanced preset at setup.

**Start** · `simulation/growingPlan.ts`, `ogorod.ts`, `gardenDecision.ts`, `gardenTech.ts`, `nutrition.ts`, `book.ts`, `game/tests/{ogorod,gardenDecision,balance}.test.js`.

- Prove a playable route
  - [x] Starting from the default diary, trace which compact techniques are reachable manually. Where a useful transition exists only at setup, add a costed, reversible player choice first. Preserve existing crops, land, time, savings and past entries.
  - [x] Use a quick crop or field observation for early feedback. Compare open rows for staples, beds, a small greens rack and purchases against actual nutrient gaps, water, peak work and recurring inputs. Teach one relevant field check before scaling up.
- Protect a life outside the garden
  - [x] Demonstrate a default reader planting, tending, storing and eating a new staple through legal actions. Compare a second season with holding or shrinking. Respect the player’s plan and keep rest possible. Count purchased inputs and losses.
  - [x] Compare year-three nutrition, hours, stress, bills and shortages with 16.1 across two seeds. Show a sustained improvement on the default run and explain a case where expansion would harm wellbeing. Treat 80% and 20 beds per person as aims. Keep scoring and starting supplies fixed.

Proof transition.test.js · Lublin-18 cut greens on day 11 and stored 19 kg potatoes on day 110. Year-three home nutrition rose 5→23% and 6→22% across two seeds. [Stopping and storage](../REVIEW.md#three-diary-paths) compare a second season and larger trials.

## 16.4 Recover from interruptions and resume progress [Extra High]

**Outcome** · A broken service can interrupt a plan without trapping the household in a permanent workaround.

**Start** · `simulation/household.ts` → `tendHome`, `projects.ts`, `reserves.ts`, `adviser.ts`, `book.ts`, `game/tests/{household,projects,book}.test.js`.

- Exercise competing needs
  - [x] Compare safe water purchases, well recovery, backup heat, repair and power reliability. Reproduce or explain the candidate’s Lublin-18 heater failure on day 959 and repair on day 1056. Test a failed well and a short outage separately.
  - [x] Trace a fallback, an affordable next action, a point to recheck and a return to deferred work. Use local knowledge when offline. No free equipment, perfect diagnosis or assumed income.
- Audit the reader
  - [x] Compare three-year defaults, compact and adverse cases. Record time to recovery, shortfalls, arrears, workload, stress and all independence shares. Investigate regressions against 16.1. Keep genuine failure possible.
  - [x] Prove manual override and save continuity at the interruption and recovery. Hand stage 17 the observed backup consumption, wear and cost assumptions that influenced the decision.

Proof household.test.js · Lost signal, one backup night, repair and the pending bed job passed at two prices. [Three-year replay](../REVIEW.md) shows treatment on day 70 and service on day 939. Adverse households can still fail.
