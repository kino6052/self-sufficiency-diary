# One playable household

Keep the practice sandboxes in a separate build with separate saves. The game is one standalone household. Ship a complete diary loop in every increment. Test the effects of a choice across the household before adding detail to any one system.

## Living checklist for the integrated game

**Release goal** · A new resident can live through the seasons, learn from mistakes, recover from disruption and take away a credible personal plan. The game stays playable at every step. The player decides when another improvement costs too much time or peace of mind.

**Resume** · From the repository root run `npm run --silent plan`. The [handoff](../HANDOFF.md) explains the test and update process. Use `npm run --silent plan -- --list` for a compact progress report.

**Work by effort** · Run `npm run --silent plan -- --effort` for the remaining batches in execution order. Use Medium for bounded fixes and presentation, High for replay and calibration, and Extra High for reader decisions and independent review. The same level may recur after a prerequisite. Stages 08–14 record the historical candidate. Follow-up work begins at 15.1.

| Stage | Player question | Exit evidence |
|---|---|---|
| [08 Equipment](plan/08-equipment.md) | Which repair comes first? | A cold-night comparison reconciles service, money, time and actual supply. |
| [09 Household](plan/09-household.md) | Can someone cover for me? | One and two residents share real constraints. Going away has consequences. |
| [10 Learning](plan/10-learning.md) | How do I know my plan is working? | A mistaken assumption leads to evidence, a changed action and later independent practice, including offline. |
| [11 Money](plan/11-money.md) | Can I afford a bad year? | Bills reconcile and a failed service has a visible recovery cost. |
| [12 Food and time](plan/12-food.md) | Should I grow more or simplify? | Same-weather choices expose nutrition, peak work, cash and lost evenings. |
| [13 World and calibration](plan/13-world.md) | Does this depend on my land? | Reproducible comparisons across seeds and years explain outcomes and disclose uncertainty. |
| [14 Release](plan/14-release.md) | Can I use this diary and trust my save? | A clean offline build, replayed histories, practical export and recorded release checks. |
| [15 Correctness](plan/15-correctness.md) | Can I trust an old diary and today's accounts? | A real historical save and three household regressions pass. |
| [16 Autopilot](plan/16-autopilot.md) | Can I learn a sustainable route from the default start? | Matched runs explain progress, recovery and the cost of stopping or expanding. |
| [17 Realism](plan/17-realism.md) | Can I afford the work and still recover? | Energy, nutrition, time and stress reconcile across households and assumptions. |
| [18 Experience and review](plan/18-experience.md) | Can I follow the story and leave with a plan? | Readable diary, usable export, independent challenge and a release decision. |

### How to maintain the checklist

Each stage file holds numbered slices. Each slice has a player outcome, places to start, nested work steps and one evidence line. Order reflects dependencies. Complete a thin playable slice before moving on. Carry its result through simulation, choice, reader, entry and replay wherever applicable.

- The only progress record is the Markdown under `game/plan/`. The command reads the files directly and never updates them. Keep IDs stable. Add a new slice in the desired reading order with a unique ID and a testable outcome. A filename starts with the two-digit stage and a hyphen. From stage 15 onward end each slice heading with `[Medium]`, `[High]` or `[Extra High]`.
- Mark leaf steps with indented `- [ ]` or `- [x]`. Parent bullets group work. A slice closes when all leaves are checked and the final `Proof pending` line has real evidence. Confirm evidence by inspection. The command checks structure only.
- If blocked, record the reason beside the unchecked step. Use `npm run --silent plan -- 10.2` to select an independent slice when appropriate. Revisit unresolved blockers before release.
- A release candidate requires evidence for every included slice. Claims about the real world need sources and scope. A game coefficient alone is a hypothesis. No score threshold, passing test count or simulation duration by itself establishes readiness.

### Scope kept visible outside this sequence

