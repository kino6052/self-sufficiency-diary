# Aeroaquaponic

Use modern tools and knowledge to make a homestead manageable.

**Play** — Open `dist/index.html` after running `npm ci` and `npm run build` with Node.js 24. The file itself is the offline game. No server required.

**Historical candidate** — The tested game source is revision `e8f1cf3`; the verified candidate commit is `b35c564` on branch `handoff/current-progress` (Node v24.22.3). This is a tested branch, not a published release: nothing is tagged, merged or deployed. A clean `npm ci && npm run build:game` produces the standalone file. `npm run check` passes 316 game and 199 sandbox tests, and `npm run calibrate` reproduces the recorded comparisons. See the [release notes](game/RELEASE-NOTES.md) for values, known limitations and deferred scope.

**Develop** — Start at [game/src/main.ts](game/src/main.ts). It mounts the [diary](game/src/diary/mount.ts). The [simulation](game/src/simulation/engine.ts) applies actions without a browser. See the [rollout](game/PLAN.md) and [simulation rules](game/SIMULATION.md).

**Continue development** — Read the [handoff](HANDOFF.md). Run `npm run --silent plan -- --effort` for the next batch on the [living checklist](game/PLAN.md). Release is on hold pending stages 15–18, beginning with old-save recovery.

**Known limits** — Compact plans reach 76–77% home food against the 80% goal; the two-person compact plan peaks at 35.1 h/week against 20 h; backup heat lacks a usage price; no local Lublin measurement validates the coefficients; a decade-long save takes about 13.5 s to restore here. See [limits and unattainable targets](game/SIMULATION.md#limits-and-unattainable-targets) and the [release notes](game/RELEASE-NOTES.md).

**Deferred** — [Healthcare costs, mental health, stress-related drinking and smoking, accidents and fires](game/PLAN.md#planned-healthcare-costs-and-household-emergencies) remain outside household budgets and risk estimates. The sensor and solar-drying experiments remain optional, and city life and land acquisition are a separate first-stage simulation.

## Find a simulation rule

Run `npm run --silent needs` for the overview or `npm run --silent needs -- water power` to see pressures, responses, dependencies, settings, files and tests together.

Edit [needs and rules](game/src/needs/catalog.ts) or [settings and bounds](game/src/needs/settings.ts). Run `npm run generate` to refresh [bindings](game/src/needs/generated.ts). The game build also regenerates and type-checks them. The catalog describes interactions. The simulation modules still own action timing, state changes and rules specific to those modules.

## Goal

Meet essential needs while leaving time and attention for life outside the property. Use **Write a status entry → Is the work worth it?** to weigh independence against labour, spending, shortages and stress. [Compare both garden plans](game/SIMULATION.md#protecting-evenings). Tap the score under the latest entry to see the shares of food, water, heat and electricity supplied on the property. The score starts after the first night and covers up to 365 completed days. **Write a status entry → Self-sufficiency so far** records a snapshot. See the [formula and assumptions](game/SIMULATION.md#self-sufficiency-index).

## Can I switch off?

Open the health line for stress alongside physical fatigue. **Write a status entry → What’s on my mind** records current pressures, tomorrow’s outlook and how many recent evenings felt free. A novel, a visit or a film can help. A short plan can put one nonurgent job aside. [How mental load works](game/SIMULATION.md#mental-load).

## Learn from The Self-Sufficient Backyard

Open **Notebook → Field guide → The Self-Sufficient Backyard**. Search by topic or printed page number. Try **114** for mulching. The reader spends 20 minutes on a relevant lesson when the household can spare the time. The book works without internet or electricity. **Garden skills** shows how many lessons match work completed since reading. [How the book guides decisions](game/SIMULATION.md#the-self-sufficient-backyard).

## Learn online and practise offline

Open **Notebook → Field guide → Gardening seminars**. Search by topic, such as “mulching” or “seedlings”. Download the course in the diary, study a case and choose a response under the newest entry. **Write a status entry → Garden skills** counts solved cases, retries and field applications. The game itself works offline.

Once you solve a case, try the task listed on its guide page. The next morning, check your notes or trust your first impression. Two successful reviews on separate workdays earn mastery. **Garden skills** compares time spent reviewing with minutes saved. [How practice works](game/SIMULATION.md#practical-skills).

In **Garden plans · 2,000 m²**, choose a beds-only plan and use **Starting investment** to compare keeping an extra 1,500 zł with buying a push seeder and wheel hoe from that same budget. See [the three-year comparison](game/SIMULATION.md#garden-seminars).

## When leaves droop

**Pause & take over → Look closer** lets you inspect the patch or try a fix. Check the next morning’s entry. **Write a status entry → Fieldwork and mistakes** shows labour, peak weeks and failed attempts. [Field assumptions](game/SIMULATION.md#fieldwork-and-mistakes) are configurable for new households.

## Grow a year of food

Open **Notebook → New household → Garden plans · 2,000 m²**. Choose **Open rows** for one or two residents. Each gets 16 beds and 510 m² of rain-fed rows. One worker does the gardening. **Aim for 20 h/week** spreads planting, buys drip lines when affordable and postpones flexible jobs. Uncheck it to compare the original schedule. **Is the work worth it?** reports peak hours and, with pacing enabled, days without garden work. For a beds-only comparison choose **Protect evenings** (60 beds) or **Full annual plan** (93 beds). Read from arrival or replay to the third anniversary. The preset starts with substantial equipment and space. It uses the usual nutrition targets. **Write a status entry → A year of food** shows the land split and harvest in the open-row plans, or bed estimates and missing ingredients in the beds-only plans. See [the assumptions](game/SIMULATION.md#annual-garden).

Choose **Year three with garden tools** to compare the same property with drip irrigation and a lit vertical spinach rack. **Fieldwork and mistakes** counts time spent on both. [Garden tools](game/SIMULATION.md#garden-tools) explains what the comparison measures.

## Read or play

New diaries open in **autopilot**. Pick a reading speed or use **Next page**. The first fortnight advances one day at a time. Later pages can cover up to seven quiet days. Expand **Daily record** for actual actions, costs and events. Reading pauses when you open the notebook or inspect an entry. Reloaded diaries wait for **Read on**.

**Pause & take over** reveals the manual choices. Autopilot uses the harvest first, buys groceries when supplies run low and takes paid work to cover costs. It can exchange help for food if buying falls through. Compare the annual food sources and expenses to see what remains dependent on outside supplies.

**Write a status entry → Rehearse preserving tomatoes** compares winter meals through February. New diaries save surplus by default. Older diaries keep their previous routine until you switch. Check **Home & supplies** for tomatoes at risk and empty jars.

**Write a status entry → Rehearse a food year** compares two plans under the same weather. Continue either future in a new diary or switch plans today. **What I ate** compares homegrown and total coverage of weekly energy, protein, fat and vegetable targets. Change the targets in household setup. [How food is scored](game/SIMULATION.md#nutrition).

**Write a status entry → Next door** shows the neighbour’s pump and spare stock. Borrow and return a spare under **Neighbours & evenings**. A late replacement may leave the neighbour without a pump.

## Manual play

Read the latest diary entries and choose what happens next. **Write a note** adds your own words in sequence. **Choose another task** opens all actions and their costs. Try a soil check, clear one bed, plant and see what happens after rain. **Plan a break or repeat chores** advances time. **Notebook** holds the household balances, field guide, map, reviews, saves and starting settings. Use **Review & export** to export a readable Markdown diary (with a separate choice about private notes) or a playable save for another device. The readable diary is for keeping and printing; the playable save is the file to reload.

**Plan one thing** lets you check the forecast and leave a specific job for tomorrow. The next entry compares the weather with the prediction. Your job stays on the page until you do it, move it or cross it off. Planning never spends the task’s materials. **Work ahead** pauses for the reminder.

New entries appear word by word. Tap the diary or press Escape to finish immediately. Reduced motion skips the animation. Export your save from the old file before moving to a new file location if your browser keeps local saves separately.

## Development

| Goal | Command |
|---|---|
| Test one feature | `node --test game/tests/entries.test.js` |
| Check and build the game | `npm run check:game` |
| Build the separate [practice collection](sandboxes/README.md) | `npm run build:sandboxes` |
| Check both projects before pushing | `npm run check` |

The game builds from `game/`, `shared/` and `scripts/`. Practice can reuse household rules. Only practice loads experiment setups. The two save formats are kept separate. Compiled modules stay in `.build/`. When upgrading from the old flat build, the first build preserves the old dist directory under `.build/previous-*/dist/`.

The handwriting uses [Caveat](shared/assets/caveat/OFL.txt).

## Try a project

Under **Choose another task → House & tools**, order boards, receive the delivery and borrow a drill. Frame the store, return the drill and finish by hand later. Check **Write a status entry → Beds & building** for progress.

Under **Notebook → Debug mode**, open a separate debug copy. Use the **Debug** button to inspect the simulation, see action costs and blockers, or edit selected resources. Edits are recorded in the copy and bypass normal accounting. The copy skips writing animations. Switch back to your original diary with the saved diaries selector.

## Rehearse winter

Choose **Write a status entry → Rehearse winter → Compare both winters**. Read the results without spending the day. Immediately below the comparison, choose either March outcome to play it in a new save. Switch back through **Notebook** to try the other outcome.

## Pump maintenance

Open **Write a status entry → Equipment & spares** for the wear and service record. **Rehearse pump maintenance** compares two 30-day routines and lets you continue either one in a new diary. To service the pump yourself after use, choose **Choose another task → Water & power → Service the pump early**.

## Spare deliveries

Under **Choose another task → Water & power**, buy locally or order a spare by phone. Track it under **Write a status entry → Equipment & spares**. If mud stops the van, collect it at the bridge or wait for a clear morning. **Rehearse spare deliveries** compares ordering ahead and waiting for a diagnosis.

## Take a trip

Choose **Pause & take over → Plan a break or repeat chores**. Check a 7- or 14-day trip, prepare the property or leave. The diary shows what happened and suggests a first task on return. [Trip assumptions](game/SIMULATION.md#leaving-the-property)

Under **Prepare before leaving**, study mulch or fit and fill a gravity tank. The [watering model](game/SIMULATION.md#watering-during-a-break) tracks connected beds, available water, filter clogging and dry days.

## Grow fruit over several years

In **Garden plans**, select open rows and check **Add apple tree and currant bushes**. The first harvest takes at least one winter. Use **Write a status entry → Orchard and fruit bowl** to check planting years, pruning, ripe servings and losses. [Orchard assumptions and results](game/SIMULATION.md#orchard)

## Check soil after ten years

In **Garden plans**, pick open rows and **See year ten**. Uncheck **Rotate rows and compost residues** to compare the same land without automatic row care. **Write a status entry → Soil and compost** shows where the field is running down. [Rules and ten-year results](game/SIMULATION.md#soil-and-compost)

## Test a difficult season

Choose **Garden plans → Seasonal risks** and compare the same household with no additional events, the default 40% chance per event, or every risk scheduled each year. Check **Write a status entry → Village & weather**. [Rules and ten-year comparisons](game/SIMULATION.md#seasonal-risks)
