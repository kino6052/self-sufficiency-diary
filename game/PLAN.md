# One playable household

Keep the practice sandboxes in a separate build with separate saves. The game is one standalone household. Ship a complete diary loop in every increment. Test the effects of a choice across the household before adding detail to any one system.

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
8. **Next · neighbours and reserves** — Let a neighbour hold limited stock and lend a spare. Track repayment and show the effect on both households when a fault occurs before replacement.
