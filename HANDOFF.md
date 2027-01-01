# Aeroaquaponic — start here

Continue from the **tip** of [handoff/current-progress](https://github.com/kino6052/self-sufficiency-diary/tree/handoff/current-progress). The original game snapshot was `662bc9a`. Keep subsequent commits. Leave `main` unchanged.

## Release candidate

The game source tested for release is revision `e8f1cf3` (Node `v24.22.3`). This branch is a tested candidate, not a published release: nothing is merged to `main`, tagged or deployed. The checklist through 14.3 is complete; 14.4 is the final release decision and is closed in the documentation commit that follows the verified candidate. See the [release notes](game/RELEASE-NOTES.md) for tested runs, limitations and deferred scope, and [simulation limits](game/SIMULATION.md#limits-and-unattainable-targets) for the model evidence.

The full check passes 316 game tests and 199 sandbox tests. A clean `npm ci && npm run build:game` reproduces the standalone `dist/index.html`; the offline package was tested from a single copied file with network disabled, export, reload and import.

## Give the next AI this instruction

> Read AGENTS.md and HANDOFF.md. Run `npm run --silent plan -- --list`. The 08–13 candidate and 14.1–14.3 are complete; if the user names new work, add a numbered slice to the checklist before implementing it. Keep the game playable and the evidence current. Follow the user’s current scope if they name a different task.

## Start small

Use Node 24 and run commands from the repository root. On a fresh machine clone with `git clone --branch handoff/current-progress https://github.com/kino6052/self-sufficiency-diary.git`, enter the checkout and run `npm ci`. In an existing checkout, inspect `git status -sb` and preserve local work.

- `npm run --silent plan` prints just the next slice. `npm run --silent plan -- --list` shows progress. `npm run --silent plan -- 08.1` opens a specific slice.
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
