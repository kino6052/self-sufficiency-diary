# The field guide

The guide is a companion for learners. It can also be used without playing any game. The first release focuses on decisions in the existing experiments. The reading index covers all 17 chapters of the supplied book. Each chapter has one dedicated field study. Additional lesson references are listed separately. The PDF, source extracts and learner notes stay outside the repository.

## Organization

The local consciousness ontology project informed the shared topic structure, expandable browser, stable identities and separate treatment of evidence. The guide implements these ideas in TypeScript. It does not import the consciousness taxonomy or modify the ontology project.

- `sandboxes/src/guide/model.ts` holds a rooted topic graph. The parents of a topic represent broader topics. The entries of a topic point to lessons. A lesson can occur in several places. All paths lead to the same lesson ID and progress record.
- `shared/guide/content.ts` holds lessons, reading prompts, source records, chapter starting pages, ordered learning paths and practice mappings. Keep IDs stable when changing titles.
- Needs, systems and projects are alternate indexes. Prerequisites are a separate directed relation. Related links can form cycles. Chapter order does not impose prerequisite order.
- `sandboxes/src/guide/ui.ts` handles navigation, the personal notebook and embedded practice. Quiz results, bookmarks and self-reported practice are separate. They do not alter character knowledge.

## Add a lesson

Start with a decision the learner can make. Write a field observation, a worked example with units, a question with an explanation and an exercise. Indicate which assumptions belong to the simulation. Check the book pages in the 2019 edition and give a reading prompt. Use supplementary sources for claims that need local or current verification. Record a region when a reference depends on it.

Add the lesson to at least one topic and learning path. Link related decisions and optional prerequisites. Select a practice page. When a Field notes lesson needs a specific exercise, set the matching lab ID in the practice launcher. Test with `node tests/guide.test.js`, then run `npm run check` before pushing.

The builder validates lesson placement, prerequisites and reading prompts, and embeds the compiled practice documents in a single HTML file. The optional local PDF picker uses browser object URLs. No document content is transmitted or indexed. Search covers authored lessons and personal notes. Page jumps depend on PDF viewer support.

## Chapter studies

Choose **Chapter skills** to browse the 17 exercises in book order. Record a prediction before revealing the assumption. Use the field notes for later observations and calculations. Both are exported in the notebook. The prerequisite list follows dependencies in study order, and reverse links point to lessons that use the skill.

The chapter studies live in `shared/guide/studies.ts`. The [chapter map](CHAPTERS.md) distinguishes what the current games demonstrate from possible future scenarios. Regenerate it with `node chapters.js` after changing study content.
