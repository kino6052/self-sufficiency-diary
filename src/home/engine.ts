import { schedule, sameTask, reminder } from './plans.ts'
import { learn } from './school.ts'
import { choices, type Action } from './actions.ts'
import { close } from './day.ts'
import { note, scenarios, stock, weather, type State } from './state.ts'

export const actions = (s: State) => choices(s).map(({ work, ...view }) => view)
function perform(s: State, a: Action) {
  if (a.block) throw Error(a.block)
  const t = s.totals
  s.left -= a.min
  s.cash -= a.cost
  t.spent += a.cost
  if (weather(s).grid) t.grid += a.wh
  else {
    s.charge -= a.wh
    t.battery += a.wh
  }
  if (a.group === 'Study & AI') t.study += a.min
  else if (!['film', 'read', 'visit'].includes(a.id)) t.work += a.min
  s.today.push(a.id)
  const prior = s.cash + a.cost
  if (sameTask(s, a)) s.intent = null
  const result = a.work()
  note(s, result, {
    kind: ['ask', 'advice'].includes(a.id) ? 'ai' : 'action',
    minutes: a.min,
    cash: s.cash - prior,
    wh: a.wh,
  })
}
function apply(s: State, id: string) {
  if (id.startsWith('tomorrow:') || id === 'later' || id === 'drop') {
    schedule(s, id)
    return
  }
  if (id.startsWith('note:')) {
    const text = id.slice(5).trim()
    if (!text || text.length > 4000) throw Error('Empty or oversized note')
    note(s, text, { kind: 'private' })
    return
  }
  if (id.startsWith('learn:')) {
    learn(s, id)
    return
  }
  if (id === 'end') {
    close(s)
    reminder(s)
    return
  }
  if (id === 'week') {
    for (let i = 0; i < 7; i++) apply(s, 'end')
    return
  }
  if (id === 'routine') {
    for (const key of [
      'help',
      'return',
      'inspect',
      'fix',
      'pump',
      'wash',
      'irrigate',
      'shop:potato',
      'wood',
    ]) {
      if (s.intent?.id === key) continue
      if (key === 'pump' && s.water >= s.cfg.use * s.cfg.people + s.cfg.wash + s.cfg.bedWater)
        continue
      if (key === 'fix' && !s.diagnosed) continue
      if (key === 'wash' && s.dirt < 3) continue
      if (key === 'irrigate' && s.valve > 0) continue
      if (key === 'irrigate' && !s.beds.some((b) => b.crop && !b.ready && b.wet < 1)) continue
      if (key === 'shop:potato' && stock(s) >= s.cfg.people) continue
      if (key === 'wood' && s.fuel >= weather(s).heat) continue
      const a = choices(s).find((a) => a.id === key && !a.block)
      if (a) perform(s, a)
    }
    close(s)
    reminder(s)
    return
  }
  if (id === 'until') {
    for (let days = 0; days < 30; days++) {
      if (s.beds.some((b) => b.ready) || (s.intent && s.intent.due <= s.day)) break
      apply(s, 'routine')
      if (
        (s.intent && s.intent.due <= s.day) ||
        s.promise === s.day ||
        s.due === s.day ||
        s.arrears ||
        s.water < s.cfg.use * s.cfg.people ||
        stock(s) < s.cfg.people ||
        weather(s).day === 1 ||
        s.diagnosed
      )
        break
    }
    return
  }
  if (id === 'routine7') {
    for (let i = 0; i < 7; i++) apply(s, 'routine')
    return
  }
  if (id.startsWith('focus:')) {
    const action = choices(s).find((a) => a.id === id.slice(6))
    if (!action) throw Error('Unknown plan')
    s.priority = action.id
    note(s, 'One thing first. ' + action.label + '.')
    return
  }
  const a = choices(s).find((a) => a.id === id)
  if (!a) throw Error('Unavailable action ' + id)
  perform(s, a)
  if (s.priority === id) s.priority = ''
}
export function run(initial: State, path: string[]) {
  const state = structuredClone(initial)
  for (const id of path) apply(state, id)
  return state
}
export const step = (s: State, id: string) => run(s, [id])
export function review(s: State) {
  const t = s.totals
  return [
    'Food · ' + t.home + ' of ' + t.meals + ' kg eaten came from home. ' + t.short + ' kg unmet.',
    'Pantry · ' +
      stock(s) +
      ' kg left. ' +
      t.harvest +
      ' harvested, ' +
      t.seed +
      ' reserved, ' +
      t.spoiled +
      ' lost.',
    'Outside food · ' +
      t.bought +
      ' kg bought, ' +
      t.received +
      ' exchanged, ' +
      t.gifts +
      ' given away.',
    'Water · ' +
      t.drawn +
      ' L pumped, ' +
      t.rain +
      ' caught, ' +
      t.delivered +
      ' brought in, ' +
      t.overflow +
      ' overflowed, ' +
      t.thirst +
      ' short.',
    'Power · ' + t.grid + ' Wh from the grid. ' + t.battery + ' Wh drawn from storage.',
    'House · ' +
      t.heat +
      ' bundles burned. ' +
      t.cold +
      ' cold nights, ' +
      t.dirty +
      ' days behind on washing.',
    'Money · ' +
      t.billed +
      ' zł billed, ' +
      t.spent +
      ' spent on purchases, ' +
      t.earned +
      ' earned. ' +
      s.arrears +
      ' still due.',
    'Neighbours · ' +
      t.help +
      ' min helping, ' +
      t.missed +
      ' missed commitments, ' +
      t.company +
      ' min visiting.',
    'Time · ' +
      t.work +
      ' min working, ' +
      t.study +
      ' studying, ' +
      t.leisure +
      ' for fun, ' +
      t.unplanned +
      ' left open.',
    'Tools · ' +
      t.repairs +
      ' pump services. ' +
      s.parts +
      ' spares left. ' +
      (s.drill ? 'Drill still borrowed.' : 'No tool on loan.'),
  ]
}
export function priority(s: State) {
  const w = weather(s),
    c = s.cfg
  const keys = [
    s.priority,
    s.day === 0 && s.mode !== 'home' && !s.today.length ? scenarios[s.mode].first : '',
    s.promise === s.day ? 'help' : '',
    s.due >= 0 && s.due <= s.day ? 'return' : '',
    s.mode === 'home' && s.day === 0 && !s.today.length ? 'think' : '',
    s.diagnosed ? 'fix' : '',
    s.diagnosed && !s.parts ? 'part' : '',
    s.today.some((id) => id.startsWith('frame:')) ? 'cover:' : '',
    s.drill && !s.shed ? 'build' : '',
    s.drill && s.shed ? 'return' : '',
    s.order >= 0 ? 'door' : '',
    s.order >= 0 ? 'collect' : '',
    s.desk.model === 'downloaded' ? 'study:test' : '',
    s.desk.model === 'maintenance' ? 'study:restore' : '',
    s.desk.notes.some((x) => !x.verified) ? 'study:verify' : '',
    s.desk.notes.some((x) => !s.desk.index.includes(x.topic)) ? 'study:index' : '',
    !s.pump && c.well ? 'inspect' : '',
    s.water < c.people * c.use ? 'pump' : '',
    s.water < c.people * c.use ? 'carry' : '',
    stock(s) < c.people ? 'trade' : '',
    stock(s) < c.people ? 'shop:potato' : '',
    s.fuel < w.heat ? 'wood' : '',
    s.dirt >= 4 ? 'wash' : '',
    s.beds.some((b) => b.ready) ? 'lift:' : '',
    s.beds.some((b) => b.crop && !b.wet) ? 'irrigate' : '',
    s.fatigue > 1 ? 'film' : '',
    w.window ? 'plant:' : '',
    w.window ? 'clear' : '',
    s.lonely > 4 ? 'visit' : '',
    s.cash < c.bill ? 'work' : '',
    'count',
    'study:syllabus',
    'read',
  ]
  const options = actions(s)
  const pending = s.intent && s.intent.due <= s.day
  if (pending && !s.priority) {
    const planned = options.find((a) => sameTask(s, a))
    if (planned) return planned
  }
  for (const key of keys) {
    const a =
      key &&
      options.find(
        (x) =>
          (x.id === key || (key.endsWith(':') && x.id.startsWith(key))) &&
          (!x.block || key === s.priority) &&
          (!s.intent || x.id !== s.intent.id || key === s.priority),
      )
    if (a) return a
  }
}

