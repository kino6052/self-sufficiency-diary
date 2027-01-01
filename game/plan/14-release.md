# 14 Finish the diary and verify release

## 14.1 Read it like a book

**Outcome** · A new reader understands what happened, why it matters and where to look next.

**Start** · `game/template.html`, `diary/mount.ts`, `reader.ts`, `writing.ts`, `illustrate.ts`, `chart.ts` and `simulation/book.ts`. Run `entries`, `book` and `trends` tests.

- Read an actual first fortnight
  - [x] Open the offline file in a fresh browser profile at phone and desktop widths. Autopilot starts, pause works and the latest entry stays in view. Check reduced motion and keyboard controls.
  - [x] Read the first crop, a mistake, a rest day and a monthly bill. Edit repetition and unexplained numbers. Use a subject emoji only where it aids scanning. Preserve private notes verbatim.
- Take over
  - [x] During writing, hide choices and prevent double actions. Test skipping, then confirm the small menu returns after the entry. Read earlier entries without being pulled to the bottom.
  - [x] Choose a manual action, plan tomorrow, write a status entry and resume playback. Ensure one choice gives one effect. Check chart dates, labels, units, keyboard selection and a text equivalent.
  - [x] Test large text, long configurable names and a long history. Record any clipped controls or inaccessible information and verify fixes offline.

Proof game/tests/{entries,book,trends}.test.js (19 passing) · offline Chromium file:///dist/index.html at 390×844 and 1280×900: fresh profiles autoplay, pause holds, Escape skips the typing and the controls return, the latest entry stays fully in view, and double click adds one action (normal and reduced motion); reduced motion paints the full paragraph with no typed spans · year-ten 3,650-day fixture restored in 0.6 s, showed the last ten entries, and the earlier anchor stayed at 104.6→104.2 px; the first fortnight shows the first crop, a near-mistake, chores and the monthly bill, with private notes still verbatim · a paid editing job, a pump planned for tomorrow and status:balance each added one path id; keyboard Enter selected the first chart week, changing the caption and values (0% home food, 0 min garden, 5/5 stress, 65 zł) and the weekly label/range date now agree on the end year; the rest line reads “A film and a quiet evening. I feel less wound up.” · fixed the weekly hint date inconsistency, a 48-character village name clipping a report paragraph at 390 px (overflow-wrap on p) and the same clipping in the notebook map summary (overflow-wrap on summary), and a reduced-motion double click that added two days (300 ms inert lock with no typed spans); verified 0 horizontal overflow at 390 px and at 200% desktop zoom.

## 14.2 Leave with a useful personal plan

**Outcome** · After a season I can export what I learned and what I still need to verify.

**Start** · `diary/mount.ts` → `history` and Review & export, `simulation/status.ts`, `seasons.ts`, `returns.ts`. Run `entries`, `balance` and `returns` tests.

- Use the existing export
  - [x] Audit the exported diary for dates, units, notes, source references and underlying multi-day receipts. Keep export local and make inclusion of private notes clear.
  - [x] Add any missing practical summary of land, seasonal tasks, inputs, equipment service dates, recurring bills and unresolved assumptions. Distinguish realized quantities from estimates.
- Verify usefulness
  - [x] Trace one decision back to its original observation, cost and outcome. Check a first-week export with no annual evidence and a multi-year export with shortages.
  - [x] Open the downloaded file offline, compare totals with the same saved diary and confirm exporting spends no time or money. Keep a readable diary separate from a reloadable save.

Proof game/tests/journal.test.js · fresh Lublin-18 seven-day diary and 1,095-day run; offline Chromium on dist/index.html · the export includes the practical plan, realized-versus-estimate labels, private-note choice, dates, units, source links and action/day receipts; totals match review(s), the long run reports shortages and annual figures, and export leaves the state unchanged · the downloaded on-the-land.md reopened offline and matched 14 live review lines while time ("Day 1 · 400 zł") and the saved diary stayed unchanged; the readable .md and the reloadable .json save are separate controls.

## 14.3 Protect offline play and old diaries

**Outcome** · The player can stop, back up and resume without losing a season.

**Start** · `simulation/saves.ts`, `engine.ts`, `diary/mount.ts`, `game/build.js`, `scripts/tests/{boundaries,offline}.test.js`.

