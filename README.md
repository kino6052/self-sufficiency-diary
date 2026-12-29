# On the land

An offline, first-person diary about learning to live on a small property in eastern Poland.

## Play one household

With Node.js 24, run `npm ci` and `npm run build`. Open **`dist/on-the-land.html`**. This is the complete standalone game file. It runs offline, including the authored AI replies and 48 readings.

Read the latest diary entries and choose what happens next. **Write a note** adds your own words in sequence. **Choose another task** opens all actions and their costs. Try a soil check, clear one bed, plant and see what happens after rain. **Plan a break or repeat chores** advances time. **Notebook** holds the household balances, field guide, map, reviews, saves and starting settings. Use **Review & export** to take a playable save to another device.

**Plan one thing** lets you check the forecast and leave a specific job for tomorrow. The next entry compares the weather with the prediction. Your job stays on the page until you do it, move it or cross it off. Planning never spends the task’s materials. **Work ahead** pauses for the reminder.

Use a modern browser with import map support. The HTML file contains its own code, font and readings.

The game starts on 17 April with one adult in a fictional village. The growing, utility and cost estimates are teaching assumptions. They are not local forecasts or care instructions.

## Practice separately

Open **`dist/guide.html`** for the reference guide and sandbox collection. The last twelve experiments are also available in `dist/experiments.html`. Their saves and supplies stay separate from the continuous game. Earlier standalone pages described below are practice tools.

[Playable increments](PLAN.md) · [Living design](SPEC.md) · [Simulation rules](SIMULATION.md)

