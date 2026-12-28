import { fieldStudies } from './studies.ts'
import { stages } from '../garden/settings.ts'
import { stages as worldStages } from '../world/model.ts'
export const games = {
  ...worldStages,
  rota: 'A Weekend Away',
  bees: 'Before the First Hive',
  kitchen: 'Harvest Week',
  ...stages,
  project: 'The Unnecessary Project',
  pace: 'The Exhausted Homesteader',
  alone: 'Living Alone',
  annual: 'The Annual Review',
  learn: 'Learning from Scratch',
  practice: 'The Missing Skill',
  automate: 'Automate or Do It Myself?',
  season: 'A Complete Potato Season',
  month: 'The First Thirty Days',
  dependencies: 'My Dependency Map',
  assistant: 'My AI Homestead Assistant',
  archive: 'My Second Brain',
  ai: 'Ask the AI',
  community: 'The borrowed drill',
  day: 'One thing today',
  land: 'The first walk',
  index: 'The opening diary',
  food: 'The hungry gap',
  bed: 'Two boards',
  skill: 'Four pegs',
  money: 'Twelve Sundays',
  winter: 'The winter notebook',
  pump: 'The silent tap',
  grow: 'One seedling',
  sandboxes: 'Field notes',
}
export const sources = {
  garden: [
    'Maryland Extension · Planning a vegetable garden',
    'https://extension.umd.edu/resource/planning-vegetable-garden-0',
  ],
  soil: [
    'Lublin · regional agricultural chemistry station (Polish)',
    'https://schr.gov.pl/index.php/okregowe-stacje-chemiczno-rolnicze/okregowa-stacja-chemiczno-rolnicza-w-lublinie',
  ],
  seed: [
    'Polish plant inspectorate · field inspection of seed potatoes',
    'https://www.gov.pl/web/wiorin-opole/ocena-polowa-sadzeniakow-ziemniaka',
  ],
  potato: [
    'Minnesota Extension · Growing potatoes',
    'https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/growing-potatoes',
  ],
  store: [
    'Minnesota Extension · Harvest and storage',
    'https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/harvesting-and-storing-home-garden-vegetables',
  ],
  wilt: [
    'Maryland Extension · Watering indoor plants',
    'https://www.extension.umd.edu/resource/watering-indoor-plants',
  ],
  lab: [
    'Lublin sanitary station · water testing (Polish)',
    'https://www.gov.pl/web/psse-lublin/pracownia-badan-mikrobiologicznych-wody2',
  ],
  well: [
    'Penn State Extension · Private well records and maintenance',
    'https://extension.psu.edu/best-management-practices-for-private-water-wells',
  ],
  food: [
    'US EPA · Preventing household food waste',
    'https://www.epa.gov/recycle/preventing-wasted-food-home',
  ],
  cash: [
    'CFPB · Weekly cash-flow worksheet (PDF)',
    'https://files.consumerfinance.gov/f/documents/cfpb_creating-cash-flow-budget_tool_2021-08.pdf',
  ],
  energy: [
    'US Department of Energy · Home energy assessments (PDF)',
    'https://www.energy.gov/sites/prod/files/guide_to_home_energy_assessments.pdf',
  ],
  ai: [
    'OpenAI · Checking model answers',
    'https://help.openai.com/en/articles/8313428-does-chatgpt-tell-the-truth',
  ],
} as const
export const chapters = [
  [7, 'Homesteading experience'],
  [13, 'Planning the homestead'],
  [22, 'Choosing a site'],
  [31, 'Access roads'],
  [35, 'Water systems'],
  [57, 'House layout'],
  [62, 'Independent power'],
  [77, 'Orchards'],
  [93, 'Gardening'],
  [175, 'Accessible garden design'],
  [184, 'Saving seed'],
  [188, 'Preserving food'],
  [233, 'Beekeeping'],
  [242, 'Chickens'],
  [254, 'Composting'],
  [259, 'Tools and problem solving'],
  [266, 'Closing reflections'],
] as const
export const paths: Record<string, string[]> = {
  'My first week': ['priority', 'survey', 'water', 'cash', 'month'],
  'My first garden': ['soil', 'bed', 'square', 'seed', 'potato', 'wilt'],
  'Food through the year': ['usage', 'yield', 'storage', 'gap', 'failure'],
  'The working household': ['baseline', 'sequence', 'routes', 'access', 'kitchen', 'tools'],
  'Through the seasons': [
    'barrel',
    'orchard',
    'calendar',
    'reach',
    'seedlog',
    'preserve',
    'compost',
    'glass',
    'aqua',
  ],
  'Care and continuity': ['pace', 'alone', 'promises', 'outage', 'bees', 'flock', 'review'],
  'An independent study desk': [
    'question',
    'learn',
    'practice',
    'automate',
    'crate',
    'assistant',
    'archive',
    'evidence',
    'power',
    'heat',
  ],
}
export type Lesson = {
  id: string
  title: string
  need: string
  system: string
  project: string
  game: keyof typeof games
  pages: number[]
  refs: (keyof typeof sources)[]
  related: string[]
  requires: string[]
  intro: string
  steps: string[]
  example: string
  task: string
  question: string
  answers: string[]
  correct: number
  why: string
}
export const lessons: Lesson[] = [
  {
    id: 'priority',
    title: 'What is the one thing worth doing today?',
    need: 'Time',
    system: 'Planning',
    project: 'First week',
    game: 'day',
    pages: [13, 14, 97, 266],
    refs: [],
    requires: [],
    related: ['cash', 'question', 'survey'],
    intro:
      'Which task gets harder if you wait until tomorrow? Check the deadline before you start.',
    steps: [
      'Write down three tasks. For each, name who or what is affected if you wait until tomorrow.',
      'Mark the evidence for each deadline. Separate something another person actually said from something you inferred.',
      'Choose one reversible action that reduces uncertainty. Set a stopping time and protect a block of leisure.',
    ],
    example:
      'Rain is forecast at noon. A borrowed wheelbarrow is outside. A call establishes that its owner needs it next week. The cardboard boxes beside it are the only things that must move today.',
    task: 'Write one sentence beginning “I can leave this until…” and record the observation that would change your mind.',
    question:
      'You have an hour. A neighbor might need a tool today. Which action checks the assumption at lowest cost?',
    answers: ['Deliver it immediately', 'Ask when it is needed', 'Delay until tomorrow'],
    correct: 1,
    why: 'A short question establishes the deadline. It may also reveal a simpler handover.',
  },
  {
    id: 'survey',
    title: 'Where could a first vegetable patch fit?',
    need: 'Food',
    system: 'Land',
    project: 'Map the property',
    game: 'land',
    pages: [15, 18, 27, 102, 108],
    refs: ['garden'],
    requires: [],
    related: ['soil', 'water', 'bed'],
    intro:
      'Draw two versions of the property. One records what you have seen. The other shows what you are considering. A sunny patch on a sales sketch is a hypothesis.',
    steps: [
      'Mark north, buildings, access paths, trees and water points. Leave gaps for unvisited ground.',
      'Revisit two candidate plots at several times of day. Date each shadow observation and revisit after rain.',
      'Measure a usable hose route around obstacles. Check reach, path width and whether the plants can be tended from the edges.',
    ],
    example:
      'A rectangle is 12 m from the well in a straight line. A fence adds two 5 m detours. The 20 m hose falls 2 m short on the route you can actually use.',
    task: 'Sketch two sites and log one uncertainty about each. Repeat in a different season before committing to a permanent structure.',
    question: 'The meadow has no puddles after one shower. What can you record?',
    answers: ['It always drains well', 'It never floods', 'No puddles observed on that visit'],
    correct: 2,
    why: 'Rain intensity, season and previous soil moisture can change the observation.',
  },
  {
    id: 'water',
    title: 'What do I know about my well?',
    need: 'Water',
    system: 'Water',
    project: 'Map the property',
    game: 'pump',
    pages: [35, 39, 52],
    refs: ['well', 'lab'],
    requires: [],
    related: ['survey', 'power', 'evidence'],
    intro:
      'Availability, quantity and water quality are separate questions. Flow at a tap answers only a small part of the first one. Build a record before a fault forces you to guess.',
    steps: [
      'Locate the well record, pump paperwork, service contact and most recent laboratory report. Record dates, units and missing documents.',
      'Draw the documented route from source to outlets. Mark shared components, branches and power dependencies. Use a question mark for uncertain connections.',
      'Compare existing observations from two outlets. Record times and affected rooms. Give that evidence to a qualified technician.',
    ],
    example:
      'One dry tap and one working tap make a local fault plausible. Two dry taps leave many possibilities. Neither observation establishes whether the water is safe to drink.',
    task: 'Make a one-page service record. For a Lublin property, ask the local laboratory which tests and sampling arrangements apply. Leave electrical work and opening equipment to qualified professionals.',
    question: 'A pressure tank supplies water briefly during an outage. What remains unknown?',
    answers: [
      'Whether the pump can replenish it without mains power',
      'Whether any water reached the tap',
      'Whether the tap exists',
    ],
    correct: 0,
    why: 'Stored pressure can temporarily conceal a power dependency.',
  },
  {
    id: 'cash',
    title: 'Will there be money when the bill falls due?',
    need: 'Income',
    system: 'Planning',
    project: 'First week',
    game: 'money',
    pages: [13, 14, 259],
    refs: ['cash'],
    requires: [],
    related: ['priority', 'heat', 'gap'],
    intro:
      'A paid job uses two dates. One belongs to the work calendar, the other to the bank account. Track both whenever you trade household time for income.',
    steps: [
      'Record available cash separately from unpaid invoices. Use one currency throughout, for example the Polish złoty.',
      'List payments and receipts by date. Carry each closing balance into the next period, including negative balances.',
      'Find the first shortfall. Compare a faster-paying job, postponing a purchase or exchanging help. Record hours promised as well as cash.',
    ],
    example:
      'You have 320 zł. A 410 zł bill is due Friday and a 480 zł invoice clears Monday. The intervening gap is 90 zł even though Monday closes positive.',
    task: 'Draw four weekly columns and enter your next three recurring expenses. Shift one expected payment back a week and identify the first affected commitment.',
    question: 'A client approves an invoice today and pays next month. Where does the income go?',
    answers: ['Today’s available balance', 'Next month’s expected receipts', 'Both balances'],
    correct: 1,
    why: 'Count the receipt once, on the date the money is available.',
  },
  {
    id: 'soil',
    title: 'What can a soil sample actually tell me?',
    need: 'Food',
    system: 'Land',
    project: 'Start a garden',
    game: 'soil',
    pages: [110, 111, 114, 254],
    refs: ['soil', 'garden'],
    requires: ['survey'],
    related: ['bed', 'seed', 'evidence'],
    intro:
      'A soil result describes the material submitted for the tests ordered. Mixing visibly different areas can obscure the very difference you need to understand.',
    steps: [
      'On the sketch, separate the former vegetable patch, imported fill and other areas with different histories. Record where water lingers.',
      'Ask the laboratory for the sampling depth, number of subsamples, packaging and tests appropriate to the intended crop. In eastern Poland, start with the Lublin agricultural chemistry station.',
      'Keep each area’s sample and result linked by ID. Record date, units and what the laboratory actually tested. Ask separately about potential contamination where land history warrants it.',
    ],
    example:
      'A pH result from the old vegetable plot tells you nothing directly about the composition of imported fill by the garage. Even a normal pH is no clearance for contaminants.',
    task: 'Make two sample labels and write a question for the laboratory before collecting soil.',
    question: 'Which field makes a laboratory result useful next season?',
    answers: [
      'The price alone',
      'The garden’s nickname alone',
      'A stable plot ID linked to the sampling record',
    ],
    correct: 2,
    why: 'Plot identity and sampling context let you compare the same ground over time.',
  },
  {
    id: 'bed',
    title: 'Do I need a raised bed, and how much fill?',
    need: 'Food',
    system: 'Building',
    project: 'Build a bed',
    game: 'bed',
    pages: [104, 106, 108, 175],
    refs: ['garden'],
    requires: ['survey'],
    related: ['square', 'soil', 'yield'],
    intro:
      'Start with the obstacle a frame would solve. You may only need a path around an unframed plot. A frame adds material, fill and maintenance, but it can improve reach or retain a specific soil depth.',
    steps: [
      'Mark the footprint with string. Try reaching the middle from the path. Leave room to turn and carry tools.',
      'Draw a corner from above. If short ends sit between full-length rails, subtract both rail thicknesses from the outside width.',
      'For a rectangular box subtract twice the wall thickness from each outside dimension. Multiply the clear length, width and fill depth in centimetres, then divide by 1,000 for litres.',
    ],
    example:
      'A 120 × 60 cm frame with 2.5 cm walls encloses 115 × 55 cm. Filling it 15 cm deep takes 94.875 L geometrically. Existing soil, settling and uneven ground change the order quantity.',
    task: 'Measure the same rectangle twice, once outside and once inside. Write down which numbers belong on the cutting list and which belong on the soil order.',
    question: 'What length should the short ends be for that corner arrangement?',
    answers: ['55 cm', '60 cm', '65 cm'],
    correct: 0,
    why: 'Two 2.5 cm rails occupy 5 cm of the 60 cm width.',
  },
  {
    id: 'square',
    title: 'Do equal diagonals prove the bed is square?',
    need: 'Shelter',
    system: 'Building',
    project: 'Build a bed',
    game: 'skill',
    pages: [15, 108, 157],
    refs: [],
    requires: ['bed'],
    related: ['survey', 'yield', 'evidence'],
    intro:
      'The familiar diagonal check assumes a parallelogram. A symmetrical trapezoid can also have equal diagonals. Establish the side geometry before using that shortcut.',
    steps: [
      'Draw four corners on paper, labelled A and B across the back and D and C across the front. Set the front and rear edges parallel.',
      'Compare front and rear widths. If they differ, correct the endpoints before shifting the pair.',
      'With equal parallel widths, compare D–B and C–A. Shift the rear pair toward the front corner of the longer diagonal and measure again.',
    ],
    example:
      'A 120 × 90 cm rectangle has two 150 cm diagonals because 120² + 90² = 150². A centered 100 cm rear edge opposite a 120 cm front can still give two matching diagonal readings.',
    task: 'Draw both shapes to scale on paper. Measure all four edges and both diagonals. Circle the measurement that exposes the wrong shape.',
    question: 'Both diagonals agree, but the back edge is 10 cm shorter. Is the layout ready?',
    answers: ['Yes, the diagonals agree', 'No, correct the unequal widths first'],
    correct: 1,
    why: 'A rectangle must also have equal opposite sides. Matching diagonals alone are insufficient.',
  },
  {
    id: 'seed',
    title: 'Can I plant the potatoes in my cupboard?',
    need: 'Food',
    system: 'Growing',
    project: 'Potato trial',
    game: 'index',
    pages: [116, 156, 157, 184],
    refs: ['potato', 'seed'],
    requires: ['soil'],
    related: ['potato', 'storage', 'usage'],
    intro:
      'A sprout shows that a tuber can grow. It does not document planting quality or disease status. Potatoes are usually propagated from tubers, so what you plant can carry problems into the next crop.',
    steps: [
      'Distinguish food potatoes from seed potatoes. Look for certified planting material and retain the supplier label.',
      'Choose a variety for a meal you actually cook and a harvest window suited to local conditions. Ask a local supplier about maturity and regional suitability.',
      'Assign a lot ID. Keep variety, supplier, planting date and plot together in your notes so an unexpected result can be traced.',
    ],
    example:
      'Two unlabeled bags may look identical. A tagged lot gives you a name, source and identity to compare at harvest. The appearance of a sprout supplies none of those records.',
    task: 'Find a listing for certified seed potatoes in Poland using “sadzeniaki kwalifikowane”. Record the variety, unit price and the evidence offered for certification.',
    question: 'Which observation establishes that a kitchen tuber is certified planting material?',
    answers: ['A vigorous sprout', 'Smooth skin', 'Neither observation'],
    correct: 2,
    why: 'Certification is documented through the seed system. Appearance cannot substitute for provenance.',
  },
  {
    id: 'potato',
    title: 'How do I run a useful first potato trial?',
    need: 'Food',
    system: 'Growing',
    project: 'Potato trial',
    game: 'season',
    pages: [94, 95, 97, 156, 157],
    refs: ['potato', 'garden'],
    requires: ['seed'],
    related: ['yield', 'storage', 'soil'],
    intro:
      'The first crop should answer a local question. How much usable food can this plot produce for the time you can afford? Record a baseline before comparing different methods.',
    steps: [
      'Choose a sunny site with suitable drainage. Use the planting guidance for your seed lot and local conditions. Record planted area, starting weight and planting date.',
      'Mark the row and note emergence dates. As plants grow, draw soil up around the base to keep developing tubers covered. Log time spent and interruptions.',
      'At harvest record total weight, damaged or excluded material and the share going into storage. Reweigh what remains later.',
    ],
    example:
      'A 4 m² trial yields 11 kg. You exclude 2 kg at sorting and another 1 kg is lost later. The usable result is 8 kg, or 2 kg/m². Counting the first weighing alone overstates the return.',
    task: 'Create a dated trial card with area, seed lot, labor minutes, harvest and later losses. Compare two plots in A Complete Potato Season. How much reached the kitchen?',
    question: 'What lets you compare two differently sized plots?',
    answers: [
      'Usable kilograms per square metre with the same loss rules',
      'Total kilograms alone',
    ],
    correct: 0,
    why: 'A common area basis removes the direct effect of plot size. Keep the raw weights too.',
  },
  {
    id: 'wilt',
    title: 'Why did watering make the seedling worse?',
    need: 'Food',
    system: 'Growing',
    project: 'Start a garden',
    game: 'grow',
    pages: [100, 101, 102, 103],
    refs: ['wilt'],
    requires: [],
    related: ['soil', 'question', 'evidence'],
    intro:
      'Wilt is a symptom with several possible causes. Roots in saturated potting mix can have too little air. Watering by reflex may leave a stressed root system in the same condition.',
    steps: [
      'Compare the pot’s weight with its usual weight. Check moisture below the top crust at a depth appropriate to the pot.',
      'Check for drainage openings and standing water in the outer pot. Note heat and light changes near the window.',
      'Record the evidence before acting. If the pot is sitting in water, remove the standing water and reassess. For a dry mix, follow the plant’s watering guidance.',
    ],
    example:
      'Two seedlings look limp. One pot is light with dry mix beneath the surface. The other is heavy in a water-filled cover pot. The leaves alone do not distinguish them.',
    task: 'Play the kitchen and study openings of One seedling. Write down opposite explanations before testing either one. Compare the response the next morning.',
    question: 'What evidence would most directly challenge a drought explanation?',
    answers: ['Drooping leaves', 'Saturated mix beneath the surface', 'A dry-looking top layer'],
    correct: 1,
    why: 'The root zone can stay wet even when its surface looks dry. The game simplifies other causes of wilt.',
  },
  {
    id: 'usage',
    title: 'How much food did I actually eat?',
    need: 'Food',
    system: 'Household supplies',
    project: 'Plan a food year',
    game: 'sandboxes',
    pages: [97, 98, 99, 100, 230],
    refs: ['food'],
    requires: [],
    related: ['yield', 'gap', 'cash'],
    intro:
      'A potato receipt records a purchase. To estimate consumption, choose an interval and account for every way food entered or left the cupboard. Keep kilograms separate from counts and prices.',
    steps: [
      'Weigh the starting stock. During the week log purchases, harvests and gifts received as incoming food.',
      'At the end weigh what remains. Record gifts given and waste separately. Include unconsumed prepared food consistently on both dates.',
      'Subtract closing stock, outgoing gifts and waste from opening stock plus incoming food. Record missing data rather than inventing a correction.',
    ],
    example:
      '2 kg at the start plus 8 kg bought, less 2 kg still there, 1 kg given away and 1 kg discarded leaves 6 kg attributed to meals. A negative value signals a bookkeeping problem.',
    task: 'Choose one staple and keep a seven-day movement log. Repeat during a different week. Compare your results with “The missing potatoes” in Field notes.',
    question: 'What happens if a bag given to a neighbor goes unrecorded?',
    answers: ['Estimated consumption rises', 'Estimated consumption falls', 'Nothing changes'],
    correct: 0,
    why: 'The missing bag is wrongly attributed to household meals.',
  },
  {
    id: 'yield',
    title: 'How much growing space should I reserve?',
    need: 'Food',
    system: 'Growing',
    project: 'Plan a food year',
    game: 'food',
    pages: [93, 94, 95, 98, 108],
    refs: ['garden'],
    requires: ['usage'],
    related: ['potato', 'gap', 'bed'],
    intro:
      'Yield tables may use different denominators. A figure per plant, per row length or per square metre only makes sense alongside its planting arrangement. Use a local trial to replace borrowed expectations.',
    steps: [
      'Set a target for one crop. Start with the share of measured consumption you would like to replace.',
      'Divide that target by usable yield per planted square metre. Use either a net yield or a separate loss allowance, never both.',
      'Draw paths and access separately. Check time as well as space by multiplying beds by the time you measured for one routine visit.',
    ],
    example:
      'For 36 kg at a usable 2 kg/m² you need 18 m² of planted ground. At 1.5 kg/m² the same target takes 24 m². Neither figure includes paths.',
    task: 'Calculate a low and high estimate. If the larger area cannot fit, reduce the share of demand you plan to grow and record the remainder to buy.',
    question:
      'A net yield of 2 kg/m² already includes storage losses. Should you deduct those same losses again?',
    answers: ['Yes', 'No'],
    correct: 1,
    why: 'Deducting the same loss twice inflates the required area.',
  },
  {
    id: 'storage',
    title: 'How much of the harvest will reach my plate?',
    need: 'Food',
    system: 'Household supplies',
    project: 'Plan a food year',
    game: 'sandboxes',
    pages: [188, 219, 220, 221, 230],
    refs: ['store'],
    requires: [],
    related: ['yield', 'gap', 'power'],
    intro:
      'A harvest moves through several stages. Track the harvest lot, usable quantity after sorting, storage losses and what actually goes into meals. Those numbers expose different problems.',
    steps: [
      'Assign each lot a date and ID. Record the incoming weight and material excluded at sorting.',
      'Look up storage requirements for each crop separately. Before relying on a space, log how its temperature and humidity vary. Record any dependence on power.',
      'At each inventory record withdrawals, discarded produce and remaining stock. Investigate unexplained differences instead of silently counting them as meals.',
    ],
    example:
      '40 kg in, 4 kg excluded, 6 kg allocated elsewhere and 3 kg later discarded leaves 27 kg potentially available for meals. At 4 kg per month that is six full months plus 3 kg, assuming no further loss.',
    task: 'Make a label for a crate and an inventory line for a follow-up visit. In Field notes, open “Four crates in the shed” and compare the two conditions.',
    question: 'Which measurement isolates losses during storage?',
    answers: [
      'Weight before field harvest',
      'Retail price',
      'Stock change after accounting for withdrawals',
    ],
    correct: 2,
    why: 'Separate each movement so that normal use is not mistaken for spoilage. The calculation does not determine whether a food is safe.',
  },
  {
    id: 'gap',
    title: 'Why am I shopping despite a year’s harvest?',
    need: 'Food',
    system: 'Household supplies',
    project: 'Plan a food year',
    game: 'food',
    pages: [125, 188, 219, 220],
    refs: ['store', 'food'],
    requires: ['usage', 'storage'],
    related: ['cash', 'yield', 'power'],
    intro:
      'Food must be available in the month you need it. A large September harvest cannot cover the previous March. Annual totals hide the starting stock and the order of events.',
    steps: [
      'Make twelve columns beginning with the month you take responsibility for the pantry. Use a separate row for each crop.',
      'Carry forward usable stock. Add harvests when they arrive. Deduct documented losses, then allocate meals. Buy only the shortfall.',
      'Run the calendar again starting with the actual ending stock. Compare purchases across the two springs before expanding the garden.',
    ],
    example:
      'A household eats 6 kg of potatoes monthly. With an empty March pantry and a September harvest it buys 36 kg through August even if September delivers 84 kg.',
    task: 'Mark the first shortage month for two crops. Change only the storage assumption in The hungry gap. Record which months change and which cannot.',
    question: 'Which action can reduce the first March gap before any local harvest?',
    answers: ['Start with usable carryover stock', 'Increase next September’s yield'],
    correct: 0,
    why: 'The timing of supply determines whether it can meet a given month’s demand.',
  },
  {
    id: 'question',
    title: 'What should I learn before spending money?',
    need: 'Time',
    system: 'Learning',
    project: 'Build a study library',
    game: 'day',
    pages: [13, 97, 259, 266],
    refs: [],
    requires: [],
    related: ['priority', 'evidence', 'cash'],
    intro:
      'Start the study session with a decision. “Learn gardening” has no stopping point. “Do I need a frame on this patch?” gives you two options and a way to gather evidence.',
    steps: [
      'Write down the proposed purchase and the problem you expect it to solve. Include one alternative using something you already have.',
      'Choose one chapter or video with a testable claim. Save its title, author, date and the page or time where the claim appears.',
      'Stop after the first useful distinction. Write down a small observation that could change your choice and schedule time to make it.',
    ],
    example:
      'A video recommends raised beds. The instructor has difficulty bending. You want to avoid compacting soil. A ground-level trial with permanent paths tests your concern before you buy boards.',
    task: 'Download or bookmark a syllabus for one skill. Label the first item to read, the first thing to try and the condition for stopping. Keep one evening unallocated.',
    question: 'Which note is easiest to act on tomorrow?',
    answers: [
      'Watch more videos',
      'Compare reach across a marked bed from both sides',
      'Research all garden systems',
    ],
    correct: 1,
    why: 'A specific observation has a finish line and can change the decision.',
  },
  {
    id: 'evidence',
    title: 'How do I check an AI answer against my house?',
    need: 'Time',
    system: 'Learning',
    project: 'Build a study library',
    game: 'winter',
    pages: [13, 71, 266],
    refs: ['ai'],
    requires: ['question'],
    related: ['heat', 'power', 'soil'],
    intro:
      'Treat an AI estimate as a calculation with inputs you can challenge. A fluent answer may rely on a typical house or an unverified inventory. Keep its first version so you can compare it against reality later.',
    steps: [
      'Ask for the inputs, units, dates and source for each number. Label each as measured, reported or assumed. Verify cited material in the original document.',
      'Save a local record with a stable ID, date, observation, evidence and uncertainty. Keep the old value when you revise it.',
      'Update the searchable index. Ask which record was retrieved, compare it with the original and redo the arithmetic independently. Save a paper fallback for decisions needed during outages.',
    ],
    example:
      'A seller reports 70 units. A count gives 56. A forecast of 60 turns a supposed surplus of 10 into a shortage of 4 before the weather estimate has even changed.',
    task: 'Ask the winter assistant for an estimate. Check the shed, verify the record, update the index and ask again. Note separately what you learned and what the assistant can retrieve.',
    question:
      'Your notes changed but the answer still uses the old count. What should you inspect first?',
    answers: [
      'The model’s tone',
      'The size of the download',
      'The retrieved record, date and index version',
    ],
    correct: 2,
    why: 'A corrected document can exist without being retrieved. Check what evidence reached the answer.',
  },
  {
    id: 'power',
    title: 'Will my study desk work during an outage?',
    need: 'Shelter',
    system: 'Energy',
    project: 'Prepare for winter',
    game: 'winter',
    pages: [62, 71, 72],
    refs: [],
    requires: [],
    related: ['evidence', 'water', 'heat'],
    intro:
      'Separate the services your desk needs. An offline article may require only a charged reader. A video may still require a login. A local language model also needs its files, runtime, index and suitable hardware.',
    steps: [
      'List each task and its dependencies. Mark whether loss of connectivity, local power or a particular file would stop it.',
      'Use measured average device power and active hours to estimate energy in watt-hours. Record the workload because idle and active readings can differ.',
      'Try opening the saved lesson and querying the model with networking disabled on the device. Verify that the cited document opens too. Keep a known working backup and a printed essentials sheet.',
    ],
    example:
      'A device averaging 35 W for three hours uses 105 Wh. That is demand at the measurement point. Battery conversion losses and usable capacity still need separate evidence.',
    task: 'Write a checklist for one offline study evening. Try it with a nonessential device disconnected from the network. Leave household power systems untouched.',
    question:
      'A local model answers but cannot retrieve your house notes. Which check is most relevant?',
    answers: [
      'Can the index and underlying files be opened offline?',
      'Is the screen bright enough?',
    ],
    correct: 0,
    why: 'Running a model and retrieving local documents are separate capabilities.',
  },
  {
    id: 'heat',
    title: 'How much winter reserve do I really have?',
    need: 'Shelter',
    system: 'Energy',
    project: 'Prepare for winter',
    game: 'winter',
    pages: [57, 62, 71, 72, 266],
    refs: ['energy'],
    requires: ['evidence'],
    related: ['cash', 'power', 'storage'],
    intro:
      'Start with what you can reconcile. A pile, a supplier invoice and a heating record measure different things. Use one unit consistently and record the period covered before comparing winters.',
    steps: [
      'Record opening usable stock, deliveries and remaining usable stock in the same unit. Keep unavailable or damaged material separate.',
      'Estimate past use from the change in stock. Note changes to heated area, weather, occupancy and equipment that weaken a direct comparison.',
      'Make an ordinary and a higher-demand scenario. Mark the latest reliable order date and the amount still needed. Ask a qualified local assessor about building performance before sizing equipment.',
    ],
    example:
      'In the fictional winter model, 56 units on hand against a normal estimate of 90 leaves a gap of 34. A colder projection of 108 raises the gap to 52. These invented units have no conversion to a real fuel order.',
    task: 'In The winter notebook, compare an early purchase with a later emergency delivery. Record the cash cost and the study time displaced.',
    question: 'Which change makes last winter’s total harder to use directly?',
    answers: ['A different notebook cover', 'An additional heated room'],
    correct: 1,
    why: 'The space being heated has changed. A comparable period and clearly recorded assumptions matter.',
  },
]