export function outcome(s: State) {
  const t = s.totals
  switch (s.mode) {
    case 'home':
      return 'My first year'
    case 'barrel':
      return (
        t.irrigated +
        ' L to beds. ' +
        t.thirst +
        ' L short at home. ' +
        t.overflow +
        ' L spilled over the rim.'
      )
    case 'battery':
      return (
        t.battery +
        ' Wh from the battery. ' +
        t.drawn +
        ' L pumped. ' +
        t.study +
        ' minutes of study.'
      )
    case 'road':
      return (
        (s.order < 0 ? 'Boards delivered.' : 'Delivery still pending.') +
        ' ' +
        s.boards +
        ' boards left. ' +
        t.work +
        ' minutes of work.'
      )
    case 'drill':
      return (
        (s.shed ? 'Store built.' : 'Store unfinished.') +
        ' ' +
        (s.drill ? 'The drill is still here.' : 'No tool outstanding.') +
        ' ' +
        t.missed +
        ' missed commitments.'
      )
    case 'heat':
      return (
        t.heat + ' bundles burned. ' + s.fuel + ' left. ' + t.cold + ' nights without enough heat.'
      )
    case 'bed':
      return (
        t.planted +
        ' beds planted. ' +
        s.beds.filter((b) => b.cleared).length +
        ' cleared but empty. Clearing alone didn’t secure a crop.'
      )
    case 'meals':
      return (
        t.meals +
        ' kg eaten. ' +
        t.gifts +
        ' kg given away. ' +
        t.spoiled +
        ' kg lost. All three reduced the stock.'
      )
    case 'cash':
      return t.earned + ' zł earned. ' + t.billed + ' zł billed. ' + s.arrears + ' zł still owed.'
    case 'wash':
      return (
        t.cleaned * s.cfg.wash +
        ' L used for washing. ' +
        t.dirty +
        ' days behind. ' +
        t.thirst +
        ' L short for ordinary use.'
      )
    case 'care':
      return (
        t.help + ' minutes given. ' + t.missed + ' promises missed. ' + t.planted + ' beds planted.'
      )
    case 'library':
      return (
        s.desk.watched.length +
        ' videos watched. ' +
        s.desk.index.length +
        ' notes searchable. Local model · ' +
        s.desk.model +
        '.'
      )
    case 'repair':
      return (
        t.repairs +
        ' services completed. ' +
        s.parts +
        ' spares left. ' +
        t.thirst +
        ' L missing from daily use.'
      )
  }
}
