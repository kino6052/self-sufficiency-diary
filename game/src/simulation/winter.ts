import { choices } from './actions.ts'
import { date, note, stock, weather, type State } from './state.ts'

type Apply = (s: State, id: string) => void
type Result = ReturnType<typeof rehearse>

// Use ordinary actions for every purchase, deadline and night. Record the
// baseline on December 1, or today if part of winter has already passed.
function rehearse(s: State, prepare: boolean, apply: Apply) {
  const start = weather(s)
  const year = start.year + Number(start.month >= 2)
  const day = (month: number) => (Date.UTC(year, month, 1) - s.start) / 86400000
  const from = Math.max(s.day, day(-1))
  const end = day(2)
  const initial = { ...s.totals }
  let before = initial
  let opening = stock(s)
  const tryTask = (id: string) => {
    const action = choices(s).find((a) => a.id === id)
    if (!action || action.block) return false
    apply(s, id)
    return true
  }
  while (s.day < end) {
    if (s.day === from) {
      before = { ...s.totals }
      opening = stock(s)
    }
    if (s.promise === s.day) tryTask('help')
    if (s.drill && s.due <= s.day) tryTask('return')
    if (s.cash < s.arrears + s.cfg.bill + 7 * s.cfg.foodPrice * s.cfg.people) tryTask('work')
    const ready = s.beds.findIndex((b) => b.ready)
    if (ready >= 0) tryTask('lift:' + ready)
    if (prepare) {
      if (s.cfg.house && !s.insulated && s.boards) tryTask('seal')
      if (s.storeLeft) tryTask('store:work')
      else if (!s.shed && s.boards >= s.cfg.storeBoards) {
        if (!s.drill) {
          const borrow = choices(s).find((a) => a.id === 'borrow')
          if (
            borrow &&
            !borrow.block &&
            s.left >= borrow.min + s.cfg.storeFrameMin &&
            (weather(s).grid || s.charge >= s.cfg.storeWh)
          )
            apply(s, 'borrow')
        }
        if (s.drill) tryTask('store:frame')
      } else if ((!s.shed || (s.cfg.house && !s.insulated)) && s.cfg.load) {
        if (s.order < 0) tryTask('order')
        else if (!tryTask('door')) tryTask('collect')
      }
    }
    apply(s, 'routine')
  }
  const t = s.totals
  return {
    year,
    from,
    end,
    opening,
    remaining: stock(s),
    bought: t.bought - before.bought,
    spoiled: t.spoiled - before.spoiled,
    short: t.short - before.short,
    cold: t.cold - before.cold,
    heat: t.heat - before.heat,
    work: t.work - initial.work,
    spent: t.spent - initial.spent,
    store: s.shed,
    sealed: s.insulated,
  }
}
function summary(label: string, r: Result) {
  return (
    label +
    ' · ' +
    r.opening +
    ' → ' +
    r.remaining +
    ' kg stored\n' +
    r.bought +
    ' kg bought · ' +
    r.spoiled +
    ' kg lost · ' +
    r.short +
    ' kg short\n' +
    r.heat +
    ' bundles burned · ' +
    r.cold +
    ' cold nights'
  )
}
export function winter(s: State, id: string, apply: Apply) {
  if (s.mode !== 'home') throw Error('Household only')
  if (id === 'winter:basic' || id === 'winter:prepare') {
    const prepare = id === 'winter:prepare'
    const result = rehearse(s, prepare, apply)
    note(s, summary(prepare ? 'With preparation' : 'Routine only', result), { kind: 'season' })
    return
  }
  if (id !== 'winter:compare') throw Error('Unknown winter strategy')
  const a = rehearse(structuredClone(s), false, apply)
  const b = rehearse(structuredClone(s), true, apply)
  const minutes = b.work - a.work
  const cost = b.spent - a.spent
  const time = Math.abs(minutes)
  const duration =
    (time >= 60 ? Math.floor(time / 60) + ' h ' : '') + (time % 60 ? (time % 60) + ' min' : '')
  const work = minutes
    ? duration.trim() + (minutes < 0 ? ' less work' : ' more work')
    : 'same work time'
  const spending = cost ? Math.abs(cost) + (cost < 0 ? ' zł less' : ' zł more') : 'same spending'
  const lesson = [
    b.sealed && !a.sealed ? 'Sealing cut my heating needs.' : '',
    b.store && !a.store
      ? b.spoiled < a.spoiled
        ? 'Less food was lost with the new store.'
        : b.spoiled === a.spoiled
          ? 'Food losses were the same.'
          : 'More food was lost despite the new store.'
      : '',
    !b.store ? 'I couldn’t finish the store.' : '',
  ]
    .filter(Boolean)
    .join(' ')
  note(
    s,
    [
      'Winter ' + a.year + ' rehearsal · ' + date(s, a.from) + ' – ' + date(s, a.end - 1),
      summary('Routine only', a),
      summary('With preparation', b),
      (b.sealed ? 'House sealed' : 'House unsealed') +
        ' · ' +
        (b.store ? 'store built' : 'no store'),
      'From today · ' + work + ' · ' + spending,
      lesson,
    ]
      .filter(Boolean)
      .join('\n'),
    { kind: 'season' },
  )
}