// Reading prompts refer to the supplied 2019 edition. They are distinct from the practice tasks.
export const prompts: Record<string, string> = {
  priority:
    'Compare the planning questions in chapter 2 with the advice for a first garden on p. 97. Which ambitions can wait until you have tested one patch?',
  survey:
    'Compare the planning sketch with the section on light. What can you draw from a single walk and what requires a second visit?',
  water:
    'Follow one water source through chapter 5. Mark which parts depend on equipment and which depend on the site.',
  cash: 'Use the authors’ discussion of supplemental income to list what a project consumes before anyone pays for its output.',
  soil: 'Read the soil discussion beginning on p. 110. Separate what the authors observed by hand from what you need a laboratory to establish.',
  bed: 'Read the alternatives to framed beds on pp. 104–108. What extra function would a frame serve in your plot?',
  square:
    'Notice the role of string and stakes in the potato planting example. The geometry exercise here extends that layout problem.',
  seed: 'Compare the potato section with seed saving in chapter 11. Check local planting-stock guidance before deciding what to keep.',
  potato:
    'Look at the spacing and yield tables first. On p. 157, identify which parts of the authors’ method would need adjustment for your soil and tools.',
  wilt: 'Compare the container and light discussions. Which changes are due to location and which are due to the pot itself?',
  usage:
    'On pp. 97–100, look at how the authors’ preferences determine what they plant. Substitute one week from your own kitchen.',
  yield:
    'Read the units in the crop table individually. Find two entries that cannot be compared without another measurement.',
  storage:
    'Compare the storage options introduced on p. 188 with the spaces described from p. 219. Which conditions could you actually measure in your house?',
  gap: 'Read succession planting alongside root cellaring. Which changes when food arrives and which changes how long it lasts?',
  question:
    'Read the closing reflections and the small-garden example. Identify one question you could answer by trying something this week.',
  evidence:
    'Use the energy example on pp. 71–72 to practise checking assumptions. The AI workflow is an extension developed for this guide.',
  power:
    'Trace the energy calculation on pp. 71–72. Where does the first estimate stop being sufficient for the design?',
  heat: 'Apply the book’s energy-budget approach to a different problem. The fuel example here is original and uses the game’s invented units.',
}

