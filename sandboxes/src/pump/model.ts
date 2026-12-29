export const cases = ['A', 'B', 'C', 'D', 'E'] as const
export type Incident = (typeof cases)[number]
export const diagnoses = {
  tap: 'Kitchen branch obstruction',
  filter: 'Blocked house filter',
  supply: 'Pump supply interruption',
  pump: 'Pump drive fault',
  well: 'Low well level',
}
export type Cause = keyof typeof diagnoses
const hidden: Record<Incident, Cause> = { A: 'tap', B: 'filter', C: 'supply', D: 'pump', E: 'well' }
const causes = Object.keys(diagnoses) as Cause[]
export const checks = {
  bath: ['Read the bathroom flow log', 5],
  map: ['Find the plumbing sketch', 10],
  pressure: ['Read the tank pressure history', 10],
  signal: ['Check the controller’s supply record', 10],
  level: ['Read the well level record', 15],
  bridge: ['Ask Ania for a spare water container', 15],
  guide: ['Read the technician’s notebook', 20],
} as const
type Check = keyof typeof checks
export type Action = Check | Cause | 'general'
export type State = { incident: Incident; path: Action[]; minutes: number }
export function begin(incident: Incident): State {
  return { incident, path: [], minutes: 0 }
}
export function available(s: State): Action[] {
  if (s.path.some((id) => id in diagnoses || id === 'general')) return []
  const options: Check[] = ['bath', 'map', 'bridge', 'guide']
  if (s.path.includes('map')) options.push('pressure', 'signal', 'level')
  return [...options.filter((id) => !s.path.includes(id)), ...causes, 'general']
}
export function act(s: State, id: Action): State {
  if (!available(s).includes(id)) throw Error('Unavailable choice')
  return {
    ...s,
    path: [...s.path, id],
    minutes: s.minutes + (id in checks ? checks[id as Check][1] : 5),
  }
}
export function run(code: Incident, path: Action[]) {
  return path.reduce(act, begin(code))
}

// The instruments are recordings from the same incident, independent of reading order.
function record(cause: Cause, id: Action): string {
  const supplied = cause !== 'supply'
  const tank = cause === 'tap' || cause === 'filter'
  switch (id) {
    case 'bath':
      return cause === 'tap' ? 'Bathroom at 07:59 · 6 L/min' : 'Bathroom at 07:59 · 0 L/min'
    case 'pressure':
      return tank ? 'Tank · 2.8 → 2.7 → 2.8 bar' : 'Tank · 2.8 → 1.2 → 0 bar'
    case 'signal':
      return supplied ? 'Supply monitor · power present' : 'Supply monitor · power absent'
    case 'level':
      return cause === 'well' ? 'Well sensor · below the intake' : 'Well sensor · above the intake'
    case 'map':
      return 'The tank sits before the shared filter. Only after the filter does the pipe split. The service app still has this morning’s recordings.'
    case 'bridge':
      return 'Ania dropped off a spare container. I can keep our lunch plans even if the taps stay dry. I promised to take it back tomorrow.'
    case 'guide':
      return 'Start where the pipe splits. Is the other tap affected? If both taps fail, compare tank pressure upstream of the filter. An empty tank leaves several possibilities. Power at the controller tells me nothing about the water level.'
    default:
      return id === 'general'
        ? 'I asked for a general assessment.'
        : 'I booked a visit for a suspected fault. My working theory was “' + diagnoses[id] + '”.'
  }
}
export function observe(s: State) {
  let minute = 0
  return s.path.map((id) => {
    minute += id in checks ? checks[id as Check][1] : 5
    return { id, minute, text: record(hidden[s.incident], id) }
  })
}
export function possible(s: State) {
  const observations = observe(s)
  return causes.filter((c) => observations.every((o) => record(c, o.id) === o.text))
}
export function assess(s: State, c: Cause) {
  const conflict = observe(s).find((o) => record(c, o.id) !== o.text)
  if (conflict)
    return (
      'This would predict “' + record(c, conflict.id) + '”. The log says “' + conflict.text + '”.'
    )
  return possible(s).length === 1
    ? 'Only this explanation fits the recorded evidence.'
    : 'Still possible. Other explanations fit too.'
}
export function clock(elapsed: number) {
  const m = 480 + elapsed
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
}
const service: Record<Cause, [number, number, string]> = {
  tap: [35, 65, 'Only the kitchen line was obstructed. The plumber cleared the branch.'],
  filter: [55, 110, 'A shared filter had stopped flow to both rooms. The plumber replaced it.'],
  supply: [75, 150, 'The pump had lost its power supply. An electrician restored it.'],
  pump: [
    130,
    420,
    'The drive had failed despite available power and water. A technician replaced it.',
  ],
  well: [
    175,
    190,
    'Water had fallen below the intake. The well service arranged an alternative supply while the well recovered.',
  ],
}
export function report(s: State) {
  const choice = s.path.at(-1)
  if (!choice || available(s).length) return undefined
  const actual = hidden[s.incident]
  const [duration, base, explanation] = service[actual]
  const matched = choice === actual
  const general = choice === 'general'
  const extra = matched ? 0 : general ? 35 : 90
  const restored = s.minutes + duration + extra
  return {
    actual,
    matched,
    general,
    supported: matched && possible(s).length === 1,
    explanation,
    restored,
    cost: base + (matched ? 0 : general ? 45 : 120),
    lunch: restored <= 180 || s.path.includes('bridge'),
  }
}
