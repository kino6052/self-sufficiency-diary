# On the land · Living specification

## Clarity on every screen

Show one decision first. Give the concrete reason it matters and the constraint that changes the choice. Keep costs, deadlines, safety limits and uncertainty beside the action. Explain blocked choices and show the immediate result after acting.

Keep the diary personal and brief. Put history, worked examples, sources and detailed assumptions one click away. On a phone, check whether a newcomer can identify the situation, the next decision and its consequence without reading the full diary. Apply this to every new or revised sandbox and lesson.

## Purpose and boundaries

Rehearse the decisions involved in achieving a Unit of Self-Sufficiency. Begin on the property. City life, finding land and purchasing it belong to another simulation. A successful run should eventually produce practical material the player can check against their own property, including quantities, schedules, equipment lists, maintenance and unresolved assumptions.

Measure each need separately over time. Track food, water, sanitation, shelter, heat, energy, health, relationships, belonging, curiosity, creativity and purpose. Aim for zero compulsory monetary spending. Distinguish home production, reciprocal help, skilled earnings and purchases. A purchased part paid for with freelance work still creates a cash requirement. Record labor, replacement intervals, suppliers and consequences of interruption. Examine what remains of the week for friends and pleasure. No single victory threshold.

Modern knowledge and sophisticated tools are welcome. Compare a tool's time savings with acquisition, upkeep, power, repair skills and replacement parts. Include AI as an in-world resource through authored consultations. The game must run locally with no remote model, network calls or live data dependency.

## Long-term simulation model

[Household simulation design](SIMULATION.md) distinguishes the simplified experiments from the planned multi-year model. Keep scenario data configurable, including names, relationships, timing, costs and quantitative assumptions. Stable IDs identify entities independently of their display names. A simple diary should expose the consequences of interacting systems through one decision at a time.

## Starting conditions

| Configurable dimension | Initial scenario |
|---|---|
| Location | Eastern Poland, provisionally near Lublin. Future coordinate-based offline regional data with manual overrides and provenance |
| Property | Small house, well, grid power, cellular coverage and a small grocery nearby |
| Household | One adult living alone. Later support partners, children and groups |
| Background | Educated urban beginner. Separate theory, practice, tool familiarity, professional skills and confidence |
| Finances | Configurable savings, expenses, possessions, work options and skills. Finite savings and occasional skilled work are provisional |

Regional averages cannot establish the condition of a well or the drainage of a particular plot. Generate or configure those separately. The opening exercise fixes these circumstances and starts April 17, two weeks after moving in. Dates and shopping quantities are illustrative.

## A day in the diary

1. Read a short first-person observation grounded in the current situation. Show occasional monochrome drawings with meaningful details. Keep routine indicators out of the diary.
2. Consider doing nothing, postponing a project, borrowing, asking for help, buying, investigating or trying the smallest useful experiment. Let the player pick one priority and change their mind. A curriculum supplies learning opportunities. Situational hints reflect deadlines, uncertainty and current needs. Neither should dictate the answer.
3. Select contextual actions. Each takes time. Research can consume a morning. Mistakes can cost materials and seasons. Established routines compress into larger actions. Unfamiliar equipment, conditions or failures can reopen individual steps. Allow manual expansion.
4. Leave time for fiction, films, social life, meals and sleep. Model effort, soreness, attention, anxiety, confidence, loneliness, pleasure and purpose through a small set of variables and authored observations. Personality influences hesitation and overresearch. Test that a day of rest is viable.
5. Keep dated observations intact even after beliefs change. Optional player notes have no effect on rules. Close the day with unresolved questions and an optional next step. A retrospective distinguishes evidence available then, discoveries since, remaining uncertainty and possible recovery. Continue after setbacks. Support ordinary saves and loading. No dedicated rewind or timeline branching.

## Knowledge and discovery

Keep world facts, evidence, beliefs and recognized questions separate. An unrecognized question initially has no menu entry. A familiar action uses a defined default. A discrepancy, reading, conversation or experiment can reveal a new choice. The optional inspector explains underlying conditions, model simplifications and causes without teaching the character anything. The diary only uses evidence the character has encountered.

Index the same offline material by need, system, project and question. Reading unlocks distinctions. Practice builds competence, with transfer only where conditions match. Eventually allow teaching others. Avoid forcing a failure when observation could reveal the assumption sooner.

### Example to author next

The player estimates consumption from purchases minus remaining stock. A neighbor later recalls receiving a bag. Preserve the earlier diary estimate. Offer a new action to reconcile transfers, waste and opening stock. If the quantity given away is unknown, keep a range or mark it unresolved. A second measurement period can reduce uncertainty. This pattern also works for fuel and stored water.