lessons.push(...fieldStudies)
for (const study of fieldStudies) prompts[study.id] = study.prompt

lessons.push({
  id: 'promises',
  title: 'When does a favor become a commitment?',
  need: 'Community',
  system: 'Planning',
  project: 'First week',
  game: 'community',
  pages: [13, 259, 266],
  refs: [],
  requires: ['priority'],
  related: ['tools', 'flock', 'review'],
  intro: 'Wednesday has 90 free minutes. Returning Ania’s drill takes 35. Teaching Marek takes 70.',
  steps: [
    'Record the person, handover place and latest agreed return time. Include travel and cleanup.',
    'Put every promise on the same calendar as your chores and leisure. If the times collide, ask for a change and keep the original date until you get a reply.',
    'When offering help, ask whether the person wants a task completed or wants to learn it. Leave space for an independent attempt.',
  ],
  example:
    'A visit takes 70 minutes and a return trip takes 35. With 90 minutes free, you are 15 minutes short. Preparing a lesson beforehand can free that time, but leaves no margin for an interruption.',
  task: 'Find 15 minutes without breaking a promise. Who can help with the apples on Sunday?',
  question: 'You asked for an extra day and have had no reply. Which date belongs on the calendar?',
  answers: ['The date you requested', 'The last date both people agreed to'],
  correct: 1,
  why: 'A request is a proposed change. The other person may already have plans for the tool.',
})
prompts.promises =
  'Read the authors’ discussion of projects with limited help. Which parts of your own plan rely on someone else’s availability?'

