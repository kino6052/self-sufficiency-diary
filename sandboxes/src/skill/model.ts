export const courses = {
  home: { name: 'Kitchen garden', width: 120, depth: 90, offsets: [10, -5, 15, 5] },
  orchard: { name: 'Orchard rows', width: 200, depth: 150, offsets: [-15, 10, -5, 10] },
  allotment: { name: 'Village allotment', width: 160, depth: 120, offsets: [5, -15, 10, -5] },
}
export type Course = keyof typeof courses
export const labels = {
  confident: 'I’m sure it fits',
  uncertain: 'I’m unsure',
  guide: 'Read the string guide',
  coach: 'Ask Ania to show me',
  cross: 'Compare both diagonals',
  span: 'Measure the front and rear',
  check: 'Call the layout finished',
  left5: 'Both pegs left',
  right5: 'Both pegs right',
  aLeft: 'A left',
  aRight: 'A right',
  bLeft: 'B left',
  bRight: 'B right',
  routine: 'Repeat my familiar routine',
  again: 'Practise another set',
}
export type Action = keyof typeof labels
export const minutes: Record<Action, number> = {
  confident: 0,
  uncertain: 0,
  guide: 12,
  coach: 8,
  cross: 4,
  span: 3,
  check: 5,
  left5: 2,
  right5: 2,
  aLeft: 3,
  aRight: 3,
  bLeft: 3,
  bRight: 3,
  routine: 6,
  again: 0,
}
type Result = {
  overconfident: boolean
  round: number
  mode: 'guided' | 'routine' | 'independent'
  failed: number
  time: number
}
export type State = {
  confidence?: 'confident' | 'uncertain'
  overconfident: boolean
  course: Course
  round: number
  left: number
  right: number
  elapsed: number
  started: number
  failed: number
  independent: number
  coached: boolean
  hintCurrent: boolean
  guide: boolean
  knowsCross: boolean
  split: boolean
  diagonals: boolean
  widths: boolean
  results: Result[]
  path: Action[]
  entries: { time: number; round: number; text: string }[]
}
function pegs(course: Course, round: number) {
  const offset = courses[course].offsets[round]
  return { left: offset, right: round === 3 ? -offset : offset }
}
export function begin(course: Course): State {
  return {
    overconfident: false,
    course,
    round: 0,
    ...pegs(course, 0),
    elapsed: 0,
    started: 0,
    failed: 0,
    independent: 0,
    coached: false,
    hintCurrent: false,
    guide: false,
    knowsCross: false,
    split: false,
    diagonals: false,
    widths: false,
    results: [],
    path: [],
    entries: [
      {
        round: 0,
        time: 0,
        text: 'Ania set the front pegs. I tied the string around the other two. It looked straight until I stepped back.',
      },
    ],
  }
}
export function measure(s: State) {
  const { width, depth } = courses[s.course]
  const diagonal = (x: number) => Math.round(Math.hypot(x, depth) * 10) / 10
  return {
    front: width,
    rear: width + s.right - s.left,
    across: diagonal(width + s.right),
    back: diagonal(width - s.left),
  }
}
export function stage(s: State) {
  if (s.results.some((r) => r.round === 3 && r.mode === 'independent'))
    return 'Applied in a changed layout'
  if (s.independent >= 2) return 'Familiar layouts practised'
  if (s.independent) return 'First independent layout'
  return 'Learning the basics'
}
const shifts: Partial<Record<Action, [number, number]>> = {
  left5: [-5, -5],
  right5: [5, 5],
  aLeft: [-5, 0],
  aRight: [5, 0],
  bLeft: [0, -5],
  bRight: [0, 5],
}
export function options(s: State): Action[] {
  if (s.round === 4) return ['again']
  const ids: Action[] = []
  if (!s.guide) ids.push('guide')
  if (!s.hintCurrent) ids.push('coach')
  if (!s.widths) ids.push('span')
  if (s.knowsCross && !s.diagonals) ids.push('cross')
  for (const [key, [a, b]] of Object.entries(shifts)) {
    if ((a === 0 || b === 0) && !s.split) continue
    if (Math.abs(s.left + a) <= 30 && Math.abs(s.right + b) <= 30) ids.push(key as Action)
  }
  if (s.independent >= 2 && s.round < 3 && !s.coached && s.left === s.right && (s.left || s.right))
    ids.push('routine')
  if (!s.confidence) ids.push('confident', 'uncertain')
  ids.push('check')
  return ids
}
export function advice(s: State) {
  if (!s.left && !s.right)
    return 'The rear corners are lined up. Check the lengths before you finish.'
  if (s.left === s.right)
    return (
      'Move both rear pegs ' + (s.left > 0 ? 'left' : 'right') + ' by ' + Math.abs(s.left) + ' cm.'
    )
  const x = s.left || s.right
  return (
    'Move ' +
    (s.left ? 'A' : 'B') +
    ' ' +
    (x > 0 ? 'left' : 'right') +
    ' by ' +
    Math.abs(x) +
    ' cm. Then look at the other peg.'
  )
}
export const lesson =
  'Measure from D to B and from C to A. With equal front and rear widths on these parallel lines, a longer D–B means the rear pair sits too far right. Move it left. If C–A is longer, move right. Check the widths before trusting the comparison.'
