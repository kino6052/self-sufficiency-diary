import { knows } from './backyard.ts'
import { stream } from '../../../shared/world/generate.ts'
import { retention } from './field.ts'
import type { State } from './state.ts'

// Some observations come from the completed job. Other details use a separate seeded stream.
// These are notebook exercises, never diagnoses of a live crop.
function drill(task: string, question: string, a: string, b: string, left: string, right: string) {
  return { task, question, clues: [a, b], responses: [left, right] }
}
export const drills: Record<number, ReturnType<typeof drill>> = {
  1: drill(
    'Adding compost',
    'Where did the compost go?',
    'There was a mound at one end.',
    'The layer was even across the bed.',
    'Divide the batch along the bed first',
    'Keep the same spreading pattern',
  ),
  2: drill(
    'Starting compost',
    'What did the handful tell me?',
    'It dripped when squeezed.',
    'It crumbled into dry dust.',
    'Mix in dry stems',
    'Moisten the dry material',
  ),
  3: drill(
    'Mulching',
    'What needed adjusting around the plants?',
    'The mulch touched the stems.',
    'There were bare strips between rows.',
    'Pull mulch back from stems',
    'Redistribute mulch over the gaps',
  ),
  4: drill(
    'Clearing a bed',
    'What was left under the old cover?',
    'The stems were loose on the surface.',
    'Tough roots were still anchored.',
    'Rake up the loose stems',
    'Loosen the roots before pulling',
  ),
  5: drill(
    'Hand watering',
    'How much water could the soil still hold?',
    'It was already near capacity after watering.',
    'There was still room to retain rain.',
    'Very little · watch for runoff',
    'Some more · check again after rain',
  ),
  6: drill(
    'Sowing beans by hand',
    'Did I repeat the last crop?',
    'The preceding crop was also beans.',
    'The log showed no previous beans in this bed.',
    'Flag the repeat for next season',
    'Record this bean planting on the map',
  ),
  7: drill(
    'Marking out beds',
    'Could I reach the middle from the paths?',
    'I had to step on the soil.',
    'Both sides were within reach.',
    'Narrow the planting area',
    'Keep the marked width',
  ),
  8: drill(
    'Tending the spinach rack',
    'Was the tray ready for cutting?',
    'The growing cycle was incomplete.',
    'The tray had reached the cutting stage.',
    'Keep the lights on schedule',
    'Log the cut and check the next tray',
  ),
  9: drill(
    'Building support frames',
    'Did the frame leave room for ties?',
    'The support crossed the access side.',
    'I could reach every tie from the path.',
    'Move the brace to the far side',
    'Keep the brace in place',
  ),
  10: drill(
    'Planting tomatoes',
    'How did the transplant plug hold together?',
    'Dry mix fell away from the roots.',
    'The moist plug slid out intact.',
    'Moisten the next plug before moving it',
    'Keep the same handling method',
  ),
  11: drill(
    'Loading the dryer',
    'How evenly did I load the trays?',
    'The slices overlapped.',
    'The slices lay in one layer.',
    'Spread the pieces apart',
    'Keep the same tray load',
  ),
  12: drill(
    'Hand weeding',
    'What was spreading along the row?',
    'A runner linked several rooted shoots.',
    'The shoots were separate seedlings.',
    'Trace the runner to each rooted point',
    'Pull the individual seedlings',
  ),
  13: drill(
    'Planting potatoes',
    'Could I compare the planting lots later?',
    'The row labels lost their lot numbers.',
    'The labels matched the planting log.',
    'Mark both ends with the lot number',
    'Keep the existing labels',
  ),
  14: drill(
    'Lifting roots',
    'Where did the fork meet the roots?',
    'The fork caught the outer roots.',
    'The root mass came up intact.',
    'Start farther from the plant',
    'Keep the same lifting distance',
  ),
  15: drill(
    'Checking soil',
    'What did the texture tell me?',
    'The sample was sandy.',
    'The sample held more water than sand.',
    'Check sooner for drying',
    'Allow longer between moisture checks',
  ),
}

type Case = { id: number; answer: number; checked: boolean; day: number }
export function practicalJournal() {
  return {
    active: null as Case | null,
    passes: {} as Record<number, number>,
    errors: 0,
    saved: 0,
    savedByTask: {} as Record<number, number>,
    spent: 0,
    feedback: '',
    news: '',
  }
}