lessons.push({
  id: 'crate',
  title: 'Can the AI be right for the wrong reason?',
  need: 'Time',
  system: 'Learning',
  project: 'Build a study library',
  game: 'ai',
  pages: [13, 97],
  refs: ['ai'],
  requires: ['question'],
  related: ['evidence', 'storage', 'cash'],
  intro:
    'The AI says to buy four crates. One number comes from a catalogue. Another comes from last autumn.',
  steps: [
    'Ask for the source and date of each input.',
    'Test one crate and count the empty ones. Keep the results separate from the original estimate.',
    'Attach your observations. Ask again and check which values changed.',
  ],
  example:
    'If a crate holds less than expected, you need more crates. An overlooked stack in the shed can offset that difference.',
  task: 'Try two properties. Which measurement changes your order?',
  question: 'The order worked. What would tell you whether the AI used good evidence?',
  answers: [
    'It repeated the answer',
    'Both inputs matched independent checks',
    'The order cost less than expected',
  ],
  correct: 1,
  why: 'Errors can cancel. Check each input before reusing the method.',
})
prompts.crate =
  'Compare the authors’ planning examples with your own records. Which quantities would you need to measure again? The AI exercise is original.'

lessons.push(
  {
    id: 'assistant',
    title: 'When does an offline assistant save time?',
    need: 'Time',
    system: 'Learning',
    project: 'Build a study library',
    game: 'assistant',
    pages: [13, 71, 72],
    refs: ['ai'],
    requires: ['crate'],
    related: ['archive', 'power', 'heat'],
    intro:
      'Four neighbours need potatoes packed. You have one evening to prepare and 90 minutes per pickup.',
    steps: [
      'Time one order by hand. Include the physical work.',
      'Compare online fees with local setup and repair time.',
      'Try the same order without signal and without power. Keep a paper fallback.',
    ],
    example:
      'Saving 25 minutes per order recovers 90 minutes of setup on the fourth order. A repair could change that.',
    task: 'Compare a paper table and a local model during the Wednesday blackout.',
    question: 'The laptop has no power. Which preparation still helps?',
    answers: ['An offline model test', 'A printed bag table', 'A software snapshot'],
    correct: 1,
    why: 'The table contains the method and needs no powered device.',
  },
  {
    id: 'archive',
    title: 'Why does my AI keep finding the old record?',
    need: 'Time',
    system: 'Learning',
    project: 'Build a study library',
    game: 'archive',
    pages: [13, 22, 27],
    refs: ['ai'],
    requires: ['crate'],
    related: ['assistant', 'evidence', 'routes'],
    intro: 'I moved a garden bed. My assistant still recommends a 15 m hose.',
    steps: [
      'Open the cited record. Check its date and endpoints.',
      'Measure the new route and file a dated copy under the right project.',
      'Refresh search and ask again. Check which record the answer cites.',
    ],
    example:
      'Two routes can both measure 15 m. A matching length alone cannot identify the source.',
    task: 'Keep the measurement private first. Then file a copy and compare the answers.',
    question: 'Where can I check which measurement reached the answer?',
    answers: ['The new answer’s cited record', 'The diary entry count', 'The purchase receipt'],
    correct: 0,
    why: 'An updated file may still be missing from search.',
  },
)
prompts.assistant =
  'Use the book’s energy examples to list the devices behind one study session. The AI scenario is original.'
