import { waterDays } from './reserves.ts'
import { lessons as library } from '../../../shared/guide/content.ts'
import type { State } from './state.ts'

// Page numbers refer to the supplied edition. Prompts and mechanics are game adaptations.
function page(number: number, idea: string, skills: number[] = [], jobs: string[] = []) {
  return { number, idea, skills, jobs }
}
export const notes: Record<string, ReturnType<typeof page>> = {
  priority: page(
    13,
    'I can start with a plan for this property and choose one job today.',
    [],
    ['think'],
  ),
  water: page(
    35,
    'If the pump stops, how will I reach the water? I’ll check my reserve and spare.',
    [],
    ['inspect', 'maintain', 'fix', 'part'],
  ),
  barrel: page(
    53,
    'How much room is left for the next rain? I’ll hold off on unnecessary pumping.',
    [],
    ['rain:wait'],
  ),
  power: page(
    72,
    'I’ll compare battery capacity with a day of actual loads before adding more.',
    [],
    ['panel', 'study:download', 'tech:rack'],
  ),
  tools: page(
    259,
    'Can I finish with a hand tool or borrow the drill before buying anything?',
    [],
    ['borrow', 'tech:rows', 'store:work'],
  ),
  survey: page(108, 'I’ll draw the paths and beds before marking another planting area.', [7]),
  reach: page(176, 'I’ll test my reach from each path before committing to a bed width.', [7]),
  soil: page(114, 'I’ll check the soil before deciding what to add.', [15]),
  compost: page(
    254,
    'Garden trimmings and kitchen scraps can go back into the soil as finished compost.',
    [1, 2],
  ),
  mulch: page(
    114,
    'I’ll clear established weeds before covering bare soil to slow new weeds.',
    [3, 12],
  ),
  rotation: page(109, 'I’ll check the previous crop family before choosing a bed.', [6]),
  calendar: page(108, 'I’ll note when each bed is actually free for the next crop.', [4]),
  irrigation: page(
    128,
    'I’ll check the soil under the mulch before making another watering trip.',
    [5],
    ['tech:run'],
  ),
  shelter: page(
    134,
    'A closed frame can overheat in sunshine. I’ll make sure I can open it.',
    [],
    ['open', 'cover'],
  ),
  nursery: page(120, 'Once shoots emerge I need to check the light reaching each tray.', [8]),
  transplant: page(
    124,
    'I’ll prepare the hole first, then settle the soil around the roots.',
    [10],
  ),
  bed: page(181, 'I can train climbing plants up a support and leave the path clear.', [9]),
  potato: page(156, 'I’ll compare maturity dates before choosing which potatoes to plant.', [13]),
  seedlog: page(
    184,
    'I’ll keep the lot label and check suitability before saving seed.',
    [],
    ['keep'],
  ),
  wilt: page(
    100,
    'Drooping leaves are a reason to check the root zone before watering.',
    [],
    ['field:probe', 'field:look'],
  ),
  storage: page(
    220,
    'I’ll check how much room I have before lifting the roots.',
    [14],
    ['store:frame', 'store:work'],
  ),
  preserve: page(
    217,
    'Drying takes time and energy. I’ll match the batch to what I can process.',
    [11],
  ),
  yield: page(98, 'I’ll start with what we eat and work back to planting space.', [], ['portion']),
}
function card(id: string, title: string, pages: number[], steps: string[]) {
  return { id, title, need: 'Food', system: 'Garden', intro: notes[id].idea, pages, steps }
}
export const bookLessons = [
  ...library,
  card(
    'mulch',
    'Where will mulch help?',
    [113, 114, 129],
    [
      'Check that the ground has warmed and remove established weeds.',
      'Compare one covered bed with a similar bare bed. Record watering and weeding time.',
    ],
  ),
  card(
    'rotation',
    'What grew here last year?',
    [108, 109, 110],
    [
      'Label beds and write down the last crop family.',
      'Look for another cleared bed if the next crop repeats that family. The simulation remembers one previous crop.',
    ],
  ),
  card(
    'irrigation',
    'Does this bed need another watering?',
    [128, 129],
    [
      'Check below the surface and look at recent rain.',
      'Reserve household water before choosing a hand pass or drip lines.',
    ],
  ),
  card(
    'shelter',
    'When should I open a cold frame?',
    [134],
    [
      'Compare the warmth under cover with outside conditions.',
      'Open the cover if heat is building up. Recheck conditions as the day cools.',
    ],
  ),
  card(
    'nursery',
    'Are the seedlings getting enough light?',
    [119, 120],
    [
      'Check whether shoots lean towards a brighter spot.',
      'Compare trays before paying for more lighting.',
    ],
  ),
  card(
    'transplant',
    'How can I disturb the roots less?',
    [123, 124, 125],
    [
      'Prepare the new space before moving a plant.',
      'Watch the root ball as it comes out. Record how the transplant settles.',
    ],
  ),
]
const byId = new Map(bookLessons.map((l) => [l.id, l]))
const bySkill = Array.from({ length: 16 }, (_, i) =>
  Object.keys(notes).filter((id) => notes[id].skills.includes(i)),
)
export function knows(s: State, id: number) {
  return (
    s.course.skills.includes(id) ||
    (s.cfg.backyard && bySkill[id].some((key) => s.read.includes(key)))
  )
}
export function bookLine(id: string) {
  const lesson = byId.get(id)!
  const n = notes[id]
  return n
    ? 'Backyard · p. ' + n.number + ' · ' + n.idea
    : 'My exercise · ' + lesson.steps[0] + ' Related reading · p. ' + lesson.pages[0] + '.'
}
export function readingChoice(s: State) {
  const c = s.cfg
  const order = [
    c.well && (!s.pump || waterDays(s) < 2) && 'water',
    s.field.issue && 'wilt',
    s.beds.some((b) => b.ready) && 'storage',
    s.beds.some((b) => b.covered) && 'shelter',
    s.beds.some((b) => b.crop && !b.wet) && 'irrigation',
    s.scraps >= 7 && 'compost',
    s.beds.some((b) => b.crop) && 'mulch',
    s.reference,
    'priority',
    'water',
    'soil',
    'survey',
    'rotation',
    'potato',
    'seedlog',
    !c.grid && 'power',
    s.tech.rack && 'nursery',
    'wilt',
    'compost',
    'shelter',
    'calendar',
    'bed',
    'storage',
    'preserve',
    ...Object.keys(notes),
    ...library.map((l) => l.id),
  ]
  const id = order.find(
    (k): k is string => typeof k === 'string' && byId.has(k) && !s.read.includes(k),
  )
  return id ? byId.get(id) : undefined
}

// Record a source only when the player actually carries out a related action.
export function applyReading(s: State, job: string, skill: number) {
  if (!s.cfg.backyard || !s.read.length) return ''
  const key = job.split(':')[0]
  const id = s.read.find((id) => {
    const n = notes[id]
    return (
      n &&
      !s.applied.includes(id) &&
      (n.skills.includes(skill) || n.jobs.includes(job) || n.jobs.includes(key))
    )
  })
  if (!id) return ''
  s.applied.push(id)
  return ' Backyard · p. ' + notes[id].number + '.'
}