export function act(s: State, id: Action): State {
  if (!options(s).includes(id)) throw Error('Unavailable action: ' + id)
  const n = {
    ...s,
    elapsed: s.elapsed + minutes[id],
    path: [...s.path, id],
    entries: [...s.entries],
  }
  const note = (text: string) => n.entries.push({ time: n.elapsed, round: n.round, text })
  const m = measure(s)
  const shift = shifts[id]
  if (shift) {
    n.hintCurrent = false
    n.confidence = undefined
    n.left += shift[0]
    n.right += shift[1]
    n.diagonals = false
    n.widths = false
    note(labels[id] + ' · 5 cm. I’ll need fresh measurements.')
    return n
  }
  switch (id) {
    case 'confident':
    case 'uncertain':
      n.confidence = id
      note(labels[id] + '.')
      break
    case 'guide':
      n.guide = true
      n.knowsCross = true
      note(lesson)
      break
    case 'coach':
      n.coached = true
      n.hintCurrent = true
      n.knowsCross = true
      if (s.left !== s.right) n.split = true
      note('Ania stood at the front and pointed. “' + advice(s) + '”')
      break
    case 'span':
      n.widths = true
      if (m.front !== m.rear) n.split = true
      note(
        'D–C measures ' +
          m.front +
          ' cm. A–B measures ' +
          m.rear +
          ' cm.' +
          (m.front !== m.rear
            ? ' The pegs can slide separately. I’d been moving them as a pair.'
            : ''),
      )
      break
    case 'cross':
      n.diagonals = true
      note(
        'D–B is ' +
          m.across +
          ' cm. C–A is ' +
          m.back +
          ' cm.' +
          (m.across === m.back ? ' They match.' : ''),
      )
      break
    case 'again':
      Object.assign(n, pegs(s.course, 0))
      n.round = 0
      n.started = n.elapsed
      n.failed = 0
      n.overconfident = false
      n.coached = false
      n.hintCurrent = false
      n.widths = false
      n.diagonals = false
      note('I put the pegs back in their starting places. I want to see what I remember.')
      break
    case 'check':
    case 'routine': {
      n.confidence = undefined
      if (id === 'check' && (s.left || s.right)) {
        if (s.confidence === 'confident') n.overconfident = true
        n.failed++
        n.knowsCross = true
        note(
          s.left !== s.right
            ? 'The template won’t fit. Ania asked whether I’d checked the length of the rear edge.'
            : 'The template hangs over one corner. Ania held the tape across opposite corners. I can try that now.',
        )
        break
      }
      const mode = id === 'routine' ? 'routine' : s.coached ? 'guided' : 'independent'
      n.results = [
        ...s.results,
        {
          overconfident: s.overconfident,
          round: s.round,
          mode,
          failed: s.failed,
          time: n.elapsed - s.started,
        },
      ]
      if (mode === 'independent') n.independent++
      n.left = 0
      n.right = 0
      note(
        mode === 'routine'
          ? 'I checked the width, compared the diagonals and adjusted the string by habit. The template fits.'
          : mode === 'guided'
            ? 'It fits. I still had Ania talking me through it.'
            : 'The template fits all four corners. I did this one myself.',
      )
      n.round++
      if (n.round < 4) {
        Object.assign(n, pegs(s.course, n.round))
        n.failed = 0
        n.overconfident = false
        n.coached = false
        n.hintCurrent = false
        n.started = n.elapsed
        n.diagonals = false
        n.widths = false
        note(
          [
            '',
            'The next strip looks almost the same. I’m tempted to repeat the last move.',
            'One more strip beside the others. My hands remember where to put the tape.',
            'The last set of pegs was here when I arrived. Someone else tied the rear string.',
          ][n.round],
        )
      }
      break
    }
  }
  return n
}
export function run(course: Course, path: Action[]) {
  return path.reduce(act, begin(course))
}