prompts.archive =
  'Compare the site plan with your current routes. Which measurements need a new date?'

lessons.push({
  id: 'month',
  title: 'Can I afford to wait a month before planting?',
  need: 'Time',
  system: 'Planning',
  project: 'First week',
  game: 'month',
  pages: [13, 97],
  refs: [],
  requires: ['priority'],
  related: ['cash', 'survey', 'potato'],
  intro: 'You can leave the garden alone. The bill and the next grocery run still have dates.',
  steps: [
    'Mark payments and grocery deadlines on a calendar.',
    'Count only money that has actually arrived.',
    'Leave some evenings free. Inspect the ground before committing to a plot.',
  ],
  example:
    'A translation pays 90 zł in five days. If the bill arrives tomorrow, those earnings cannot cover it on time.',
  task: 'Spend a month without planting. Compare your lowest balance with your final balance.',
  question: 'Which figure shows whether you needed credit during the month?',
  answers: ['The lowest balance', 'The number of jobs accepted', 'The last balance'],
  correct: 0,
  why: 'A payment can arrive after the account has already gone below zero.',
})
prompts.month =
  'Compare the projects suggested in the planning chapter with what actually needs attention during your first month.'

lessons.push(
  {
    id: 'learn',
    title: 'How much should I study before trying?',
    need: 'Time',
    system: 'Learning',
    project: 'Build a study library',
    game: 'learn',
    pages: [13, 35],
    refs: [],
    requires: ['question'],
    related: ['practice', 'evidence'],
    intro:
      'Your phone loses signal at the garden bench. Which lesson will you still be able to use there?',
    steps: [
      'Name the decision you need to make.',
      'Save one exercise you can repeat without reception.',
      'Reserve enough time for a comparison at the bench.',
    ],
    example:
      'A 20-minute video and a 25-minute comparison fill a 45-minute session. An extra reading could push the comparison out.',
    task: 'Try the printed exercise and the saved video on the same bench. What evidence did each leave you time to collect?',
    question: 'A clip shows an even flow. What would establish that yours is even?',
    answers: [
      'Watching twice',
      'Comparing both outlets over the same interval',
      'Measuring only the first outlet',
    ],
    correct: 1,
    why: 'The clip shows a different bench. A local comparison checks the assumption.',
  },
  {
    id: 'practice',
    title: 'Can I repeat a demonstration by myself?',
    need: 'Time',
    system: 'Learning',
    project: 'First week',
    game: 'practice',
    pages: [13, 35],
    refs: [],
    requires: ['learn'],
    related: ['square', 'automate'],
    intro:
      'Ania poured 200 mL in four seconds. How would you check that timing with a different jug?',
    steps: [
      'Predict how much you will collect.',
      'Try a short timed sample in a measuring jug.',
      'Compare your independent result with the target. Repeat after a change.',
    ],
    example:
      'If a two-second sample gives 80 mL, the model delivers 40 mL each second. A five-second pour reaches 200 mL.',
    task: 'Try the borrowed jug. Compare copying the timing with measuring again.',
    question: 'Which observation tests whether a familiar timing still applies?',
    answers: ['A measured pour with the new jug', 'Yesterday’s successful pour'],
    correct: 0,
    why: 'The tool changed. An earlier result cannot establish the new flow.',
  },
  {
    id: 'automate',
    title: 'Will a timer give me my evenings back?',
    need: 'Time',
    system: 'Planning',
    project: 'First week',
    game: 'automate',
    pages: [13, 35, 71],
    refs: [],
    requires: ['practice'],
    related: ['cash', 'assistant', 'outage'],
    intro: 'A timer takes 100 minutes to install. The growing season has six weeks left.',
    steps: [
      'Time a week of manual work.',
      'Add setup, checks, repairs and backup work to the automated plan.',
      'Compare time and cash separately. Check whether every tray received water.',
    ],
    example:
      'At 15 minutes per week, six weeks of hand watering takes 90 minutes. Installation alone takes longer.',
    task: 'Compare two trays with ten. Then repeat the larger job with a fault.',
    question: 'The timer ran all week. Which result confirms delivery?',
    answers: ['A completed timer cycle', 'Water reaching each tray'],
    correct: 1,
    why: 'A timer can run while an outlet fails.',
  },
)
prompts.learn = 'Pick one question about the water system that you can check during a short visit.'
prompts.practice =
  'Choose a measurement from the water chapter. What must stay the same to reproduce it?'