const jobs: Record<string, number> = {
  compost: 2,
  clear: 4,
  irrigate: 5,
  'plant:bean': 6,
  expand: 7,
  'tech:tend': 8,
  'plant:tomato': 10,
  dry: 11,
  'field:weed': 12,
  'plant:potato': 13,
}
const indexed: Record<string, number> = { amend: 1, mulch: 3, frame: 9, soil: 15 }
export function skillFor(s: State, id: string) {
  if (Object.hasOwn(jobs, id)) return jobs[id]
  const split = id.indexOf(':')
  if (split < 0) return 0
  const key = id.slice(0, split)
  if (key === 'lift' || key === 'keep') {
    const crop = s.beds[Number(id.slice(split + 1))]?.crop
    return crop === 'potato' || crop === 'carrot' ? 14 : 0
  }
  return Object.hasOwn(indexed, key) ? indexed[key] : 0
}
export function practiceProgress(s: State, id: number) {
  const n = s.practice.passes[id] ?? 0
  return (
    drills[id].task +
    ' · ' +
    (n >= s.cfg.practiceDays ? 'mastered' : n + '/' + s.cfg.practiceDays + ' reviews')
  )
}

export function practiceSaving(s: State, id: number, min: number) {
  return (s.practice.passes[id] ?? 0) >= s.cfg.practiceDays
    ? Math.min(Math.max(0, min - 1), Math.round((min * s.cfg.practicePercent) / 100))
    : 0
}

export function recordJob(s: State, id: number, saved: number, bed?: number) {
  const p = s.practice
  if (saved) {
    p.saved += saved
    const prior = p.savedByTask[id] ?? 0
    p.savedByTask[id] = prior + saved
    if (prior) return ''
    return ' Practice saved ' + saved + ' min.'
  }
  if (!id || p.active || !knows(s, id) || (p.passes[id] ?? 0) >= s.cfg.practiceDays) return ''
  const plot = bed === undefined ? undefined : s.beds[bed]
  let answer: number
  if (id === 5 && plot) answer = Number(plot.wet < retention(plot))
  else if (id === 6 && plot) answer = Number(plot.previous !== 'bean')
  else if (id === 8) answer = Number(s.tech.growth >= s.cfg.rackDays)
  else if (id === 15 && plot) answer = Number(plot.texture !== 1)
  else answer = stream(s.world.seed, 'practice/' + id + '/' + s.day)(2)
  p.active = { id, answer, checked: false, day: s.day }
  return ' I’ll review this tomorrow.'
}
export function reviewPrompt(s: State) {
  const a = s.practice.active
  if (!a || a.day >= s.day) return ''
  const d = drills[a.id]
  return d.task + ' · ' + d.question + (a.checked ? ' ' + d.clues[a.answer] : '')
}
type Add = (id: string, label: string, min: number, work: () => string) => void
export function practicalActions(s: State, add: Add) {
  const p = s.practice,
    a = p.active
  if (!a || a.day >= s.day) return
  const d = drills[a.id]
  if (!a.checked)
    add('try:inspect', 'Check my field notes', s.cfg.inspectMin, () => {
      a.checked = true
      p.spent += s.cfg.inspectMin
      return d.clues[a.answer]
    })
  d.responses.forEach((label, i) =>
    add('try:' + a.id + ':' + i, label, s.cfg.reviewMin, () => {
      p.spent += s.cfg.reviewMin
      if (i !== a.answer) {
        p.errors++
        a.checked = true
        p.feedback =
          'I had to reconsider. ' +
          d.clues[a.answer] +
          ' I spent ' +
          s.cfg.reviewMin +
          ' min on the wrong approach.'
        return p.feedback
      }
      p.active = null
      p.passes[a.id] = (p.passes[a.id] ?? 0) + 1
      p.feedback = d.clues[i] + ' ' + label + '. ' + practiceProgress(s, a.id) + '.'
      return p.feedback
    }),
  )
}

export function reviewWork(s: State, attempt: (id: string, reason: string) => boolean) {
  const p = s.practice,
    a = p.active,
    c = s.cfg
  if (!a || a.day >= s.day || s.left < c.reviewMin + c.inspectMin + 30 || s.fatigue >= 2) return
  if (!a.checked) {
    if (!p.errors && !p.passes[a.id]) {
      attempt('try:' + a.id + ':0', 'I went with my first impression.')
      return
    }
    if (!attempt('try:inspect', 'I checked my field notes.')) return
  }
  if (a.checked) attempt('try:' + a.id + ':' + a.answer, 'I matched the job to my notes.')
}