The handwritten pages use [Caveat](https://github.com/google/fonts/tree/main/ofl/caveat), bundled under the [SIL Open Font License](assets/caveat/OFL.txt). Edit `src/notebook.css` and rebuild to change the paper and ink across all offline pages.


## Follow fruit through winter

Open [Fruit Through Winter](dist/pantry.html) or continue from the Sunday harvest ledger. Compare your own stock, neighbour exchanges, shopping time and unmet demand from October through February.

## Follow a harvest through the kitchen

Open [Harvest Week](dist/kitchen.html) or start with [The Five-Year Orchard](dist/orchard.html) and choose the kitchen in year five. Predict how much fruit will reach winter storage, then check the Sunday ledger.

## Try an apprenticeship

Open [Before the First Hive](dist/bees.html) or continue from a finished chicken rota. Fit supervised learning around garden work and prior commitments. Try calling before spending time on the trip.

## Rehearse a weekend away

Open [A Weekend Away](dist/rota.html) or choose the chicken chapter in the guide. Rehearse a week before committing to animals. Check who can actually reach the house and how much time you owe next week.

## Generate a village

After building, open `dist/compost.html`. Expand **New world** and enter any seed up to 80 characters. The same seed and generator version produce the same village. Try **Map and history** to see how earlier floods and repairs changed the journey to the shop. Use **Names and simulation settings** to make a custom copy.

Play all five chapters from this entry to carry decisions forward. You can also start directly at `orchard.html`, `access.html`, `glass.html` or `aqua.html`. A direct start recreates the setting with fresh resources. Saves are local to each entry point and browser. Use the village list to return to a previous run. Test the generator and rules with `node tests/world.test.js`.

## Browse the field guide

With Node.js 24 and npm, run `npm ci` and `npm run build`. Open `dist/guide.html`. This portable file includes 48 original lessons, nine planning calculators, the opening diary and all sandbox pages. No server or network is required. Use **Book** to connect your local 266-page edition of *The Self-Sufficient Backyard*. Choose the PDF again after reloading. External reading links are optional.

Try searching for “storage”, then open the shared harvest lesson through either branch. Use **My notebook** to export notes as Markdown before moving the file or switching browsers. Local storage depends on browser policy. The guide and practice games have independent progress.

[Guide organization and authoring](GUIDE.md)

## Play the opening exercise

With Node.js 24 and npm, run `npm ci` once and `npm run build`. Open `dist/index.html` directly. You can copy that single file to an offline device. Browser storage keeps one automatic save where permitted. Moving the file or switching browsers may leave that save behind.

Check a receipt, weigh the contents of the cupboard, take time off, then choose a small experiment or more observation. The exercise ends at that decision. The full month, growing cycle and configurable world are planned.

## Develop

Write a failing example for a decision first. Run `node --test --test-name-pattern=receipt tests/diary.test.js` for a focused check. Use `npm run build` for a typed browser build. Before pushing, run `npm run check` for all regressions and the build, then smoke-test the offline file including reload.

The household uses [state](src/home/state.ts) and [actions](src/home/engine.ts). The original receipt exercise uses [src/diary.ts](src/diary.ts). Try them without a browser from the project directory.

```sh
node --input-type=module -e "import {start,choose} from './src/diary.ts'; console.log(['cupboard','receipt','estimate'].reduce(choose,start()))"
```

## Play the independent sandboxes

Open `dist/sandboxes.html` after building. Each experiment has two versions accessible from the menu above the title. Progress is stored separately for each version. Start over clears only the selected version. The inspector shows fictional parameters and hidden causes. The ordinary diary save is independent.

Try **Four mornings at the barrel**. Water both groups each morning. Repeat with the same rainfall arriving one day later. Then try a spare bucket or prioritize seedlings. Compare overflow, total shortage and seedling shortage.

See [the experiment plan](SANDBOXES.md) for coverage, testing and integration.

## One seedling

Open `dist/grow.html` after building. This independent game runs for 21 mornings. Switch rooms at the top to try a different starting pot. Try the same first action in the kitchen and the study and compare the next two mornings. Read guides to discover more choices. Each room remembers its own decisions and private notes in local browser storage.

The inspector contains spoilers. All growth rates, thresholds and weather are fictional teaching assumptions. The game provides no species-specific growing instructions. To work on the pure model, run `node tests/grow.test.js`.

## The silent tap

Open `dist/pump.html` after building. Five incidents begin with a dry kitchen tap. Read records, find the plumbing sketch, write a theory and decide how much evidence you need before booking a visit. Consult the technician’s notebook to compare explanations. Each incident has its own local save. A backup container can change the outcome of lunch independently of the diagnosis.

The equipment, service fees and instrument readings belong to the exercise. All repair work stays off-screen. Run `node tests/pump.test.js` for a focused logic check.

## Two boards

Open `dist/bed.html` after building. Choose a site, select a piece and mark a length. Changing a mark is free. Cutting changes the available stock permanently within that run. Try a loose fit before fastening the corners. The three sites retain independent cutting lists and progress.

Run `node tests/bed.test.js` for the focused model checks. The exercise explores dimensions and resource planning. It omits structural design and tool operation.

## One thing today

Open `dist/day.html` after building. Play Friday through Sunday in three independently saved weekends. Choose a priority, ask what would happen if it waited, or set it aside for the day. Checking the forecast, walking around the property and talking to Ania can change which decisions make sense.

The latest entry and known deadlines stay in view. Open **Other choices** to switch tasks or take a break. The day’s diary keeps earlier entries.

For a comparison, spend Friday researching the bed, then restart and first find out what Ania needs. Look at the difference in Sunday’s diary. Use `node tests/day.test.js` for focused checks.

## Four pegs

Open `dist/skill.html` after building. Three sites each have four layouts. Move the rear pegs in 5 cm increments, measure the strings and decide when the bed matches its rectangular template. Predict the result before checking if you want to compare confidence with performance.

You can read a guide, ask Ania for hints or work independently. Practising another set keeps previous results and learned techniques. Reset clears only the selected site. Run `node tests/skill.test.js` for focused checks.

## The first walk

Open `dist/land.html` after building. Three properties each have their own three-day visit, sketch and notes. Walk by clicking a reachable location or choosing a path. Find a trial plot with morning and afternoon sun, no visible puddles after rain and a route within reach of the hose. A pencil mark is provisional. Return to another plot to move it.

Try visiting the meadow before and after the first night. The old owner’s claim stays in the notebook as you gather evidence. Run `node tests/land.test.js` for focused checks.

## Twelve Sundays

Open `dist/money.html` after building. Spend twelve weeks on the property with three different combinations of savings, payment delays and utility bills. Compare immediate tutoring income with translation invoices, check the cost of a freezer repair and consider how much time to promise a neighbor.

Use the preview to compare a choice before committing. The dotted forecast includes known expenses and confirmed payments only. Each autumn has a separate ledger, diary, notes and local save. Run `node tests/money.test.js` for focused checks.

## The hungry gap

Open `dist/food.html` after building. Allocate ten-square-metre beds to four foods. Check the household’s receipts against its food log, choose storage and follow the pantry through two growing years. Compare the second spring with the first. Revise a completed run to see whether the next plan reduces grocery purchases.

Energy and protein percentages describe only the four recorded ingredients. They cannot establish nutritional adequacy. The game uses rounded illustrative weights. For background on food composition, see the [USDA energy tables](https://www.nal.usda.gov/sites/default/files/page-files/Total%20Kcal.pdf) and [FoodData Central dry bean records](https://fdc.nal.usda.gov/food-search/?query=kidney+beans+mature+seeds+raw&type=SR+Legacy). The planner runs offline. Run `node tests/food.test.js` for focused model checks.

## The winter notebook

Open `dist/winter.html` after building. Each of three houses has eight months of decisions, August through March. Ask the in-world AI about fuel before checking the house. Compare its answer with one based on your verified, indexed field notes. Budget free evenings for study, model upkeep, friends and fiction. Save an offline lesson before the connection fails.

The course, videos, downloads and AI are deterministic simulations. The standalone HTML makes no external requests. The game never reads personal text notes into the simulated model. Run `node tests/winter.test.js` to check the learning and winter rules.

## The borrowed drill

Open `dist/community.html` or search the guide for “commitment”. You have 90 minutes each evening. A lesson for Marek and a tool return to Ania both fall on Wednesday. Try changing a date, preparing ahead or doing the call for Marek. By Friday you’ll see who can help get Sunday’s apples home. Each of the three neighborhoods saves separately.

## Ask the AI

Open `dist/ai.html` or search the guide for “crate”. Four properties get the same advice about buying crates for 48 kg of apples. Try ordering immediately, then restart and check the numbers. The simulated assistant runs offline. Each property saves its own progress.

## Study and household dependencies

- **My AI Homestead Assistant** in `dist/assistant.html` compares five evenings with a paid service, a local model, a paper table or hand calculations.
- **My Second Brain** in `dist/archive.html` follows a garden measurement from a private note to a searchable record and a purchase.
- **My Dependency Map** in `dist/dependencies.html` replays three ordinary morning tasks under the same outage before and after preparation.

Run `node tests/study.test.js` for focused checks. The scenarios and AI responses are simulated offline.

## From the first month to the first harvest

- **The First Thirty Days** in `dist/month.html` starts on 17 April. Compare a quiet month with limited savings or a wet garden. Check dates before committing an evening. Resting and deferring planting are valid choices.
- **A Complete Potato Season** in `dist/season.html` follows three fictional plots through January. Compare a 4 m² trial with an 8 m² bed, then reconcile harvest, losses, planting reserves and food purchases.

Run `node tests/month.test.js` and `node tests/season.test.js` for focused checks. The scenarios have independent saves. Nothing transfers between them yet.

## Learning, practice and automation

- [Learning from Scratch](dist/learn.html) gives you two 45-minute sessions. Choose what to save before losing reception and what to measure at the bench.
- [The Missing Skill](dist/practice.html) gives you three rounds with a measuring jug. Try copying a demonstration, then measure again when the flow changes.
- [Automate or Do It Myself?](dist/automate.html) compares six weeks of hand watering with a timer. Check both time spent and water delivered.

Build first or open the exercises from the guide. Each has three independent scenarios. Run `node tests/learning.test.js` for focused checks.

## Decisions at home

- [The Unnecessary Project](dist/project.html) asks whether four crates really need a new rack. Test the cupboard before cutting a refundable kit.
- [The Exhausted Homesteader](dist/pace.html) follows five evenings of labelling seed packets. Compare your running count with Friday’s inspection.
- [Living Alone](dist/alone.html) gives you seven evenings for friends, solitude and drawing. Try the same week with different preferences.
- [The Annual Review](dist/annual.html) starts with a prediction and a meal record. Check how much you grew, lost and received before planning the next spring.

Build first or open the exercises in the field guide. Each has three scenarios with separate progress. Run `node tests/life.test.js` for focused checks.

## Linked garden

Open `dist/soil.html` and continue through the calendar, harvest and seed records. Each chapter also opens independently from the guide. Expand **Names and scenario settings** to edit people, property, crops, timing, quantities, prices and assumptions. Applying changes restarts only the selected scenario in that entry point. The hidden parameters are marked as spoilers.

Run `node tests/garden.test.js` for focused checks. [Household simulation design](SIMULATION.md) describes what runs today and the proposed full model.