prompts.automate =
  'List the services behind one powered convenience in the book. Which would you have to maintain?'

lessons.push(
  {
    id: 'pace',
    title: 'How much work is really finished?',
    need: 'Time',
    system: 'Planning',
    project: 'First week',
    game: 'pace',
    pages: [13, 97],
    refs: [],
    requires: ['priority'],
    related: ['alone', 'month', 'review'],
    intro:
      'Eight packets need correct labels by Friday. You can mark three tonight. How many will pass the check?',
    steps: [
      'Define the check that makes a task complete.',
      'Keep unchecked work separate from finished work.',
      'Compare a break, a slower session and a later correction.',
    ],
    example:
      'Three labels written and two rejected leave one usable packet. The time spent correcting labels belongs in the estimate.',
    task: 'Try a week after a short night. Compare rushing every evening with taking Monday off.',
    question: 'Which count belongs on the delivery note?',
    answers: ['All marked packets', 'Packets that passed the check'],
    correct: 1,
    why: 'A count of marks can hide errors that still need work.',
  },
  {
    id: 'alone',
    title: 'What makes an evening feel like my own?',
    need: 'Time',
    system: 'Planning',
    project: 'First week',
    game: 'alone',
    pages: [7, 13, 266],
    refs: [],
    requires: ['priority'],
    related: ['promises', 'pace', 'review'],
    intro:
      'The chores are done. I want to draw again, and I miss having someone to show my sketches to.',
    steps: [
      'Pick a quiet activity you want to keep.',
      'Offer a specific time to meet and leave that evening open.',
      'Keep another way to connect in case plans change.',
    ],
    example:
      'A Friday sketch session gives two people a reason to meet again. A cancelled visit still leaves time for a phone call.',
    task: 'Compare a quiet week in two households. Which evenings would you keep?',
    question: 'Ania agreed to draw on Friday. What has happened so far?',
    answers: ['A meeting is planned', 'We have spent an evening together'],
    correct: 0,
    why: 'An invitation creates a plan. Making time for it is a second decision.',
  },
)
prompts.pace =
  'Pick a project from the planning chapter. Where would you allow time to check your own work?'
