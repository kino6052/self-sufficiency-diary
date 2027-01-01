# One playable household

Keep the practice sandboxes in a separate build with separate saves. The game is one standalone household. Ship a complete diary loop in every increment. Test the effects of a choice across the household before adding detail to any one system.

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
16. **Planned · adapting the growing area** — Use last year’s meals and yields to estimate how many beds would close the food gap. Compare another bed with the existing garden under the same time and water limits.

## Integrated simulation stages

Stages 1–6 cover the continuous diary, food and nutrition, compact open rows, workload and trips, fruit and soil care. Stage 7 adds seeded severe weather and spreading crop problems. [Compare seasonal risks](SIMULATION.md#seasonal-risks) on the same property.

Stage 8 is in progress. The household now handles water treatment, sanitation, pests, heating, grid damage and battery ageing. Movable drip lines wear with use. Autopilot weighs repair against hand watering. The fieldwork entry compares costs and minutes across seasons. Next, bring the same service history to other major equipment. Later stages cover shared household work, AI and learning, long-term finances and calibration.

## Offline learning

**Playable** — Use The Self-Sufficient Backyard as the first reference for new households. Connect a need to a page, a task and a later review. Keep online seminars available as a second route to the same skills.

## Tools worth testing

- **Playable** — Compare movable drip lines and a vertical spinach rack with the same land and menu.
- **Playable** — Try a push seeder and wheel hoe on bean rows. Account for assembly, seed plate checks, jams, hand finishing and weather.
- **Playable** — Save a gardening course, solve 15 cases and apply mulch, ventilation and rotation in the diary.
- **Playable** — Review work from each seminar on separate days. Compare time saved with review time in Garden skills.
- **Water experiment** — Compare a moisture sensor with a hand check. Let a misplaced probe mislead the diary and the local AI.
- **Storage experiment** — Schedule drying around forecast solar surplus. Count spoiled food when the forecast fails and charge the battery for overnight needs first.