- Prove replay
  - [x] Keep a small synthetic pre-change save fixture with expected state. Compare uninterrupted and restored runs after a pending action, monthly bill, service failure and adaptation transition.
  - [x] Check invalid input, unavailable storage and an interrupted import. Preserve the active diary. Ensure debug copies cannot overwrite the source and practice saves never enter the game.
- Prove packaging
  - [x] From a fresh install run `npm ci` then `npm run build:game`. Copy only `dist/index.html` to an empty directory. Disable network access, open via file URL, play, export and reload. Inspect browser errors.
  - [x] Check the long-run save size, restore time and navigation on the test device. Record values and address any lost input, failing save or unusable delay.
  - [x] Build sandboxes separately. Reopen the game. Confirm its entry, data, local imports and saved slots still work independently.

Proof game/tests/{replay,projects}.test.js (6 passing) and the full check (316 game + 199 sandbox tests) · `npm ci` on an export of 9c3675f, `npm run build:game`, only `dist/index.html` copied to an empty directory and Chromium offline at 390 px: paused autoplay, wrote a status entry, exported a playable JSON (path 1) and a readable MD (11,839 B), reloaded with the slot still at path 1, imported the JSON into an empty profile (new active slot, path 1), with 0 page errors and 0 HTTP(S) requests · broken JSON left the date and both entries unchanged; a blocked storage read started a fresh session with “Session only · storage unavailable. Export to keep changes.”, a mid-session write failure kept the active diary (entries 1→2) and reported session-only, debug copies cannot rewrite their source and a practice save is rejected by the game · 365/1,095/3,650 `book:goalDay` paths are 9,059/20,009/58,334 bytes and restore in 1.1/3.4/13.2 s in Node; the 3,650-day save restored in Chromium in 13.5 s (3,651 entries, 40 seasons), earlier anchor 104.6→104.5 px, latest jump 61.7 px, 390/390 width and 0 page errors — the decade wait is a limitation, with no lost input or failed normal save. After `npm run build:sandboxes`, the game entry reopened with its slot still at path 1, while a soil page saved `garden-v1-soil-*` keys independently and reloaded with 0 errors.

## 14.4 Make the release decision

**Outcome** · Someone starting from a clean checkout can reproduce the candidate and its limitations.

- Check scope and evidence
  - [x] Run `npm run --silent plan -- --list`. Resolve unfinished required slices and stale Proof lines. List deferred items with reasons. Confirm the risk disclosure matches the actual model.
  - [x] Recheck the stage 13 comparisons against the candidate build. Inspect cases that changed. Record one normal run and one difficult recovery story with a reproducible seed and settings.
- Validate delivery
  - [x] Run `npm run generate`, inspect generated changes, run `npm run check`, `git diff --check` and the offline smoke test from 14.3. Record commands, counts and any platform limitations.
  - [x] Refresh the README entry point, concise release notes, handoff and outstanding risks. Include the tested revision, how to reproduce the build and known limitations.
  - [x] Verify the tested candidate revision on the remote after pushing. Close this step in a documentation commit with its hash. Distinguish a tested branch from a published release. Leave merging, tagging or public deployment to the user’s release instructions.

Proof - `npm run --silent plan -- --list` shows 08.1–14.4 complete. Deferred scope and reasons are listed in the release notes; the stale stage 13.2 and 13.3 proofs were corrected. Stage 13 recheck at e8f1cf3 (Node v24.22.3) updated the household table and changed cases; normal compact 1 Lublin-18 three-year and difficult recovery new-household Lublin-18 three-year (heater stop day 959, 76 backup nights/171 kWh, repair day 1056 for 280 zł) runs are recorded with settings. At verified candidate b35c564, `npm run generate` left no diff, `npm run check` passed 316 game and 199 sandbox tests, and `git diff --check` was clean. The standalone index.html (1,403,801 bytes, SHA-256 f7e3549…68fc) built with fresh `npm ci` from the identical game source was played offline from an empty directory, exported JSON/Markdown, reloaded and imported with 0 page errors and 0 network requests. README, release notes, HANDOFF, PLAN and SIMULATION were refreshed with tested revision, reproduction, limitations and deferred scope. Origin `handoff/current-progress` was verified at b35c564; this closing documentation commit records it. Not merged, tagged or deployed. Platform: Linux, Node v24.22.3, Chromium; the 3,650-day save restores in 13.5 s.