prompts.alone =
  'Look for a part of everyday life the authors enjoyed. What would you want to keep in your week?'

lessons.push({
  id: 'failure',
  title: 'What should I do after a failed harvest?',
  need: 'Food',
  system: 'Household supplies',
  project: 'Plan a food year',
  game: 'failure',
  pages: [97, 188],
  refs: [],
  requires: ['gap'],
  related: ['soil', 'calendar', 'seedlog'],
  intro: 'I nearly ordered the whole shortfall. Then I remembered the cupboard.',
  steps: [
    'Count usable food already in the house.',
    'Subtract that and the usable harvest from the kitchen target.',
    'Compare a neighbour’s offer with a purchase. Record the time or cash each needs.',
  ],
  example:
    'A 24 kg target, a 12 kg harvest and 4 kg in storage leave 8 kg to find. A 6 kg exchange leaves 2 kg to buy.',
  task: 'Compare an immediate order with a stock check. Repeat with a different price.',
  question: 'Which figure belongs in the shortfall calculation after harvest?',
  answers: ['The spring forecast', 'The usable weight received'],
  correct: 1,
  why: 'The forecast belongs in the review. The measured amount is available now.',
})
prompts.failure =
  'Compare a planting target from the book with your own food use. What could cover a shortfall?'

lessons.push(
  {
    id: 'glass',
    title: 'Which job needs the battery most?',
    need: 'Time',
    system: 'Planning',
    project: 'First week',
    game: 'glass',
    pages: [71, 72, 175],
    refs: [],
    requires: ['power'],
    related: ['reach', 'aqua', 'automate'],
    intro:
      'The vents and the circulation pump draw on the same reserve. I can visit the greenhouse myself.',
    steps: [
      'List the power of both loads.',
      'Multiply each by the hours of interruption.',
      'Count a manual visit against your available time. Deduct any electricity used from the shared reserve.',
    ],
    example:
      'Two 100 W loads over three hours need 600 Wh together. With 300 Wh available, covering one fully leaves nothing for the other.',
    task: 'Compare hand operation with automatic vents on the same seed. Continue to the next decision.',
    question: 'The vents used 240 Wh from a 400 Wh reserve. What remains for circulation?',
    answers: ['160 Wh', '400 Wh'],
    correct: 0,
    why: 'Both devices share a single reserve.',
  },
  {
    id: 'aqua',
    title: 'What would a recirculating garden still need?',
    need: 'Food',
    system: 'Growing',
    project: 'Start a garden',
    game: 'aqua',
    pages: [35, 71, 72],
    refs: [],
    requires: ['power'],
    related: ['glass', 'cash', 'automate'],
    intro:
      'A smaller trial can leave more reserve for interruptions. It also produces less in a good cycle.',
    steps: [
      'Separate equipment purchases from recurring inputs.',
      'Check the reserve remaining after other uses.',
      'Compare full, reduced and postponed operation under the same interruption.',
    ],
    example:
      'At a modeled 100 W for four hours, a full system needs 400 Wh. A half-load trial in this exercise needs 200 Wh.',
    task: 'Repeat the same seed with different reserve sizes. Compare food, external inputs and spending.',
    question: 'What determines how much reserve the second system can use?',
    answers: ['The original battery label', 'The usable energy left after other loads'],
    correct: 1,
    why: 'A reserve can be spent only once during the outage.',
  },
)
prompts.glass =
  'Compare the book’s electricity budget with the shared loads in this fictional greenhouse.'
prompts.aqua =
  'Use the book’s water and energy chapters to identify dependencies. The recirculation exercise is original.'