- The healthcare and emergency list below is planning scope. The current release work checks that missing costs are disclosed. If the user brings a risk into scope, give it a numbered slice with an event, observable warning, time and money consequences, recovery, fallback, diary feedback and replay test.
- The sensor and solar drying experiments at the end remain optional. Advance one when a comparison shows a household decision worth teaching. Keep city life and land acquisition for the separate first-stage simulation.
- Existing release items 1–16 describe the earlier rollout. Item 16 continues in [12.2](plan/12-food.md#122-compare-one-more-bed-with-the-existing-plot) and [12.3](plan/12-food.md#123-let-the-reader-stop-expanding). Use the numbered stage files for the current work order.

## Planned healthcare costs and household emergencies

**Pending implementation.** Include these risks when assessing whether the household can afford a bad year.

- **Dental care** — Occasional checkups and unexpected treatment bills, including travel and time away.
- **Seasonal illness** — Colds and flu can bring care costs, extra rest and several days of reduced capacity.
- **Mental health** — Prolonged stress, isolation and poor sleep can leave the resident anxious, irritable or unable to concentrate. Allow time and money for support, care and recovery.
- **Coping under pressure** — The resident may reach for an occasional beer to unwind. Some evenings may turn into binge drinking. Under sustained stress they may start smoking or return to it. Keep these outcomes possible without making them inevitable.
- **Feedback and recovery** — Show how spending, lost mornings and unfinished chores can add to stress. Give the resident ways to break the cycle through lighter commitments, rest, social support and professional help.
- **Mishaps and accidents** — Injuries during chores or repairs can mean treatment, lost income and help with essential work.
- **Short circuits and fires** — An electrical fault can interrupt power, damage equipment or start a fire. Account for emergency expenses, repairs and temporary loss of shelter.

Track both money and recovery time. Can the household still cover essentials while someone is ill or the house needs repairs?

## Playable increments

| Increment | Playable outcome | Acceptance check |
|---|---|---|
| Skateboard | Plan one thing, work or rest, close the day, reopen the save. | Time and supplies carry forward. Seven days off equal seven ordinary day endings. |
| Bike | Inspect soil, build with borrowed tools, plant and tend a crop through changing weather. | Two plans under the same sky produce different water, time and food balances. |
| Car | Live through winter, recover from interruptions, compare years and plant again. | A loaded run matches uninterrupted play. Seasonal reviews explain shortages and the cost of recovery. |

Start each increment with a failing scenario. End with a playable offline build and a browser check. Run the whole regression suite before pushing.

## Release sequence

1. **Playable baseline** — The continuous diary already supports the three loops above, with simplified weather, growth and costs.
2. **Independent release** — Compile from `game/src/main.ts` to `dist/index.html`. Verify an identical build with the entire practice directory absent.
3. **Diary feedback** — Show the newest entry before revealing choices. Verify save replay, skipping, reduced motion and that practice remains instant.
4. **Playable · multi-day construction** — Start a storage project, return the borrowed drill and finish by hand on another day. Test that materials are paid once and food benefits only after completion.
5. **Playable · winter comparison** — Compare storage, spoilage and outside purchases across two runs of the same winter. Explain the difference in a diary review.
6. **Playable · equipment wear** — Show changing tool condition in the diary. Compare preventive maintenance with a breakdown under the same weather and household demands.
7. **Playable · supply delays** — Track a spare from order to delivery. Compare keeping a reserve with ordering after a fault when roads are muddy.
8. **Playable · neighbours and reserves** — Let a neighbour hold limited stock and lend a spare. Track repayment and show the effect on both households when a fault occurs before replacement.
9. **Playable · reading mode** — New diaries advance automatically. Inspect the daily record, take over, resume and verify that a year of meals and spending replays from a save.
10. **Playable · self-sufficiency index** — Track local consumption, prioritize gaps and check the effect against the original reading policy under identical conditions.
11. **Playable · food diversity** — Make the limitations of a single staple visible. Compare a varied garden and shopping basket with a potato-heavy year.
12. **Playable · preserving surplus** — Compare eating fresh and losing a glut with spending time, jars and fuel to carry food into winter.
13. **Playable · nutrition** — Count weekly energy, protein, fat and vegetables from homegrown meals. Compare with all food sources.
14. **Playable · a year of food** — Estimate the beds needed for a weekly menu. Follow an equipped household through three years of planting, storage and meals.
15. **Playable · fieldwork and assumptions** — Investigate wilting, test a guess, revisit the outcome and count time lost to wrong decisions. Track weed pressure and fatigue.
16. **Playable · adapting the growing area** — Use last year’s meals and yields to estimate how many beds would close the food gap. Compare another bed with the existing garden under the same time and water limits, then hold, shrink or expand and recheck next season.

## Integrated simulation stages

Stages 1–6 cover the continuous diary, food and nutrition, compact open rows, workload and trips, fruit and soil care. Stage 7 adds seeded severe weather and spreading crop problems. [Compare seasonal risks](SIMULATION.md#seasonal-risks) on the same property.

Stage 8 is complete. The household now handles water treatment, sanitation, pests, heating, grid damage and battery ageing. Movable drip lines wear with use. Autopilot weighs repair against hand watering. The fieldwork entry compares costs and minutes across seasons. The [equipment checklist](plan/08-equipment.md) records heater costs, preventive service, battery wear and replacement, and a repair summary that names the most urgent job, its next action and the cost of waiting. Later stages cover shared household work, AI and learning, long-term finances and calibration.

Stages 13 and 14 are complete. The world report distinguishes checked soil and access between seeded properties. The [household calibration](SIMULATION.md#household-calibration) records current setup-panel defaults, the ten-year run and the unresolved limits; [evidence provenance](SIMULATION.md#evidence-provenance) labels the practical coefficients and their units. Stage 14 verified the offline package, recorded normal and difficult runs, refreshed the release documents and left the candidate on the tested branch; see [release notes](RELEASE-NOTES.md) and [stage 14](plan/14-release.md).

## Offline learning

**Playable** — Use The Self-Sufficient Backyard as the first reference for new households. Connect a need to a page, a task and a later review. Keep online seminars available as a second route to the same skills.

## Tools worth testing

- **Playable** — Compare movable drip lines and a vertical spinach rack with the same land and menu.
- **Playable** — Try a push seeder and wheel hoe on bean rows. Account for assembly, seed plate checks, jams, hand finishing and weather.
- **Playable** — Save a gardening course, solve 15 cases and apply mulch, ventilation and rotation in the diary.
- **Playable** — Review work from each seminar on separate days. Compare time saved with review time in Garden skills.
- **Water experiment** — Compare a moisture sensor with a hand check. Let a misplaced probe mislead the diary and the local AI.
- **Storage experiment** — Schedule drying around forecast solar surplus. Count spoiled food when the forecast fails and charge the battery for overnight needs first.
