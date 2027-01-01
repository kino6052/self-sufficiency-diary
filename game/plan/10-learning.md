# 10 Learn, investigate and remember

## 10.1 Let the local assistant explain one household decision

**Outcome** · A beginner with a suspicious well can ask what is known, what is missing and the next useful check.

**Start** · `simulation/adviser.ts`, `school.ts`, `backyard.ts`, `household.ts` and `shared/learning/desk.ts`. The `shared/` path starts at repository root. Run `fieldwork`, `backyard` and `household` tests.

- Keep the evidence boundary
  - [x] Create two wells with identical observations and different hidden sources. Assert the same question, available choices, cost, preview and advice before the lab result.
  - [x] Select only dated observations, saved references and known equipment. Mark unknowns. Exclude private diary text and debug-only fields.
- Connect evidence to action
  - [x] Add a short authored answer and one available next check. Reuse existing lab, treatment, retest and purchased supply actions. A suggestion alone can never certify water.
  - [x] After a result arrives, preserve the old answer and expose what changed. Verify stale, missing and contradictory evidence, plus no network or power. No real API calls.

Proof game/tests/adviser.test.js · Lublin-18, two wells with different hidden sources · same pre-report question, choices, cost, preview and advice; lab result exposed as a changed situation with the old answer kept; stale, missing, contradictory, no-network and no-power cases marked; save replay matches

## 10.2 Turn a failed guess into a transferable skill

**Outcome** · The first failed fix can teach the player how to investigate the next similar problem.

**Start** · `simulation/fieldwork.ts`, `practicalSkills.ts`, `seminars.ts`, `backyard.ts` and `diary/mount.ts`. Reuse `fieldwork`, `practicalSkills` and `seminars` tests.

- Follow one hidden assumption
  - [x] Use wilting or a failed irrigation pass. Write a counterexample with the same visible symptom and a different cause. Give inspection a real time cost.
  - [x] Let the player inspect, act, postpone or ask for advice. Keep the result hidden until observation. Apply lost minutes, resources and mistake stress once.
- Close the loop
  - [x] Link the diary outcome to a verified guide page, then a later independent practice attempt. Credit successful application separately from reading, downloading or guessing.
  - [x] Test transfer on a fresh seed, a wrong repeated answer and a mastered skill. The reader must be able to defer study for rest and resume it later.

Proof game/tests/fieldwork.test.js · same symptom and different causes with a 5 min inspection; a guess reports next morning and costs water, 15 min and stress once; an evidenced fix with the field reading verifies guide p. 100 and later patches transfer on Lublin-18 and Lublin-21; a wrong repeated answer never verifies; the tired reader defers field:read and takes it later

## 10.3 Keep a usable offline library through an outage

**Outcome** · Losing the local model leaves learned skills and saved material usable.

**Start** · `shared/learning/desk.ts`, `shared/guide/`, `simulation/school.ts`, `actions.ts`, `book.ts` and `diary/mount.ts`. Check existing `study:*` actions before adding any.

- Trace the existing learning chain
  - [x] Build one replay from saving a syllabus through studying, practice, indexing, backup and restore. Identify the first broken link. Keep successful paths as tests.
  - [x] Model stale versus current evidence and maintenance due. Display a short reason for unreliable advice and a way to inspect the underlying reference without the model.
- Test degraded operation
  - [x] Interrupt connectivity and power independently. Charge time and energy only for real work. A damaged index cannot destroy prior knowledge or make unavailable sources appear.
  - [x] Verify the reader can choose a book, cached lesson or leisure. Restore from a saved game mid-outage. Browse the guide offline and return to the same entry.

Proof game/tests/learning.test.js · Lublin-18 chain syllabus → saved/watched lessons → heatCheck/count → verify/index → download/test/backup → 30 days → restore; stale notes and the monthly check show reasons; no-network or no-grid study charges only a completed session (45 min, 30 Wh); a blocked session changes nothing; a cleared index keeps notes and reading and rebuilds only verified notes; the reader picks book, cached lesson or leisure; an offline restored diary keeps its guide entry

## 10.4 Check the guide as a learning tool

**Outcome** · A real learner can tell what was observed, what the game assumed and where to check a claim.

**Start** · `game/SPEC.md` → Fidelity and evidence, `simulation/backyard.ts`, `seminars.ts`, `shared/guide/`. Run `backyard`, `seminars` and `scripts/tests/offline.test.js`.

- Audit existing content before authoring
  - [x] Sample one lesson each on soil, water, heat, storage and equipment. Verify the original book page or seminar provenance where accessible. Flag inaccessible sources explicitly. Never invent a citation.
  - [x] Keep English summaries brief and original. Separate regional applicability, game coefficients and observed facts. Keep source documents outside the repository.
- Verify retrieval
  - [x] Test stable topic IDs, renamed crops and residents, empty search and a missing reference. No dead links or hidden answers. Show one practical next observation per topic.
  - [x] Trace a topic from the daily entry to a reference to a changed action to its retrospective. Record any remaining source limitations for release.

Proof game/tests/guide.test.js · soil, water, heat, storage and tools carry observed facts, regional scope, game assumptions, a next observation and explicit unchecked book/seminar status; IDs are unique, internal references resolve, empty search returns all, answers stay hidden, name changes do not alter retrieval; advice → water reference → learn:water → well:test → next-day status preserves the changed answer
