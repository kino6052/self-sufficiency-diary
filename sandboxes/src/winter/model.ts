import {
  channel,
  course,
  emptyDesk,
  record,
  study,
  studyChoices,
  type Desk,
  type Study,
  type Topic,
} from '../../../shared/learning/desk.ts'
export const seasons = {
  valley: { name: 'Valley cottage', rate: 5, stock: 60, blackout: [5], offline: [4, 5], cold: 2 },
  ridge: {
    name: 'Remote ridge',
    rate: 6,
    stock: 56,
    blackout: [5],
    offline: [3, 4, 5, 6],
    cold: 3,
  },
  grove: { name: 'Sheltered grove', rate: 4, stock: 66, blackout: [6], offline: [5, 6], cold: 1 },
}
export type Scenario = keyof typeof seasons
export const months = [
  'August',
  'September',
  'October',
  'November',
  'December',
  'January',
  'February',
  'March',
]
const normal = [0, 0, 1, 2, 3, 4, 3, 2]
export const actions = {
  ...course,
  worksheet: ['Ask AI to draft a paper worksheet', 30],
  paper: ['Recalculate on my paper worksheet', 30],
  ask: ['Ask AI about my fuel reserve', 15],
  tutor: ['Ask AI what to investigate next', 15],
  stress: ['Ask AI to model a colder January', 20],
  film: ['Watch a film with a friend', 90],
  read: ['Read my novel', 60],
  audit: ['Compare old heating records', 0],
  count: ['Count usable fuel in the shed', 0],
  insulate: ['Book insulation work · 250 zł', 0],
  order: ['Buy 20 fuel units', 0],
  battery: ['Prepare laptop backup power', 0],
  end: ['Close the month', 0],
} as const
export type Action = keyof typeof actions
export type State = {
  first?: { month: number; used: number; sources: Topic[]; estimate: number; insulated: boolean }
  scenario: Scenario
  month: number
  free: number
  worked: boolean
  desk: Desk
  battery: boolean
  insulated: boolean
  cash: number
  ordered: number
  used: number
  emergency: number
  shortMonths: number
  studyMinutes: number
  restMinutes: number
  path: Action[]
  current: Action[]
  entries: { month: number; text: string }[]
  finished: boolean
}
export function begin(scenario: Scenario): State {
  return {
    scenario,
    month: 0,
    free: 180,
    worked: false,
    desk: emptyDesk(),
    battery: false,
    insulated: false,
    cash: 600,
    ordered: 0,
    used: 0,
    emergency: 0,
    shortMonths: 0,
    studyMinutes: 0,
    restMinutes: 0,
    path: [],
    current: [],
    finished: false,
    entries: [
      {
        month: 0,
        text: 'The seller pencilled “70 units” on the shed door. Is that enough until spring? I have one spare work session and three evening hours to play with this month.',
      },
    ],
  }
}
export function conditions(s: State) {
  const site = seasons[s.scenario]
  const grid = !site.blackout.includes(s.month)
  return { network: !site.offline.includes(s.month), grid, power: grid || s.battery }
}
export function rate(s: State) {
  return seasons[s.scenario].rate - Number(s.insulated)
}
export function stock(s: State) {
  return seasons[s.scenario].stock + s.ordered + s.emergency - s.used
}
export function price(s: State) {
  return s.month < 3 ? 120 : 200
}
export function consult(s: State, cold = false) {
  const mode = channel(s.desk, conditions(s))
  const sources = mode === 'unavailable' ? [] : [...s.desk.index]
  function value(topic: Topic, fallback: number) {
    return sources.includes(topic) ? s.desk.notes.find((n) => n.topic === topic)!.value : fallback
  }
  const per = value('heat', 4) - Number(s.insulated)
  const remaining =
    normal.slice(s.month).reduce((a, b) => a + b, 0) + (cold && s.month <= 5 ? 3 : 0)
  const estimate = per * remaining
  const reserve = Math.max(0, value('stock', 70) + s.ordered + s.emergency - s.used)
  return { channel: mode, sources, estimate, reserve, margin: reserve - estimate }
}
export function options(s: State): Action[] {
  if (s.finished) return []
  const access = conditions(s)
  const ids: Action[] = [...studyChoices(s.desk, access), 'read', 'end']
  if (access.power) ids.push('film')
  if (channel(s.desk, access) !== 'unavailable') {
    ids.push('ask', 'tutor')
    if (s.path.includes('ask') && s.month <= 5) ids.push('stress')
    if (s.desk.index.length === 2 && !s.path.includes('worksheet')) ids.push('worksheet')
  }
  if (s.path.includes('worksheet')) ids.push('paper')
  if (!s.worked) {
    if (s.desk.watched.includes('heat') && !s.desk.notes.some((n) => n.topic === 'heat'))
      ids.push('audit')
    if (s.desk.watched.includes('stock') && !s.desk.notes.some((n) => n.topic === 'stock'))
      ids.push('count')
    if (s.cash >= price(s)) ids.push('order')
    if (!s.insulated && s.cash >= 250 && s.month < 3) ids.push('insulate')
    if (!s.battery && access.grid) ids.push('battery')
  }
  return ids.filter(
    (id) =>
      actions[id][1] <= s.free &&
      (!s.current.includes(id) ||
        id === 'verify' ||
        id === 'index' ||
        (id === 'ask' && s.current.lastIndexOf('index') > s.current.lastIndexOf('ask'))),
  )
}
function advice(s: State) {
  const d = s.desk
  if (!d.watched.includes('heat'))
    return 'I’d start with the heating video. A figure for a typical house could be misleading here.'
  if (!d.notes.some((n) => n.topic === 'heat'))
    return 'Compare the original heating records. A video cannot give us the rate for this house.'
  if (!d.watched.includes('stock'))
    return 'Try the inventory lesson. The number on the door was never checked.'
  if (!d.notes.some((n) => n.topic === 'stock'))
    return 'Count the usable fuel. I cannot see inside your shed.'
  if (d.notes.some((n) => !n.verified)) return 'Check the original figures before I use them.'
  if (d.index.length < 2) return 'Refresh my search index. I am missing at least one record.'
  return 'Both records are searchable. Compare the normal estimate with a cold spell before spending the reserve.'
}
export function act(s: State, id: Action): State {
  if (!options(s).includes(id)) throw Error('Unavailable action: ' + id)
  const cost = actions[id][1]
  const n = {
    ...s,
    path: [...s.path, id],
    current: [...s.current, id],
    free: s.free - cost,
    entries: [...s.entries],
  }
  const note = (text: string) => n.entries.push({ month: n.month, text })
  const site = seasons[s.scenario]
  if (id === 'read' || id === 'film') n.restMinutes += cost
  else n.studyMinutes += cost
  if (!cost && id !== 'end') n.worked = true
  if (id in course) {
    const [desk, text] = study(s.desk, id as Study)
    n.desk = desk
    note(text)
  } else
    switch (id) {
      case 'worksheet':
        note(
          'AI · I copied its worksheet onto paper. Start with my verified count, add deliveries, subtract fuel used. Compare with the remaining cold steps times the house rate, allowing for insulation. I can redo that without the laptop.',
        )
        break
      case 'paper': {
        const estimate = normal.slice(s.month).reduce((a, b) => a + b, 0) * rate(s)
        note(
          'My paper worksheet gives ' +
            stock(s) +
            ' units left and ' +
            estimate +
            ' units needed under ordinary conditions. ' +
            (s.month <= 5
              ? 'Three extra cold steps would use another ' + 3 * rate(s) + ' units.'
              : ''),
        )
        break
      }
      case 'ask':
      case 'stress': {
        const a = consult(s, id === 'stress')
        if (id === 'ask' && !s.first)
          n.first = {
            month: s.month,
            used: s.used,
            sources: a.sources,
            estimate: a.estimate,
            insulated: s.insulated,
          }
        const basis = [
          a.sources.includes('heat') ? 'house record' : 'generic heating rate',
          a.sources.includes('stock') ? 'shed count' : 'seller’s claim',
        ].join(' + ')
        note(
          'AI · ' +
            a.channel +
            ' · ' +
            (id === 'stress' ? 'January three steps colder' : 'ordinary winter') +
            '. “I estimate ' +
            a.estimate +
            ' units of demand and ' +
            a.reserve +
            ' in reserve. That leaves ' +
            (a.margin < 0 ? 'a gap of ' + -a.margin : a.margin + ' spare') +
            '.” Basis: ' +
            basis +
            '.',
        )
        break
      }
      case 'tutor':
        note('AI · ' + channel(s.desk, conditions(s)) + ' · “' + advice(s) + '”')
        break
      case 'audit':
        n.desk = record(s.desk, 'heat', site.rate)
        note(
          'The previous winter used ' +
            site.rate * 15 +
            ' units over 15 cold steps. That’s ' +
            site.rate +
            ' per step before insulation. I filed the arithmetic.',
        )
        break
      case 'count':
        n.desk = record(s.desk, 'stock', site.stock)
        note(
          'Empty space behind the stack. Allowing for purchases and use, the starting stock was ' +
            site.stock +
            ' units. I saved my count.',
        )
        break
      case 'battery':
        n.battery = true
        note(
          'I charged the spare power pack for the laptop. That gives me one evening without mains power.',
        )
        break
      case 'insulate':
        n.cash -= 250
        n.insulated = true
        note('The insulation work is done. I expect to use one unit less per cold step.')
        break
      case 'order':
        n.cash -= price(s)
        n.ordered += 20
        note('Another 20 units delivered for ' + price(s) + ' zł.')
        break
      case 'film':
        note(
          'Ania brought a film. Halfway through I realised I hadn’t thought about heating for an hour.',
        )
        break
      case 'read':
        note('A chapter by the window. I marked a paragraph to show Ania.')
        break
      case 'end': {
        const demand = (normal[s.month] + (s.month === 5 ? site.cold : 0)) * rate(s)
        const short = Math.max(0, demand - stock(s))
        n.used += demand
        n.emergency += short
        n.cash -= short * 22
        if (short) n.shortMonths++
        note(
          'The month used ' +
            demand +
            ' units.' +
            (short
              ? ' I had to buy ' +
                short +
                ' urgently at 22 zł each.' +
                (s.month < 7 ? ' The delivery will eat into next month’s spare time.' : '')
              : ''),
        )
        if (s.month === 7) {
          n.finished = true
          break
        }
        n.month++
        n.current = []
        n.worked = false
        n.free = short ? 120 : 180
        note(
          n.month === 5
            ? 'January came in colder than the old records.'
            : n.month === 3
              ? 'Winter delivery prices started today.'
              : 'I opened the notebook again. What’s worth my evening this month?',
        )
        if (n.month === 4 && n.desk.model === 'ready') {
          n.desk = { ...n.desk, model: 'maintenance' }
          note(
            'The laptop updated. My local assistant won’t start. The documents are still readable.',
          )
        }
        if (!conditions(n).network)
          note('No cellular signal this month. I can still use anything I saved locally.')
        if (!conditions(n).grid)
          note(
            n.battery
              ? 'Power cut this evening. The battery is keeping the laptop alive.'
              : 'Power cut this evening. The laptop is flat. I still have my paper diary.',
          )
        break
      }
    }
  return n
}
export function run(scenario: Scenario, path: Action[]) {
  return path.reduce(act, begin(scenario))
}

export function review(s: State) {
  if (!s.finished || !s.first) return
  const f = s.first,
    actual = s.used - f.used
  return {
    estimated: f.estimate,
    actual,
    difference: actual - f.estimate,
    sources: f.sources,
    month: f.month,
    changed: f.insulated !== s.insulated,
  }
}
