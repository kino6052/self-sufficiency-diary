# Can a beginner sustain this household?

Game revision `2c27d1f` on Node v24.22.3. These are deterministic game measurements. The prices, yields, stress response and weather are scenario assumptions. See [provenance](SIMULATION.md#evidence-provenance). No local validation or clinical prediction is implied.

## Reproduce

- `node scripts/transition.js --baseline` disables the two new arrival switches. `node scripts/transition.js` compares the actual arrival, compact and sensitivity cases. Each prints days 14, 365 and 1,095 for both seeds and checks 45 reader pages against the equivalent daily actions. The first 45 arrival pages cover 62 days on Lublin-18 and 61 on Lublin-17. Cash, inventory, totals, plot, pressure and coverage match.
- `npm run --silent calibrate -- --json` includes the resolved settings and action paths. The compact menu also requests growing and balance reports. The arrival switches live in `src/simulation/arrival.ts`. The original 300 free minutes, two beds, 80 kg storage, starting stock, money and nutrition scoring are unchanged.
- Start an ordinary Lublin-18 diary. Pause, then use **Choose another task → Soil & construction** to check space and mark rows manually. **Notebook → Field guide** finds the mulching lesson by page 114. To inspect a day use its daily record. The numbers below count completed days from arrival.

## What changed by year three?

Percentages and peak seven-day hours cover the last 365 days. KG is home food mass divided by the one-kg-per-person daily allowance. Home and All measure nutritional coverage, including weeks with a deficit. The old calibration printed Home twice. W/H/P are local water, heat and power percentages. Work includes all diarist jobs. Stress counts high days across the run. Quiet means the game recorded breathing room, even on a working day.

| Lublin seed and plan | KG | Home | All | W/H/P | Garden h | Work h | Stress | Quiet | Bought kg |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|
| 18 baseline | 13 | 5 | 92 | 34/12/6 | 10.1 | 20.0 | 18 | 1,000 | 980 |
| 18 arrival | 26 | 23 | 97 | 89/100/9 | 8.0 | 22.0 | 14 | 1,034 | 881 |
| 17 baseline | 15 | 6 | 90 | 100/19/10 | 10.0 | 17.1 | 4 | 1,036 | 959 |
| 17 arrival | 25 | 22 | 98 | 100/100/10 | 9.4 | 19.0 | 6 | 1,058 | 886 |
| 19 arrival | 26 | 24 | 98 | 100/93/10 | 11.3 | 23.1 | 7 | 1,052 | 885 |
| 18 compact | 85 | 76 | 91 | 81/100/100 | 18.6 | 31.7 | 7 | 1,058 | 238 |
| 17 compact | 83 | 73 | 91 | 100/100/100 | 18.5 | 25.9 | 3 | 1,071 | 245 |
| 18 compact pair | 85 | 77 | 92 | 92/100/100 | 35.2 | 44.4 | 11 | 1,062 | 462 |
| 18 adverse | 0 | 0 | 0 | 26/0/100 | 0.5 | 5.3 | 1,093 | 0 | 148 |

All incurred 2,340 zł fixed bills. The adverse case owed 1,755 zł and missed 918 kg, 3,035 L and 289 warm nights. Others ended without arrears, hunger or thirst. Baseline 18 and 17 had seven and six cold nights respectively. The new arrivals had none. Local power share can be high even when very little equipment runs.

## Three diary paths

1. **Grow something.** The old reader could expand beds, but never took the manual one-bed row conversion. That choice also capped beds. After reading and planning, a beginner can now measure spare space on day 3 and mark rows on day 4. Each takes 70 min. The reader checks cash above bills and food, time, stress, planting window, shop access, water, heat and plans. An unaffordable job waits or calls for a paid shift. No future weather or skill bonus is assumed.

   The 150 m² trial reserves space for all permitted beds. It assigns 10 m² to potatoes, 115 to beans and 25 to sunflower. Microgreens give feedback on day 11. A wrong guess costs ten minutes on day 20. At 1.1 zł/m² the potato seed costs 11 zł. Nominal 22 kg becomes 19 kg stored on day 110 after simulated field conditions. Planting, hoeing and lifting take 50, 20 and 60 minutes before any skill adjustments. The first year delivers 48 kg of home meals, 307 kg purchased and zero spoilage. Purchases and meals differ by opening and closing inventory. Nutrition is credited at consumption. Only the trial fills missing weekly ingredients and prioritizes the matching crop each day. A greens tray or powered rack adds variety and attention demands. It cannot cover energy, protein and fat on its own.
2. **Stop when the work costs too much.** After 365 daily turns, compare another 365 with `rows:stop` or `plan:hold` first. Continuing yields 14.6% home nutrition and 13 cumulative high days. Stopping gives 6.0%, nine high days, 15 more kg purchased and five more leisure hours. Holding limits expansion while keeping rows, yielding 14.7% and 11 high days. The reader never discards standing crops to exit. At three years, 75/150/450 m² per person deliver 19/23/28% home coverage, 1/1/169 kg spoiled and 14/14/26 high days. Check storage before adding area.
3. **Keep the house running.** Lublin-18 detects metals on day 3, buys drinking water, fits treatment on day 67 and waits for the passing test on day 70. A spent cartridge later requires replacement and another test. Baseline heater life ran out on day 959 with 74 zł against a 280 zł repair. It took until day 1,056 to repair. Of 76 backup nights, direct grid use totalled 162.75 kWh. The new reader found paid work and serviced the heater on day 939. A cold-day signal failure in `household.test.js` forces backup for one night, then repair and the pending bed job. Both 50 and 175 gr/kWh scenarios pay the metered amount at month close.

## Cost and workload boundaries

- The 65 zł fixed monthly allowance includes ordinary electrical loads and battery charging. Only direct mains backup heat attracts the scenario surcharge. One bundle needs 1,500 Wh. Cumulative direct Wh × grosz/kWh ÷ 100,000 rounded to whole zł, less previous charges, enters arrears once per month. New arrivals assume 100 gr/kWh. Older saves and compact presets default to zero. At 1 zł/kWh, 100 kWh costs as much as preventive service. At 162.75 kWh the hypothetical surcharge rounds to 163 zł. Repair still costs 280 zł, fuel and outages still matter. These are illustrative prices.
- Compact starts with 600 free minutes, 600 kg storage, off-grid solar, 16 beds and 510 m² rows per resident. Its first-year garden peak reaches 28.8 h on seed 18. Two residents double the area while one worker still handles most jobs. The measured 2,109 min peak rounds to 35.1 or 35.2 h depending on rounding method. Seven scheduled helper days at 60 min/day give peaks of 44.0 h diarist, 0.5 h helper and 44.5 h combined. Limited eligible chores explain the small benefit. A 20 h garden target can be exceeded by urgent work. The compact decade reaches 75% home and 88% overall with 34 high days and 7,800 zł billed.
- Hand watering at 10/20/40 min per bed is provisional. On seed 18 the arrival reaches 23% home across all three. Garden peaks are 13.0/8.0/8.8 h. Faster jobs can make the reader accept more work. The arrival also loses leisure against baseline on seed 18, from 323 to 275 cumulative hours. Seed 17 has two more high days.
- On days 5–11, evening stress follows 5, 3.8, 3.1, 1.6, 3.8, 2.1, 0.7. Field days, chores and switching tasks add load. Unresolved work and uncertainty keep attention occupied. Mistakes add a separate penalty. Quiet evenings and the first cut help. Fitness and tolerance change slowly, and a long inactive period erodes adaptation. The adverse first year has 363 high days, zero quiet days, 232 dirty days and 195 zł arrears despite 168 hours of leisure. Water, food and pump-out access need outside help. Further rest alone cannot restore missing supplies. Healthcare, harmful coping, accidents and fires remain unpriced risks.

## Verification and recommendation

**Recommend the offline game for playtesting.** The household still depends on shopping, paid work and grid power. The 80% food aspiration and a 20-hour week for two remain unproven. The compact and adverse settings show why. The game was merged to `main` and published at [GitHub Pages](https://kino6052.github.io/self-sufficiency-diary/); tagging remains a release decision.

- Compared an archive of `a9317c4` with the recorded `b0546d6` diary. Ten pages incorrectly gave 280 zł and the next study failed. Rules 3 restores 185 zł and accepts the study. The `cfb74db` fixture still gives 280 zł. The first divergence involved counting tray attention and a day-three planning decision. Confirmed both historical formats, a mixed-settings preview and preserved original slots. Compatibility covers tested histories. A hand-edited file that exactly mimics a different generation can still be ambiguous.
- Rechecked Lublin-18 after three days. With 165 zł, marking rows took 70 minutes and reserved 142 zł. With 900 zł, treatment took priority at 420 zł plus a 211 zł reserve. Direct action and reader callbacks agreed on time, cash, water, totals, practice, plot and stress.
- Clean `git archive 2c27d1f`, `npm ci --offline`, `npm run generate`, generated-file comparison and `npm run check` passed 55 game/tooling and 26 sandbox test files. The copied 1,423,587-byte HTML matched the clean build. Source boundaries and separate save namespaces passed. The calibration JSON identified the same revision. Check the branch with `git diff --check`.
- Standalone offline Chromium at 390 and 1,280 px passed reader pause, manual note, keyboard advance, reduced motion, writing and dismissal, Markdown and playable export, import into a new profile, reload, resume, long-history chart and guide search. A 1,096-day reload took 7.8 seconds during concurrent checks. Replay remains synchronous. Recovery testing included a broken slot, raw download, an old study and a choice between two complete previews. No independent human usability review has taken place.
