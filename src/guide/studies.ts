import type { Lesson } from './content.ts'

export type FieldStudy = Lesson & {
  chapter: number
  skill: string
  assumption: string
  prompt: string
  practice: string
  future: string
  lab?: string
}

export const fieldStudies: FieldStudy[] = [
  {
    chapter: 1,
    id: 'baseline',
    title: 'Which parts of my old routine came with me?',
    need: 'Time',
    system: 'Planning',
    project: 'First week',
    pages: [7, 8, 11, 12],
    game: 'dependencies',
    refs: [],
    requires: [],
    related: ['priority', 'review'],
    skill: 'Taking a household baseline',
    assumption: 'Moving onto land has already reduced my dependence on shops and services.',
    intro:
      'Walk through yesterday from waking to sleeping. For every comfort you used, ask who supplied it and what you would have done if it had been missing.',
    steps: [
      'Choose one ordinary hour. List the services behind breakfast, heating, messages and travel.',
      'Mark each item as supplied at home, exchanged, purchased or unknown. Multiple labels can apply.',
      'Choose one dependency you would like to understand better. Record the time and money it currently costs before trying to replace it.',
    ],
    example:
      'The well is mine. My morning tea still depends on a powered pump, a working kettle, purchased tea and somebody who can repair the pump.',
    task: 'Draw a line from one breakfast item to its suppliers. Add a question mark where your knowledge ends.',
    question: 'Which record would let you measure progress next autumn?',
    answers: ['A photograph of the new house', 'A dated week of actual purchases and chores'],
    correct: 1,
    why: 'A dated baseline lets you compare the same activities across seasons.',
    prompt:
      'Look for a difficulty that earlier experience helped the authors anticipate on a later property.',
    practice:
      'Trace the services behind three morning tasks, then replay the same outage with a fallback.',
    future: 'Carry limited reserves into a second day and account for replenishment.',
  },
  {
    chapter: 2,
    id: 'sequence',
    title: 'What must happen before I order materials?',
    need: 'Time',
    system: 'Planning',
    project: 'First week',
    pages: [13, 15, 18],
    game: 'bed',
    refs: [],
    requires: ['priority'],
    related: ['bed', 'cash'],
    skill: 'Sequencing a project',
    assumption: 'Everything on my shopping list is needed before I can begin.',
    intro:
      'A shopping list can hide decisions that still need evidence. Work backward from the first useful result to find a smaller starting point.',
    steps: [
      'State the result in observable terms. “I can reach every plant” is easier to test than “garden done”.',
      'Put each task on a slip of paper. Draw arrows only where one output is needed by the next task.',
      'Find the cheapest test that could eliminate an entire branch of purchases. Do that before placing an order.',
    ],
    example:
      'A string outline reveals that a path would solve the access problem. A timber order, a fastener choice and a soil delivery all disappear from this week’s plan.',
    task: 'Make a five-task dependency sketch. Circle the first decision that would be expensive to reverse.',
    question: 'Which step belongs before ordering a custom frame?',
    answers: ['Test the footprint and reach', 'Choose paint for the frame'],
    correct: 0,
    why: 'Testing the footprint can change whether a frame is needed at all.',
    prompt:
      'Find a decision on the authors’ sketch that depends on another location being fixed first.',
    practice:
      'In Two boards, measure before cutting. Compare the cost of reversing a pencil mark and a cut.',
    future:
      'Cancel a project when a prerequisite proves that a simpler alternative meets the need.',
  },
  {
    chapter: 3,
    id: 'routes',
    title: 'Where should the things I use every day live?',
    need: 'Time',
    system: 'Land',
    project: 'Map the property',
    pages: [22, 27, 28],
    game: 'land',
    refs: [],
    requires: ['survey'],
    related: ['access', 'kitchen'],
    skill: 'Comparing recurring routes',
    assumption: 'The shortest line on a map is the route I will take when carrying something.',
    intro:
      'A daily walk can consume more time over a season than an occasional long trip. Measure the paths people actually follow.',
    steps: [
      'Trace the front door, tool store, tap and garden. Include gates and detours.',
      'Record round trips for one week and separate empty-handed walks from trips carrying supplies.',
      'Multiply round-trip minutes by trips per week. Test one reversible change and measure again.',
    ],
    example:
      'A three-minute round trip made twice daily takes 42 minutes a week. Saving one minute per trip returns 14 minutes each week.',
    task: 'Walk one common route. Record the place where a gate, step or missing tool causes a second trip.',
    question: 'Which measure best compares two storage locations?',
    answers: [
      'Distance to the property boundary',
      'Size of the shed',
      'Total weekly travel time for the same tasks',
    ],
    correct: 2,
    why: 'The number of visits changes the value of a small saving.',
    prompt:
      'Use the layout discussion to identify a destination someone must reach even in poor weather.',
    practice: 'In The first walk, trace a route around obstacles before measuring the hose run.',
    future:
      'Relocate a tool store and observe the cumulative cost of repeated trips in different weather.',
  },
  {
    chapter: 4,
    id: 'access',
    title: 'Can a delivery reach the place I need it?',
    need: 'Shelter',
    system: 'Land',
    project: 'Map the property',
    pages: [31, 32, 33, 34],
    game: 'land',
    refs: [],
    requires: ['survey'],
    related: ['routes', 'heat'],
    skill: 'Checking delivery access',
    assumption: 'A lane I can drive down in a car will also take a loaded delivery vehicle.',
    intro:
      'A delivery quote can end at the gate. Establish the actual handover point before committing to a load or scheduling help.',
    steps: [
      'On a sketch mark the agreed entrance, bends, gates, overhead obstacles and an alternative handover point. Leave unknown clearances blank.',
      'Ask the carrier what vehicle is proposed, what site information they need and where they agree to unload. Ask how wet weather changes that decision.',
      'Write down who will move material from the handover point, when and at what cost. Get a site assessment for uncertain access or road work.',
    ],
    example:
      'The supplier quotes 160 zł to the gate. A separate transfer costs 90 zł. Compare the 250 zł total with a smaller vehicle quoted at 220 zł to the shed.',
    task: 'Prepare a delivery enquiry with two possible handover points and a rain contingency.',
    question: 'What is still missing from a price for delivery to the gate?',
    answers: ['The cost and feasibility of the final transfer', 'The colour of the vehicle'],
    correct: 0,
    why: 'The destination in the quote defines how much of the journey has been covered.',
    prompt:
      'Find an example where the condition of an existing road mattered more than its presence on the property.',
    practice:
      'Use The first walk to distinguish a mapped connection from a measured route. The game models walking only.',
    future:
      'Negotiate a delivery location when rain changes access and the carrier cannot reach the shed.',
  },
  {
    chapter: 5,
    id: 'barrel',
    title: 'Where did the rainwater go?',
    need: 'Water',
    system: 'Water',
    project: 'Map the property',
    pages: [52, 53],
    game: 'sandboxes',
    lab: 'barrel',
    refs: [],
    requires: ['water'],
    related: ['survey', 'gap'],
    skill: 'Balancing a water store',
    assumption: 'The total rain collected over a week tells me whether the barrel will run dry.',
    intro:
      'The order of rain and withdrawals matters. A full barrel can spill water on Monday and leave a shortage by Thursday. This exercise uses garden water volumes only.',
    steps: [
      'Record capacity, opening litres and the time of each inflow and withdrawal.',
      'At each inflow, cap the running total at the barrel capacity. Record the difference as overflow.',
      'For a withdrawal, subtract only what is available. Carry the unmet quantity as a separate shortage.',
    ],
    example:
      'Start with 16 L in a 20 L barrel. A 12 L inflow spills 8 L. Drawing 8 L leaves 12 L. Reversing the events leaves 20 L.',
    task: 'On paper move a shower one day later without changing its size. Compare overflow and missed watering.',
    question: 'How much of the first 12 L inflow fits in the example?',
    answers: ['12 L', '4 L', '8 L'],
    correct: 1,
    why: 'Only 4 L of capacity remains before the shower.',
    prompt:
      'Identify the catchment and the store separately. What happens to water arriving after the store fills?',
    practice:
      'In Four mornings at the barrel, repeat the same watering pattern under both shower schedules.',
    future: 'Link barrel overflow and empty days to the water demand of planted beds.',
  },
  {
    chapter: 6,
    id: 'kitchen',
    title: 'Can the kitchen handle a whole harvest day?',
    need: 'Time',
    system: 'Building',
    project: 'Plan a food year',
    pages: [57, 58, 60, 61],
    game: 'day',
    refs: [],
    requires: ['routes'],
    related: ['storage', 'preserve'],
    skill: 'Mapping a household workflow',
    assumption: 'Enough shelf space means I have enough working space.',
    intro:
      'A kitchen has to support ordinary meals while produce arrives. Rehearse the route with empty containers before a busy day.',
    steps: [
      'Draw the route from the entrance through sorting, temporary staging and storage. Mark the surfaces needed for ordinary meals.',
      'Move empty crates through the sequence. Record interruptions and the maximum number of containers waiting at one time.',
      'Change one staging location or split a large arrival into smaller batches. Repeat the rehearsal.',
    ],
    example:
      'Three crates arrive each hour and only two leave the sorting table. After three hours three crates are waiting, even if the cellar is empty.',
    task: 'Sketch where an incoming crate waits when someone needs the table for lunch.',
    question: 'What happens if arrivals keep exceeding sorting capacity?',
    answers: ['More cellar shelves clear the table', 'The queue grows'],
    correct: 1,
    why: 'Storage space downstream cannot by itself increase the sorting rate.',
    prompt:
      'Trace a route between the entrance, kitchen and stored supplies in the floor-planning discussion.',
    practice:
      'In One thing today, protect time for a meal and see which tasks still fit. The room layout is a paper exercise.',
    future: 'Simulate a harvest queue competing with cooking, cleaning and ordinary family use.',
  },
  {
    chapter: 7,
    id: 'outage',
    title: 'Which tasks survive a day without power?',
    need: 'Shelter',
    system: 'Energy',
    project: 'Prepare for winter',
    pages: [62, 71, 72],
    game: 'winter',
    refs: [],
    requires: ['power'],
    related: ['water', 'evidence'],
    skill: 'Tracing service dependencies',
    assumption: 'Saving a digital file guarantees I can use it during an outage.',
    intro:
      'Start with a service you rely on. Trace every dependency back to its supply and mark shared points of failure.',
    steps: [
      'Make columns for laptop power, connectivity, local files and any required account. Fill one row for each task.',
      'On paper remove the network, then remove device power. Identify which tasks still work under each condition.',
      'Prepare one paper fallback and check it against a known example. Record when it will need updating.',
    ],
    example:
      'A downloaded model and its evidence index work during a cellular outage if the laptop runs. An uncharged laptop leaves the printed worksheet as the remaining route.',
    task: 'Pick a study question. List the evidence you would lose if your saved lesson opened but its linked document did not.',
    question: 'Which rehearsal checks whether a worksheet survives both failures?',
    answers: [
      'Stream the video again',
      'Save another link',
      'Use the paper copy alone to repeat a calculation',
    ],
    correct: 2,
    why: 'The rehearsal exercises the complete fallback without its original dependencies.',
    prompt:
      'Follow the authors’ example from appliance use to energy demand. Which additional assumptions enter when power must be stored?',
    practice:
      'In The winter notebook, create the worksheet before the outage and compare its use with a local model.',
    future: 'Track a shared power reserve across communications, lighting and study.',
  },
  {
    chapter: 8,
    id: 'orchard',
    title: 'Do I want all the apples in one week?',
    need: 'Food',
    system: 'Growing',
    project: 'Plan a food year',
    pages: [77, 78, 87, 88],
    game: 'food',
    refs: [],
    requires: ['usage', 'survey'],
    related: ['storage', 'preserve'],
    skill: 'Matching harvest windows to capacity',
    assumption:
      'The trees with the highest combined annual yield are the best choice for my household.',
    intro:
      'A household may value several smaller harvests more than one peak. Before buying trees, compare the calendar of fruit arrivals with time, storage and uses.',
    steps: [
      'Write down when your household actually uses fruit and how much it can handle in a busy week.',
      'Ask a local nursery about mature size, suitability for the site, pollination requirements and expected harvest windows. Keep uncertainties visible.',
      'Sketch an early, middle and late calendar. Include immature years and a low-yield year before estimating purchases avoided.',
    ],
    example:
      'Two varieties each deliver an illustrative 15 kg. If both arrive together and you can use or store only 18 kg that week, 12 kg needs another destination.',
    task: 'Draw a weekly calendar that includes one week away from home. Mark who could collect or receive the surplus.',
    question: 'What would most directly expose a harvest bottleneck?',
    answers: [
      'Compare weekly arrivals with weekly handling capacity',
      'Add up the annual kilograms',
    ],
    correct: 0,
    why: 'The annual sum hides the peak week.',
    prompt:
      'Compare the authors’ preferences for different apple seasons with the capacity of your own household.',
    practice:
      'The hungry gap lets you study timing and carryover with vegetables. Transfer the calendar method to fruit on paper.',
    future: 'Choose trees with different maturity dates and follow the orchard over several years.',
  },
  {
    chapter: 9,
    id: 'calendar',
    title: 'Can the next crop really fit in that bed?',
    need: 'Food',
    system: 'Growing',
    project: 'Start a garden',
    pages: [108, 109, 125, 126],
    game: 'food',
    refs: ['garden'],
    requires: ['yield'],
    related: ['gap', 'orchard'],
    skill: 'Scheduling shared bed space',
    assumption: 'A second crop can use the bed as soon as the first harvest starts.',
    intro:
      'A crop can occupy a bed long after the first picking. Track the date the space is clear enough for its next use.',
    steps: [
      'Draw one row per bed with weeks across the top. Mark the first and last expected picking dates.',
      'Include the time needed to clear and prepare the space. Compare that date with locally suitable planting windows.',
      'Move the first crop’s finish one week later. Choose a backup location, a smaller second planting or a deliberate gap.',
    ],
    example:
      'A bed is occupied through week 11. One week of turnaround makes week 13 the first open week. A second planting planned for week 12 needs a different slot.',
    task: 'Make a paper calendar for two crops and one bed. Identify the first conflicting week.',
    question: 'Which date frees the space for a second crop?',
    answers: ['First picking', 'Completion of clearing and preparation', 'First visible growth'],
    correct: 1,
    why: 'The next crop needs usable space. First picking does not guarantee that space is free.',
    prompt:
      'Read layout and succession together. Where does a planting date depend on another crop leaving the ground?',
    practice:
      'In The hungry gap, observe which crops compete for fixed bed area. Extend one bed into a weekly calendar yourself.',
    future: 'Allow overlapping sowing windows, delayed harvest and reassignment of beds.',
  },
  {
    chapter: 10,
    id: 'reach',
    title: 'Will I still want to tend this bed in August?',
    need: 'Time',
    system: 'Building',
    project: 'Build a bed',
    pages: [175, 176, 181],
    game: 'bed',
    refs: ['garden'],
    requires: ['survey'],
    related: ['bed', 'routes'],
    skill: 'Testing reach and access',
    assumption: 'Raising a bed automatically makes every part easier to reach.',
    intro:
      'Height changes one part of the job. Width, approach paths and the position of tools also determine whether routine tending is comfortable.',
    steps: [
      'Make a tabletop scale plan showing the bed, paths and any edge against a wall.',
      'Use a comfortable reach you have already measured. Shade the area reachable from each accessible side.',
      'Compare a narrower bed, two-sided access and a cut-in path. Record the trade between usable growing area and access.',
    ],
    example:
      'A 100 cm bed approached from one long side leaves a 50 cm strip beyond an assumed 50 cm reach. With access along both long sides the two zones meet.',
    task: 'Mark the places you could reach without entering a bed. Test a paper layout before changing any structure.',
    question: 'A fence blocks one side of a bed. What must be recalculated?',
    answers: ['The accessible growing area', 'The price of each seed packet'],
    correct: 0,
    why: 'The blocked side removes a whole approach route.',
    prompt:
      'Compare the access paths and shapes in the alternative garden layouts. Which areas can be reached from more than one direction?',
    practice:
      'Use Two boards to compare inside dimensions. Draw the reachable portions of each candidate on paper.',
    future: 'Let the player test a plan against adjustable reach, path width and tool position.',
  },
  {
    chapter: 11,
    id: 'seedlog',
    title: 'Can I trace a saved seed packet next spring?',
    need: 'Food',
    system: 'Growing',
    project: 'Start a garden',
    pages: [184, 185, 186],
    game: 'winter',
    refs: [],
    requires: ['question'],
    related: ['seed', 'evidence'],
    skill: 'Recording seed provenance',
    assumption: 'The familiar name on an envelope tells me everything I need to repeat the crop.',
    intro:
      'A packet label is a link to observations. Preserve what you know about its origin separately from predictions about a future crop.',
    steps: [
      'Give each lot a unique code. Record the crop, variety as supplied, source, season and plot. Keep the original packet information.',
      'List unanswered questions about the variety, crossing and whether the crop produces seed in the same season. Ask a knowledgeable local supplier for crop-specific guidance.',
      'Retain distinct lot identities. Record which observations are confirmed and which are guesses before deciding what to depend on next year.',
    ],
    example:
      'Two envelopes both read “beans”. Only one is linked to the early plot in your notebook. Pooling them would remove your ability to compare those histories.',
    task: 'Design a label that can still be understood if the digital catalog is unavailable.',
    question: 'How should you record a missing variety name?',
    answers: [
      'Infer it from colour',
      'Copy the closest packet',
      'Mark it unknown and retain the lot ID',
    ],
    correct: 2,
    why: 'Keeping the uncertainty visible prevents an observation from turning into a false pedigree.',
    prompt:
      'Find where the authors distinguish the identity of a crop from the time needed to obtain seed.',
    practice:
      'Use the winter assistant’s record-verification exercise to practise tracking sources. Seed records themselves stay in your notes.',
    future:
      'Follow labelled lots through successive seasons and discover the cost of a missing label.',
  },
  {
    chapter: 12,
    id: 'preserve',
    title: 'Which harvest can I realistically put away?',
    need: 'Food',
    system: 'Household supplies',
    project: 'Plan a food year',
    pages: [188, 189, 219, 220],
    game: 'food',
    refs: ['store'],
    requires: ['storage'],
    related: ['kitchen', 'orchard'],
    skill: 'Budgeting preservation capacity',
    assumption: 'A harvest forecast is also a forecast of food available in winter.',
    intro:
      'Compare the harvest with the capacity of each destination. A processing queue, a full store or an unavailable helper can change what is realistic.',
    steps: [
      'For one crop list fresh use, confirmed storage, gifts and other destinations. Keep all amounts on the same weight basis.',
      'Deduct existing stock from capacity. Include the time and equipment each option requires.',
      'Assign surplus once. Leave any unallocated amount visible. Use current authoritative food-specific instructions before carrying out a preservation method.',
    ],
    example:
      'From 30 kg arriving, 6 kg goes to meals, 12 kg fits in the store and 5 kg goes to a neighbor. You still need a plan for 7 kg.',
    task: 'Make a destination ledger for a hypothetical peak week. Repeat with one storage option unavailable.',
    question: 'An occupied 50 kg store already contains 35 kg. How much capacity remains?',
    answers: ['50 kg', '15 kg', '35 kg'],
    correct: 1,
    why: 'Only unoccupied capacity is available for the new crop.',
    prompt:
      'Compare the preservation choices with the household inventory on the following page. Which choices depend on seasonal labor?',
    practice:
      'Switch tomato preservation on and off in The hungry gap. Compare discarded amounts and purchases. The model uses fictional rates.',
    future: 'Simulate a weekly processing queue with equipment outages and household commitments.',
  },
  {
    chapter: 13,
    id: 'bees',
    title: 'What would I need to learn before keeping bees?',
    need: 'Community',
    system: 'Animal care',
    project: 'Plan recurring care',
    pages: [233, 234, 238, 239],
    game: 'day',
    refs: [],
    requires: ['question', 'priority'],
    related: ['flock', 'review'],
    skill: 'Planning a supervised apprenticeship',
    assumption: 'Owning equipment means I am ready to manage a colony and count on honey.',
    intro:
      'Start by finding out what a beginner would need to recognize and who could help. Treat the first season as a learning commitment when comparing it with buying honey locally.',
    steps: [
      'Read the introduction and make a glossary of unfamiliar equipment and responsibilities. Mark each item you have only seen in a video.',
      'Ask an experienced local beekeeper about supervised training, seasonal workload, site constraints and applicable local requirements. Record who will confirm each answer.',
      'Build a first-year calendar with training, backup help and a zero-harvest budget. Compare it with supporting a local producer.',
    ],
    example:
      'A planned course overlaps your busiest garden week. A second supervised date would remove the conflict. An equipment discount does nothing to resolve it.',
    task: 'Prepare three questions for a local mentor. Keep the exercise on paper and leave colony handling to appropriate supervised training.',
    question: 'Which assumption is most useful to test before buying equipment?',
    answers: [
      'That you have access to competent help when needed',
      'That every season produces the same surplus',
    ],
    correct: 0,
    why: 'Mentoring and available time can be checked before a commitment. Harvests remain uncertain.',
    prompt:
      'Read the chapter opening for the authors’ own experience level. Compare it with the expectations for the first season.',
    practice:
      'Use One thing today to test a conflict between a time-sensitive commitment and an optional project. The game does not model colonies.',
    future:
      'Schedule supervised learning, neighbor consultations and seasonal workload before deciding whether to start.',
  },
  {
    chapter: 14,
    id: 'flock',
    title: 'Who takes care of the chickens when I am away?',
    need: 'Community',
    system: 'Animal care',
    project: 'Plan recurring care',
    pages: [242, 245, 246, 249],
    game: 'money',
    refs: [],
    requires: ['priority', 'cash'],
    related: ['bees', 'review'],
    skill: 'Making a care rota',
    assumption: 'If I can fit routine care into an ordinary week, I can sustain it every week.',
    intro:
      'Before acquiring animals, make a responsibility calendar. A steady routine still needs cover during illness, travel and bad weather.',
    steps: [
      'From the chapter list responsibilities for housing, supplies and routine observation. Get local animal-care guidance on the actual tasks and schedule before making commitments.',
      'Make a fictional seven-day rota with each required visit assigned. Label every unconfirmed helper as a gap.',
      'Remove your own availability for a weekend. Check the backup person’s agreement, competence, access and escalation contacts. Include recurring purchased inputs in your budget.',
    ],
    example:
      'A neighbor has agreed to Saturday morning only. Marking the whole weekend as covered would conceal every other required visit.',
    task: 'Write a handover sheet with named contacts, supplies and a space for the last completed check. Do a desk rehearsal before considering a flock.',
    question: 'Which visit is covered?',
    answers: [
      'Any visit with a neighbor nearby',
      'One a prepared caretaker has explicitly accepted',
    ],
    correct: 1,
    why: 'Proximity alone does not establish availability, knowledge or agreement.',
    prompt:
      'Scan housing and recurring supplies separately. Which obligations continue even in a week with no useful output?',
    practice:
      'In Twelve Sundays, accept a commitment to Ania and see the hours disappear from the next week. Build the care rota separately.',
    future:
      'Model a recurring care rota, a helper cancelling and the option to postpone acquiring animals.',
  },
  {
    chapter: 15,
    id: 'compost',
    title: 'How much finished compost can I count on?',
    need: 'Food',
    system: 'Land',
    project: 'Start a garden',
    pages: [254, 255, 256],
    game: 'bed',
    refs: [],
    requires: ['soil'],
    related: ['bed', 'yield'],
    skill: 'Separating available material from future supply',
    assumption:
      'The volume of garden residues on hand is the volume of finished material available for the next bed.',
    intro:
      'Keep incoming garden residues and finished material in separate inventory columns. Future supply can remain uncertain when a planting deadline is fixed.',
    steps: [
      'Sketch where ordinary garden residues originate and where finished material would be needed. Record trips and available space.',
      'Measure only material already assessed as ready for its intended use. Leave future output as an estimate with a review date.',
      'Compare the available amount with the project allowance. Decide which part can wait if the estimate proves optimistic.',
    ],
    example:
      'A plan calls for 60 L of finished material. You have 25 L confirmed and an unfinished pile of unknown output. The unresolved amount is 35 L.',
    task: 'Write an inventory line for each material state. Do not assign an assumed conversion factor to the unfinished pile.',
    question: 'Which number belongs in today’s available stock?',
    answers: ['All incoming volume', 'An expected future amount', 'Measured finished stock'],
    correct: 2,
    why: 'Future availability and current inventory must be counted separately.',
    prompt:
      'Identify stages in the authors’ description where both the state of the material and the time remaining change.',
    practice:
      'Use Two boards to observe a material shortfall. The game’s soil volume represents total fill, not a compost application rate.',
    future: 'Track uncertain completion dates and compete for limited storage and transport time.',
  },
  {
    chapter: 16,
    id: 'tools',
    title: 'Should I borrow, rent or buy this tool?',
    need: 'Income',
    system: 'Building',
    project: 'First week',
    pages: [259, 260, 261],
    game: 'sandboxes',
    lab: 'exchange',
    refs: [],
    requires: ['cash'],
    related: ['priority', 'access'],
    skill: 'Comparing the cost of access',
    assumption: 'A borrowed tool is free and a purchased one is always available.',
    intro:
      'Compare access to the same suitable tool for a defined job. Include pickup, return, maintenance, storage and promises to other people. If a job requires expertise, include qualified help as an option.',
    steps: [
      'Describe the result you need. Establish suitability, condition and competence before comparing costs.',
      'For each feasible option record cash paid and hours committed separately. Note whether those hours actually displace paid work.',
      'Compare one use with several uses. Revisit the result if the lender needs the tool back early or a repair is due.',
    ],
    example:
      'Rental is 45 zł per use and purchase is 180 zł. Four rentals equal the purchase price before transport, maintenance, storage and resale. A loan may involve two hours of reciprocal help.',
    task: 'Compare one-off access with ownership for a real project. Record the assumptions that reverse the choice.',
    question: 'If one loan costs two hours of help, when is its lost income exactly 80 zł?',
    answers: ['When those hours displace work paying 40 zł per hour', 'Whenever two hours pass'],
    correct: 0,
    why: 'The cash trade depends on what those hours would have earned. The time commitment exists either way.',
    prompt:
      'Pick a problem from the tools chapter and describe the outcome separately from the implement used.',
    practice: 'In A drill for one day, compare a free Saturday with a paid Saturday.',
    future:
      'Carry return deadlines, shared maintenance and reciprocal commitments into later diary entries.',
  },
  {
    chapter: 17,
    id: 'review',
    title: 'What did I learn that I can repeat next season?',
    need: 'Time',
    system: 'Learning',
    project: 'Build a study library',
    pages: [266],
    game: 'winter',
    refs: [],
    requires: ['question'],
    related: ['evidence', 'baseline'],
    skill: 'Reviewing a season without hindsight bias',
    assumption: 'A good outcome proves my original explanation was right.',
    intro:
      'Keep the original prediction intact. The most useful lesson may be that two mistakes happened to cancel each other out.',
    steps: [
      'Copy one dated expectation and list what evidence you had then. Label the assumptions you could have checked.',
      'Record the actual outcome and anything that changed after the prediction. Separate chance, outside help and your own actions.',
      'Write one decision rule to try next time, an exception and a date for review. Tell a learner what remains uncertain.',
    ],
    example:
      'You bought enough fuel because a neighbor offered a late delivery. The house still used more than you expected. Record both the forecast error and the value of the relationship.',
    task: 'Write a note to yourself one year from today. Include one measurement, one unanswered question and one thing worth repeating for enjoyment.',
    question: 'What belongs beside an early prediction when reviewing it?',
    answers: ['Only the final outcome', 'The outcome and changes made after predicting'],
    correct: 1,
    why: 'An intervention may have changed the result. Preserving the sequence helps you avoid giving the original estimate too much credit.',
    prompt:
      'Find a limit the authors place on their own knowledge. Name the corresponding limit in your field notebook.',
    practice:
      'Ask the winter assistant for an early estimate. Compare it with the spring retrospective after changing the house.',
    future:
      'Offer next year’s protagonist a dated personal lesson and test whether it still applies.',
  },
]
