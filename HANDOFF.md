# Aeroaquaponic — start here

Continue from the **tip** of [handoff/current-progress](https://github.com/kino6052/self-sufficiency-diary/tree/handoff/current-progress). The original game snapshot was `662bc9a`. Keep subsequent commits. Leave `main` unchanged.

## Work by reasoning effort

Run `npm run --silent plan -- --effort` to see unfinished assignments in order. Each **Next** or **Then** heading starts a batch. Set the model’s reasoning effort to that heading. The command only prints recommendations. It cannot change model settings.

## Give the next AI this instruction

> Read AGENTS.md and HANDOFF.md. Run `npm run --silent plan -- --effort`. Work through the first batch in order. Use `npm run --silent plan` to read one assignment at a time. Verify each change, update the checklist and record evidence. When the effort changes, report the next ID and effort for handoff. If a prerequisite fails, leave it open with a reproduction and resume instruction.

**Review status** · Stages 08–14 closed at candidate `b35c564` (game source `e8f1cf3`, Node 24). A later review found old-save replay failures, household accounting errors and a permanent garden cap after downsizing. Stage 15 tracks these findings. The [candidate notes](game/RELEASE-NOTES.md) and [simulation limits](game/SIMULATION.md#limits-and-unattainable-targets) are the comparison baseline. Keep the release on hold through independent review.

## Start small

Use Node 24 and run commands from the repository root. On a fresh machine clone with `git clone --branch handoff/current-progress https://github.com/kino6052/self-sufficiency-diary.git`, enter the checkout and run `npm ci`. In an existing checkout, inspect `git status -sb` and preserve local work.

- `npm run --silent plan` prints just the next slice. `npm run --silent plan -- --list` shows progress. `npm run --silent plan -- 15.1` opens a specific slice.
- [Rollout](game/PLAN.md) explains scope and stage order. [Specification](game/SPEC.md) defines the experience. Search [simulation notes](game/SIMULATION.md) by heading. Read short excerpts only.
- `npm run --silent needs -- warmth` locates relevant rules and tests. Checklist paths beginning `simulation/`, `needs/` or `diary/` are under `game/src/`. Test names such as `household` mean `game/tests/household.test.js`. Sibling source filenames refer to the same directory. Command paths start at the repository root.

## Keep the game recognizable

One deterministic offline diary about learning to live on land in eastern Poland. Begin after arrival. Preserve default book-like autopilot, manual choices, private notes, retrospective and replay. Keep practice sandboxes and their saves separate. Short English entries lead, with occasional subject emojis, small diagrams and charts. Purchases and useful technology are welcome. Weigh independence against labour, stress and time to live. Roughly 80% home food on 2,000 m² is an aspiration.

## Work one slice at a time

1. Read the outcome and inspect existing behavior. If already implemented, prove it and close the gap in coverage or documentation. Avoid duplicating systems. Ask one question at a time for unresolved decisions that affect scope.
2. Reproduce the gap with a focused failing scenario. For example, `node --test game/tests/household.test.js`. For audit tasks, capture the starting evidence instead. Preserve meaningful assertions.
3. Keep plain serializable state and deterministic logic under `game/src/simulation/`. Follow `state.ts` → `actions.ts` → `engine.ts` → `day.ts`. Route the reader through the same legal actions in `book.ts`. Keep UI under `game/src/diary/`. Start at `game/src/main.ts`.
4. Parameterize names, limits, costs and timing. Edit typed `needs/catalog.ts` and `needs/settings.ts`, run `npm run generate` and commit generated changes. Label estimates. Save files replay actions. Check `saves.ts` before changing defaults, action IDs, availability or page boundaries. Verify old choices still replay.
5. Run focused tests and `npm run build:game`. Open `dist/index.html` offline. Try manual play, reader mode, the relevant status entry and reload. Compare resource changes against the test. Record which checks actually ran.
6. Update the matching Markdown file in `game/plan/`. Tick verified leaves only. Replace `Proof pending` with one line beginning `Proof ` followed by test path, seed or fixture, observed result and browser outcome. Example format only, `Proof <test> · <setup> · <observed change> · <reload result>`. Leave interrupted work unchecked and add a brief Resume line with the blocker and next action. Reopen a regressed leaf and revise stale evidence.
7. Run `npm run --silent plan` again. Commit the checklist with the change. Before a push run `npm run check` and `git diff --check`. Report the slice ID, evidence, remaining limitations and next ID. If asked to continue, repeat with the next slice.
