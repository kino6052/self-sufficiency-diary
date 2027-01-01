# Release notes

## Published game

**Live** · [Play on GitHub Pages](https://kino6052.github.io/self-sufficiency-diary/). The repository is public. The game was merged to `main` from `handoff/current-progress` at `a2ef390` and serves the standalone HTML from the `gh-pages` branch. The published build includes the beginner garden and procedural photos from `515e1e5`. The final check passes 339 game tests and 199 sandbox tests. The [review](REVIEW.md) includes verification, unresolved risks and reproducible comparisons.

- Existing diaries continue in a separate slot. Incomplete settings can prompt a replay preview. Keep original JSON backups.
- Solo trips account for the traveller and reserve water for residents at home. Retiring a bed keeps the property limit.
- A beginner can try rain-fed staples, buy missing menu ingredients and return to beds after harvest. The meter adds direct backup heating to monthly bills. Exports include dated chart readings.
- Clean Node 24 checks passed across both builds. A long diary can take several seconds to reopen. Household outcomes are estimates.

## Historical candidate before stages 15–18

**Status at that time.** This was a tested branch, not yet a published release. The game source was tested at revision `e8f1cf3` with Node `v24.22.3`; the verified candidate commit was `b35c564`. It is superseded by the published game above.

**Reproduce.** From a clean checkout run `npm ci`, then `npm run build:game`, and open `dist/index.html` offline in a browser. No server is needed. Use `npm run check` for both projects and `npm run calibrate` for the comparisons in [SIMULATION.md](SIMULATION.md#household-calibration).

**Checks run.** The full check passed 316 game tests and 199 sandbox tests at the verified candidate. A fresh `npm ci` export built a standalone `index.html` (1,403,801 bytes); a copied single file in an empty directory played, exported Markdown and playable JSON, reloaded, and imported the JSON into an empty profile with 0 page errors and 0 network requests. The build reproduces the repository build byte for byte (`f7e3549…68fc`).

## What this candidate is

A complete deterministic offline diary for one household, from arrival through seasons of food, work, money, repairs, learning and weather. Default reading remains book-like; the player can pause, take over, plan, write notes, inspect evidence and compare alternatives. Practice sandboxes are built separately and keep separate saved slots.

- **Household and work** share time, water, food, tools, attention and outside help. Trips, coming home and finding the first job on return are recorded.
- **Money and risk** reconcile monthly cash, name the biggest change, compare keeping a reserve with buying or repairing, and rehearse a bad year without changing the real diary. Known missing costs are disclosed.
- **Food and land** compare beds, open rows, tools, soil care, rotation, fruit, seasonal risks and the real gap against weekly nutrition. The default open-row plans reach 76–77% homegrown food, below the 80% aspiration.
- **Learning and evidence** keep a local guide, course cases, field checks, failures and later transfer usable without power or network.
- **The diary** keeps readable entries, private notes, a self-sufficiency and stress record, charts and status reviews. The reader exports a readable Markdown diary or a playable JSON save; only the JSON reloads.
- **The world** makes seeded properties, weather, soil, access, equipment and service failures explain their consequences. The limits of the model are shown in the game and in [SIMULATION.md](SIMULATION.md#limits-and-unattainable-targets).

## Runs to inspect

All paths use the recorded calendar and deterministic actions; the exact settings, seeds and paths are in [Household calibration](SIMULATION.md#household-calibration). These are comparisons inside the model, not guarantees for real land.

- **Normal run — compact one-resident plan, Lublin-18, three years.** `compactGarden(1)`, season risk 40%, microgreens/auto-projects/upkeep on, well case 0, soil care on, 20 h/week target, no smart kit. After 1,095 days: 76% home food (target 76%), 91% all-source nutrition, 81% water, 100% power, no cold nights, 2,340 zł bills, 0 arrears, 125 zł repair spend, 18.6 h/week peak garden work, 7 high-stress days and maximum stress 5. One day ends at stress 5; no-work days are 0.
- **Difficult recovery — new household, Lublin-18, three years.** At the setup-panel defaults the heater stops on day 959. The reader uses 76 electric-backup nights (about 171 kWh), has 7 cold nights, and repairs the heater on day 1056 for 280 zł. At day 1,095 home food is 5% and all-source nutrition 92%; water is 34%, power 6%, and cumulative repair spend 605 zł. The unpriced backup electricity still lets the repair be postponed; this is disclosed rather than solved.
- **Punishing corner — adverse compact one-resident plan, Lublin-18, one year.** The compact plan plus 150 available minutes, a failed well, no bore fallback, 60% outage chance and 75% signal loss. It holds stress at 5 for 363 of 365 days, has 73 no-work days, 75 cold nights, 22% all-source nutrition and 195 zł arrears. Lublin-17 is similar (329 days at stress 5, 44 no-work days, 324 zł arrears). This is intended as a punishing corner, not a normal plan.

The candidate calibration table was rechecked after the household, money and food stages merged. Some outcomes moved from the earlier stage-13 branch table (for example year 1 Lublin-18 water 83→76%, power 71→65%, year 3 repair spend 325→605 zł, compact 2 high-stress days 14→11, decade high-stress days 9→34). The current table and the changed cases are documented in [Household calibration](SIMULATION.md#household-calibration).

## Known limitations and outstanding risks

- **80% food aspiration.** The compact one- and two-person plans reach 76–77% homegrown food. The earlier open-row setup reached about 86% with different switches.
- **20 h/week target.** The compact two-person plan peaks at 35.1 h/week with 11 high-stress days. One worker does the gardening, so the target is effectively a one-worker budget.
- **Unpriced backup heat.** Electric backup draws mains power with no usage charge beyond the fixed bill. The new-household run repairs the heater on day 1056, but the model can still delay that 280 zł repair while backup is available. A tariff would be an invented coefficient.
- **Stress and recovery.** Compact 1 has 7 high-stress days and reaches maximum stress 5; the adverse corner stays at stress 5 almost all year. These are model outcomes, not clinical guidance.
- **No local validation.** No Lublin-area soil, weather, yield, price, wear or stress coefficient is measured for this build. The nutrition references are sourced; the practical coefficients are invented or derived and provisional.
- **Missing costs.** Dental care, seasonal illness, mental health, coping with stress, accidents and fires are disclosed planning scope, not priced in household budgets or risk estimates.
- **Long histories are slow.** A 3,650-day `book:goalDay` save is 58,334 bytes and restores in about 13.5 s in Chromium here (3 years: 20,009 bytes and 3.4 s). No input is lost and the save fits comfortably, but the page is not interactive during the replay.
- **The tested branch is not a release.** Merging, tagging and public deployment are left to the user's release instructions.

## Deferred scope

These are not hidden gaps in the tested game; they are scope left for a later decision.

- **Healthcare and household emergencies** — dental care, seasonal illness, mental health, coping under pressure, accidents and fires. Reason: the current release checks disclosure, but reliable event, cost and recovery coefficients are still planning work in [PLAN.md](PLAN.md#planned-healthcare-costs-and-household-emergencies).
- **Sensor and solar-drying experiments** — optional experiments at the end of the roadmap. Reason: advance one only when a comparison shows a household decision worth teaching.
- **City life and land acquisition** — a separate first-stage simulation. Reason: this release is one household already on the land.
- **New unnamed scope** — add a numbered slice to the living checklist before changing it. Reason: the checklist is the only progress record.
