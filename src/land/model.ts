export const properties = { brook: 'Property A', hill: 'Property B', lane: 'Property C' }
export type Property = keyof typeof properties
export const places = {
  house: 'House',
  well: 'Well',
  shed: 'Shed',
  kitchen: 'Kitchen strip',
  orchard: 'Orchard',
  meadow: 'Meadow',
}
export type Place = keyof typeof places
export const plots = ['kitchen', 'orchard', 'meadow'] as const
export type Plot = (typeof plots)[number]
export function isPlot(p: Place): p is Plot {
  return plots.some((id) => id === p)
}
export const routes: Record<Place, Place[]> = {
  house: ['well', 'kitchen', 'shed'],
  well: ['house', 'meadow'],
  shed: ['house', 'kitchen', 'orchard'],
  kitchen: ['house', 'shed'],
  orchard: ['shed', 'meadow'],
  meadow: ['well', 'orchard'],
}
export const tasks = {
  tape: 'Take the measuring tape',
  hose: 'Read the hose marking',
  measure: 'Measure the route from the well',
  pin: 'Pencil in this plot',
  afternoon: 'Return here after lunch',
  tomorrow: 'Go home and sleep',
  commit: 'Use my pencilled plot',
  defer: 'Leave the decision open',
}
export type Action = Place | keyof typeof tasks
type Facts = { am: boolean; pm: boolean; drain: boolean; distance: number }
type PropertyData = { hose: number; plots: Record<Plot, Facts> }
const land: Record<Property, PropertyData> = {
  brook: {
    hose: 20,
    plots: {
      kitchen: { am: true, pm: false, drain: true, distance: 12 },
      orchard: { am: true, pm: true, drain: true, distance: 18 },
      meadow: { am: true, pm: true, drain: false, distance: 16 },
    },
  },
  hill: {
    hose: 15,
    plots: {
      kitchen: { am: true, pm: true, drain: true, distance: 14 },
      orchard: { am: true, pm: true, drain: true, distance: 23 },
      meadow: { am: false, pm: true, drain: true, distance: 13 },
    },
  },
  lane: {
    hose: 25,
    plots: {
      kitchen: { am: true, pm: true, drain: false, distance: 10 },
      orchard: { am: false, pm: true, drain: true, distance: 21 },
      meadow: { am: true, pm: true, drain: true, distance: 24 },
    },
  },
}
export type State = {
  property: Property
  day: number
  time: number
  at: Place
  visited: Place[]
  observations: Record<Plot, Partial<Facts>>
  hose?: number
  tape: boolean
  pin?: Plot
  ending?: 'commit' | 'defer'
  path: Action[]
  entries: { day: number; time: number; text: string }[]
}
export function begin(property: Property): State {
  return {
    property,
    day: 1,
    time: 540,
    at: 'house',
    visited: ['house'],
    observations: { kitchen: {}, orchard: {}, meadow: {} },
    tape: false,
    path: [],
    entries: [
      {
        day: 1,
        time: 540,
        text: 'The previous owner wrote “Meadow stays dry. Good spot for the bed.” I copied it into my notebook with a question mark. Rain is due tonight.',
      },
    ],
  }
}
export function view(s: State) {
  const { property, ...known } = s
  return { ...known, seen: [...new Set(s.visited.flatMap((p) => [p, ...routes[p]]))] }
}
export function clock(m: number) {
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
}
export function duration(s: State, id: Action) {
  if (id in places) return s.visited.includes(id as Place) ? 10 : 20
  switch (id) {
    case 'tape':
    case 'hose':
      return 10
    case 'measure':
      return 30
    case 'pin':
      return 5
    default:
      return 0
  }
}
export function options(s: State): Action[] {
  if (s.ending) return []
  const out: Action[] = [...routes[s.at]]
  if (s.at === 'shed' && !s.tape) out.push('tape')
  if (s.at === 'well' && !s.hose) out.push('hose')
  if (isPlot(s.at)) {
    if (s.tape && !s.observations[s.at].distance) out.push('measure')
    if (s.pin !== s.at) out.push('pin')
  }
  if (s.time < 840) out.push('afternoon')
  if (s.day < 3) out.push('tomorrow')
  if (s.pin) out.push('commit')
  out.push('defer')
  return out.filter((id) => s.time + duration(s, id) <= (s.time < 840 ? 720 : 1020))
}
function visit(s: State) {
  const where = s.at
  if (where === 'house') return 'Back in the kitchen. I spread the sketch on the table.'
  if (where === 'well')
    return s.hose
      ? 'The hose is coiled up beside the well.'
      : 'A hose is coiled behind the well. There’s a faded marking on it.'
  if (where === 'shed')
    return s.tape
      ? 'I passed the empty hook where the tape hung.'
      : 'An old measuring tape hangs on a nail behind the door.'
  const actual = land[s.property].plots[where]
  const period = s.time < 840 ? 'am' : 'pm'
  const obs = { ...s.observations[where], [period]: actual[period] }
  let text = places[where] + ' · ' + (actual[period] ? 'Direct sun.' : 'In shadow.')
  if (s.day === 2) {
    obs.drain = actual.drain
    text += actual.drain
      ? ' No puddles after last night’s rain.'
      : ' Standing water after last night’s rain.'
    if (where === 'meadow' && !actual.drain) text += ' So much for “stays dry”.'
  }
  s.observations[where] = obs
  return text
}
export function act(s: State, id: Action): State {
  if (!options(s).includes(id)) throw Error('Unavailable decision: ' + id)
  const n: State = {
    ...s,
    path: [...s.path, id],
    time: s.time + duration(s, id),
    observations: { ...s.observations },
  }
  let text = ''
  if (id in places) {
    n.at = id as Place
    if (!s.visited.includes(n.at)) n.visited = [...s.visited, n.at]
    text = visit(n)
  } else
    switch (id) {
      case 'afternoon':
        n.time = 840
        text = 'After lunch. ' + visit(n)
        break
      case 'tomorrow':
        n.time = 540
        n.day++
        n.at = 'house'
        text =
          n.day === 2
            ? 'It rained in the night. I can finally check where water collects.'
            : 'The ground has dried. I have one more day to decide.'
        break
      case 'tape':
        n.tape = true
        text =
          'The tape still winds up. Now I can measure the route a hose would take to each plot.'
        break
      case 'hose':
        n.hose = land[n.property].hose
        text = 'I unrolled the hose to check it. ' + n.hose + ' m from end to end.'
        break
      case 'measure': {
        const plot = n.at as Plot
        const distance = land[n.property].plots[plot].distance
        n.observations[plot] = { ...n.observations[plot], distance }
        text =
          places[plot] +
          ' · ' +
          distance +
          ' m from the well by a usable hose route, including the bends.'
        break
      }
      case 'pin':
        n.pin = n.at as Plot
        text =
          (s.pin
            ? 'I moved the pencil mark from the ' + places[s.pin].toLowerCase() + ' to the '
            : 'I put a pencil mark by the ') +
          places[n.pin].toLowerCase() +
          '. I can change my mind.'
        break
      case 'commit':
        n.ending = id
        text = 'I chose the ' + places[n.pin!].toLowerCase() + ' for the first trial.'
        break
      case 'defer':
        n.ending = id
        text =
          'I put the plan away for now. I want more than a first impression before I start digging.'
        break
    }
  n.entries = [...s.entries, { day: n.day, time: n.time, text }]
  return n
}
export function run(property: Property, path: Action[]) {
  return path.reduce(act, begin(property))
}
export function missing(s: State, plot: Plot) {
  const o = s.observations[plot]
  const gaps: string[] = []
  if (o.am === undefined) gaps.push('morning light')
  if (o.pm === undefined) gaps.push('afternoon light')
  if (o.drain === undefined) gaps.push('puddles after rain')
  if (!o.distance) gaps.push('hose route')
  if (!s.hose) gaps.push('hose length')
  return gaps
}
export function report(s: State) {
  if (!s.ending) return undefined
  if (s.ending === 'defer' || !s.pin)
    return { issues: [], gaps: s.pin ? missing(s, s.pin) : [], deferred: true }
  const site = land[s.property],
    plot = site.plots[s.pin]
  const issues: string[] = []
  if (!plot.am || !plot.pm)
    issues.push('The plot was shaded in the ' + (!plot.am ? 'morning' : 'afternoon') + '.')
  if (!plot.drain) issues.push('Water pooled after rain.')
  if (plot.distance > site.hose)
    issues.push('The hose fell ' + (plot.distance - site.hose) + ' m short.')
  return { issues, gaps: missing(s, s.pin), deferred: false }
}

export function claim(s: State) {
  const result = s.observations.meadow.drain
  return result === undefined ? 'Untested' : result ? 'Consistent with one shower' : 'Contradicted'
}
export function inspect(s: State) {
  return structuredClone(land[s.property])
}