## Fidelity and evidence

| Kind of assumption | Example | How to handle it |
|---|---|---|
| Scenario | Empty cupboard at move-in | Establish by evidence, allow future overrides |
| Model | Two weeks projected across 52 weeks | Label the extrapolation and disclose limits |
| Hidden practical assumption | Everything missing was eaten | Offer investigation and revised decisions |

Use detailed causal rules when the player can learn a transferable decision. Approximate weather, plant growth, finances and fatigue at the coarsest useful resolution. Compress travel, meals and routine work when they introduce no meaningful choice. Use deterministic seasonal inputs. Record units, region, date, source and uncertainty for practical figures. Never silently promote a fictional fixture to real guidance.

The primary practical reference is the supplied 2019 edition of *The Self-Sufficient Backyard* by Ron and Johanna Melchiore. The field guide points to related pages in the 266-page PDF. Its original exercises and simulated quantities are separate from the authors’ examples. Verify local applicability before publishing advice. Use original prose and drawings. Keep reference books outside version control.

- [Aeroaquaponic](https://github.com/kino6052/aeroaquaponic-book/blob/master/book.md) informs the goal and role of technology.
- [GROW](https://kino6052.github.io/personal-blog/hidden-assumptions-game.html) informs how actions reveal hidden choices.
- [Tic-tac-toe case study](https://kino6052.github.io/personal-blog/metaphysics-of-code.tic-tac-toe.usecase.html) informs the separation of behavior and presentation.

## Implementation and authoring

Use plain serializable data and synchronous pure TypeScript functions. Express behavior in terms of what the person does. The same state and choice always produce the same next state. Keep storage, browser events, layout and illustration in the UI. Run whole scenarios without rendering. Keep authored examples near the behavior initially. Extract reusable data when a second scenario demonstrates the shared structure.

For each new lesson record its stable identifier, triggering observation, hidden default, evidence that reveals it, available actions, time and resource changes, diary wording, uncertainty, sources and a test for a counterexample. Check which details must stay unknown. Keep authoring simple until repetition justifies tooling.

Start with a failing behavioral example. During development run focused tests and quick sanity checks. Reserve the full regression run for pushes. Test causal outcomes independently from exact prose where possible.

## Delivery order and acceptance

**Current development priority.** [Independent sandboxes](SANDBOXES.md) come first. Exercise and revise each mechanic separately before connecting it to the stages below.

**Opening exercise, implemented.** One receipt, one stock check, conditional annual estimate, optional leisure or overnight pause and two endings. One local autosave. No simulated cultivation yet.

**1. Food diary.** Track purchases, opening and closing stock, waste, gifts, cost and portions across several foods. Revise a belief without changing past entries. Compare alternatives before deciding whether to grow anything.

**2. First 30 days.** Add household setup, dated plans, personal notes, library, optional inspection, recovery and ordinary save slots. Introduce property observations, shopping, rest and uncertainty. A player can spend the month investigating and deferring without being forced to plant.

**3. One complete potato cycle.** Investigate planting stock, site, soil, timing, tools and available labor. Try a small plot. Track weather, care, problems, harvest, losses, storage and next season's planting stock. Compare usable output, external inputs, expense and hours with actual household consumption. Include a disappointing harvest and a playable recovery.

**4. Expand after validating the cycle.** Add regional datasets and more household configurations, then water, heating, repairs, building and community exchanges. Reuse proven mechanics.

## Open decisions

- Which edition of the primary book will supply practical references?
- Which regional data can be redistributed offline and at what resolution?
- Which starting budget, recurring bills and skills fit the default scenario?
- Which decisions deserve a full procedure after the first potato cycle?

## Self-directed learning and AI across the household

Treat learning as a recurring use of discretionary time throughout the game. Watching an instructional video, saving a syllabus, working through a lesson, applying it, checking an observation and maintaining a searchable knowledge base each take time. Allow curiosity, entertainment and social life alongside instrumental study.

The in-world AI is a central tool for deciding what to investigate, finding gaps in local evidence, comparing options and producing reusable instructions. Show the assumptions and sources behind important answers. Preserve older advice for later comparison. The assistant cannot use hidden world facts. A search index can lag behind the player's knowledge. Personal annotations remain private to the diary and separate from structured evidence.

Model the costs of connectivity, cached materials, local language models, testing, maintenance, backup and recovery. Allow knowledge acquired with AI to remain useful without it. Keep the software itself deterministic and offline. The winter experiment is the first implementation. As domains connect, carry forward the same library and maintenance history, with practical competence tracked separately from access to information.
