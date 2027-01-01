# Aeroaquaponic — AI handoff

Continue on [handoff/current-progress](https://github.com/kino6052/self-sufficiency-diary/tree/handoff/current-progress) from `662bc9a`. Keep main unchanged.

```sh
git clone --branch handoff/current-progress https://github.com/kino6052/self-sufficiency-diary.git
cd self-sufficiency-diary
npm ci
npm run build:game
```

Use Node 24+. Open `dist/index.html` offline. Read `AGENTS.md` and use targeted searches and short excerpts. Run `npm run needs` for the compact simulation map.

## Priorities

- One deterministic, English-language diary about a beginner already living on land in eastern Poland. Autopilot reads like a book. Preserve manual play and save replay. Keep practice sandboxes separate.
- Balance independence with rest, stress and recurring costs. Show diminishing returns. Prefer purchases when affordable. Aim for roughly 80% home food on 2,000 m² using open rows and up to 20 beds per person.
- Keep the handwritten feed central. Use short first-person entries, sparse subject emojis and small charts. Ship a playable increment each time.

## Code and next step

- Start at `game/src/main.ts`. Keep UI in `game/src/diary/`. Under `game/src/simulation/`, see `engine.ts` for actions, `day.ts` for day close, `book.ts` for autopilot and `saves.ts` for replay.
- Latest work includes recurring microgreens, upgrade planning, household stress and weekly fitness adaptation. See `projects.ts`, `effort.ts` and `mind.ts`. Rates are simulation assumptions.
- Stage 8 is underway. Suggested next increment from `game/PLAN.md` is to extend drip-line service history to another major device. Track time and cost, give autopilot a repair decision and show the result in the diary. Consult relevant sections of `game/SIMULATION.md`. Healthcare and accidents remain backlog.

## Workflow

Write a focused failing test first. Edit typed rules and settings in `game/src/needs/catalog.ts` and `settings.ts`. Run `npm run generate` and commit generated changes. Use focused checks during development, e.g. `node --test game/tests/adaptation.test.js`. Before pushing, run `npm run check`. The snapshot passed 405 tests and an offline browser reload check. Preserve past decisions in old saves. Ask one question at a time if needed.
