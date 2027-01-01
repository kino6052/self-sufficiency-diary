# 18 Read the diary and decide whether to release

## 18.1 Make the next entry easy to follow [Medium]

**Outcome** · I can read the default diary like a book and understand one decision at a time.

**Start** · `diary/mount.ts`, `diary/reader.ts`, `simulation/book.ts`, `game/tests/entries.test.js`. Use the three paths from 17.4.

- Read real entries
  - [x] Inspect the first fortnight, the wait for harvest, one bill, a mistake, a recovery and a seasonal review. Identify repeated filler, unexplained numbers and conflicting advice. Preserve one short human observation, cause and next choice when relevant.
  - [x] Use occasional topic emojis, legible notebook styling and a small diagram or chart only where it clarifies a change. Put detailed arithmetic in the existing status or receipt. Check examples before and after without changing simulation outcomes.
- Verify attention and control
  - [x] Offline at phone and desktop widths check entry focus, hidden choices during writing, gradual return, reduced motion, keyboard, pause, manual action, saved note and reload. Verify the history stays readable and no duplicate action fires.

Proof entries.test.js, transition.test.js and [offline check](../REVIEW.md#verification-and-recommendation) · Read early entries, first mistake, potato receipt, bills, treatment and annual review. Verified single keyboard advance, animation and reduced motion at phone and desktop widths.

## 18.2 Leave with a practical plan [Medium]

**Outcome** · I can explain what worked here, what I still buy and what I should check next.

**Start** · `simulation/journal.ts`, `status.ts`, `diary/chart.ts`, `diary/mount.ts`, `game/tests/replay.test.js`.

- Read the same decision in three places
  - [x] Compare one diary entry, its progress chart and the Markdown export. Verify dates, units, household size, nutrition, external purchases, bills, peak hours and stress against the same history. Fix mismatches and label missing data.
  - [x] Show one improvement, one reason to stop and one affordable next check. Verify the relevant offline guide entry is findable. Keep estimates and omitted risks visible without adding a new dashboard.
- Prove continuity
  - [x] Export playable JSON, import into an empty profile, continue manually and resume the reader. Verify private notes, plan, totals, version and chart agree. Test a long diary and report measured reload delay.

Proof trends.test.js, replay.test.js and [Chromium](../REVIEW.md#verification-and-recommendation) · Dated nutrition, work, cost and stress readings export with the diary. Guide page 114, note, JSON import, continuation and 1,096-day reload passed.

## 18.3 Review the candidate independently [Extra High]

**Outcome** · A release decision rests on observed play and reproducible evidence.

**Start** · Read the proof lines for stages 15–18, `game/RELEASE-NOTES.md` and the short calibration table. Inspect changed code only as needed.

- Challenge the evidence
  - [x] Recreate the old-save failure, three-resident water case, travel receipt and garden review independently. Compare results against expected outcomes. Try one unreported seed and one interruption during a pending plan. Reopen failed leaves with reproduction steps.
  - [x] Read an ordinary default run through at least three years and compare it with compact and adverse runs. Explain which choices improved independence, which costs rose and where the reader stopped. Reject gains based on hidden setup changes or metric shortcuts.
- Verify delivery
  - [x] On a clean export run `npm ci`, `npm run generate`, `npm run check` and verify no generated drift. Run `git diff --check` in the checkout. Copy the standalone HTML into an empty folder. Check offline play, manual takeover, export, reload, old saves and sandbox isolation.
  - [x] Record revision, commands, actual results, unresolved risks and a release or hold recommendation. Update handoff, release notes and README consistently. Keep any failing requirement open. Leave merging, tagging and publication to the owner.

Proof Clean archive 2c27d1f · 55 game/tooling and 26 sandbox test files passed. Reproduced the earlier replay failure, rechecked household boundaries, seed 19, interrupted plan and standalone file. [Decision](../REVIEW.md#verification-and-recommendation) recommends offline playtesting. No publication.
