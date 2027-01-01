import { readDay } from './book.ts'
import { ground } from './field.ts'
import { limitingFactor, yieldLines } from './growingPlan.ts'
import { land } from './ogorod.ts'
import { nutrition } from './nutrition.ts'
import { blank, date, note, type State } from './state.ts'

type Apply = (s: State, id: string) => void
type Variant = 'keep' | 'add' | 'rows' | 'simpler'
type Result = {
  feasible: boolean
  why: string
  food: number
  cash: number
  hours: number
  busiest: number
  quiet: number | null
  short: number
  bought: number
  spoiled: number
  eaten: number
  arrears: number
  mistakes: number
}
const round = (n: number) => Math.round(n * 10) / 10
const signed = (n: number) => (n > 0 ? '+' : '') + round(n)
const empty = (why = ''): Result => ({
  feasible: false,
  why,
  food: 0,
  cash: 0,
  hours: 0,
  busiest: 0,
  quiet: null,
  short: 0,
  bought: 0,
  spoiled: 0,
  eaten: 0,
  arrears: 0,
  mistakes: 0,
})
function canAdd(s: State) {
  if (!s.cfg.ogorod && land(s).remaining < s.cfg.bedM2)
    return 'No land left after the house, access, beds, orchard and greywater allocation'
  if (s.beds.length >= s.cfg.plotLimit)
    return 'Bed limit · ' + s.beds.length + ' of ' + s.cfg.plotLimit + ' allowed'
  return ''
}
function canShift(s: State) {
  if (s.cfg.ogorod) return 'Open rows are already part of the plan'
  if (land(s).remaining < s.cfg.bedM2)
    return 'No land left for a bed-sized row shift after the house, access, beds, orchard and greywater allocation'
  return ''
}
// Same seed, weather and start for every branch. Each branch uses the ordinary
// reader actions for one year; the diary itself is never advanced.
type Setup = (s: State) => void
function play(s: State, variant: Variant, apply: Apply, setup?: Setup): Result {
  const copy = structuredClone(s)
  copy.garden.plan = ''
  const c = copy.cfg
  setup?.(copy)
  const why = variant === 'add' ? canAdd(copy) : variant === 'rows' ? canShift(copy) : ''
  if (why) return empty(why)
  // Hold the current plot size unless this branch adds one bed, so the
  // comparison measures one change instead of the reader's usual expansion.
  if (variant === 'keep' || variant === 'simpler') c.plotLimit = Math.min(c.plotLimit, copy.beds.length)
  if (variant === 'add') {
    c.plotLimit = Math.min(c.plotLimit, copy.beds.length + 1)
    copy.beds.push({ ...blank(), ...ground(copy.world.seed, c, copy.beds.length) })
  }
  if (variant === 'rows') {
    c.ogorod = true
    c.annualGarden = true
    c.plotLimit = Math.min(c.plotLimit, copy.beds.length)
    c.rowsM2 = Math.max(1, Math.ceil(c.bedM2 / c.people))
  }
  if (variant === 'simpler') {
    copy.varied = true
    copy.useWeeklyBasket = true
  }
  const start = copy.day,
    quiet0 = copy.mind.quietDays,
    t0 = { ...copy.totals }
  while (copy.day - start < 365) readDay(copy, apply, true)
  const days = copy.day - start
  const minutes = copy.field.minutes.slice(-days)
  const peak = minutes.reduce(
    (high, _, i) => Math.max(high, minutes.slice(i, i + 7).reduce((n, m) => n + m, 0)),
    0,
  )
  const t = copy.totals
  return {
    feasible: true,
    why: '',
    food: nutrition(copy).home * 100,
    cash: t.spent + t.billed - (t0.spent + t0.billed),
    hours: minutes.reduce((n, m) => n + m, 0) / 60,
    busiest: peak / 60,
    quiet: c.mentalLoad ? copy.mind.quietDays - quiet0 : null,
    short: t.short - t0.short,
    bought: t.bought - t0.bought,
    spoiled: t.spoiled - t0.spoiled,
    eaten: t.home - t0.home,
    arrears: copy.arrears,
    mistakes: copy.mind.mistakes,
  }
}
function line(label: string, r: Result) {
  if (!r.feasible) return label + ' · not possible · ' + r.why
  return (
    label +
    ' · ' +
    round(r.food) +
    '% food · ' +
    round(r.cash) +
    ' zł spent · ' +
    round(r.hours) +
    ' garden h · busiest week ' +
    round(r.busiest) +
    ' h · ' +
    (r.quiet === null ? 'quiet evenings off' : r.quiet + ' quiet evenings') +
    ' · ' +
    round(r.short) +
    ' kg short · ' +
    round(r.bought) +
    ' kg bought'
  )
}
function quietChange(a: Result, b: Result) {
  if (!a.feasible || !b.feasible || a.quiet === null || b.quiet === null) return ''
  const n = a.quiet - b.quiet
  return n ? ' · ' + signed(n) + ' quiet evenings' : ' · same quiet evenings'
}
function lesson(s: State, keep: Result, add: Result, rows: Result, simpler: Result) {
  const c = s.cfg
  const notes: string[] = []
  if (!add.feasible && !rows.feasible)
    return 'No expansion fits · keep the plan and buy the shortfall' + (c.shop ? '.' : ' (no shop nearby).')
  if (add.feasible) {
    const gain = add.food - keep.food,
      extraHours = add.hours - keep.hours
    notes.push(
      'Another bed vs the plan · ' +
        signed(gain) +
        ' food points · ' +
        signed(add.cash - keep.cash) +
        ' zł · ' +
        signed(extraHours) +
        ' garden h · ' +
        signed(add.busiest - keep.busiest) +
        ' h busiest week' +
        quietChange(add, keep),
    )
    if (gain < 1) notes.push('The extra bed adds no useful food points; buying the shortfall or keeping the plan wins.')
    else if (c.shop) {
      const saved = keep.bought - add.bought
      const buy = saved * c.foodPrice
      const wage = c.pay > 0 && c.jobMin > 0 ? c.pay / (c.jobMin / 60) : 0
      const work = extraHours * wage + (add.cash - keep.cash)
      if (saved > 0 && buy > 0 && wage > 0 && buy < work)
        notes.push(
          'Purchase check · ' +
            round(saved) +
            ' kg less bought saves about ' +
            Math.round(buy) +
            ' zł; the extra work is about ' +
            Math.round(work) +
            ' zł at the configured wage. Buying wins.',
        )
      else if (saved > 0 && buy > 0)
        notes.push('Purchase check · the same ' + round(saved) + ' kg costs about ' + Math.round(buy) + ' zł in the shop.')
    }
  } else notes.push('Another bed · not possible · ' + add.why)
  if (rows.feasible) {
    notes.push(
      'One bed’s area in rows vs the plan · ' +
        signed(rows.food - keep.food) +
        ' food points · ' +
        signed(rows.cash - keep.cash) +
        ' zł · ' +
        signed(rows.hours - keep.hours) +
        ' garden h · ' +
        signed(rows.busiest - keep.busiest) +
        ' h busiest week' +
        quietChange(rows, keep),
    )
    if (add.feasible && rows.food >= add.food - 0.5 && rows.hours < add.hours)
      notes.push('The small row shift matches the new bed with ' + round(add.hours - rows.hours) + ' fewer garden hours.')
  } else notes.push('Row shift · not possible · ' + rows.why)
  if (simpler.feasible && add.feasible && simpler.food >= add.food - 0.5 && simpler.hours < add.hours)
    notes.push(
      'Simpler mixed basket · ' +
        round(add.hours - simpler.hours) +
        ' fewer garden hours for the same food coverage. The shop fills the rest.',
    )
  return notes.join('\n')
}

function timeLine(label: string, keep: Result, add: Result) {
  return (
    label +
    ' · another bed vs the plan · ' +
    signed(add.food - keep.food) +
    ' food points · ' +
    signed(add.hours - keep.hours) +
    ' garden h · ' +
    (add.quiet === null || keep.quiet === null ? 'quiet off' : signed(add.quiet - keep.quiet) + ' quiet evenings') +
    ' · ' +
    round(keep.short) +
    ' kg short · ' +
    keep.mistakes +
    ' mistakes · ' +
    keep.arrears +
    ' zł overdue'
  )
}
function timeTrial(s: State, apply: Apply) {
  const scenarios: [string, Setup][] = [
    ['Abundant time', (x) => { x.cfg.minutes = Math.max(x.cfg.minutes, 600); x.cfg.restFirst = false }],
    ['Short days', (x) => { x.cfg.minutes = Math.max(120, Math.round(x.cfg.minutes * 0.35)) }],
    ['High stress', (x) => { x.mind.stress = 3; x.cfg.mentalLoad = true; x.cfg.restFirst = true }],
    ['After a long break', (x) => { x.mind.tolerance = 0; x.mind.fitness = 0 }],
  ]
  const lines = scenarios.map(([label, setup]) => {
    const keep = play(s, 'keep', apply, setup)
    const add = play(s, 'add', apply, setup)
    return timeLine(label, keep, add)
  })
  return [
    'Time and wellbeing · the same one-bed comparison',
    ...lines,
    'Tolerance and conditioning change how heavy the work feels; they never erase hunger, mistakes or overdue bills.',
  ].join('\n')
}
export function gardenTrial(s: State, id: string, apply: Apply) {
  if (s.mode !== 'home') throw Error('Household only')
  if (id === 'garden:time') return note(s, timeTrial(s, apply), { kind: 'status' })
  if (id !== 'garden:compare') throw Error('Unknown garden plan')
  const keep = play(s, 'keep', apply)
  const add = play(s, 'add', apply)
  const rows = play(s, 'rows', apply)
  const simpler = play(s, 'simpler', apply)
  const limit = limitingFactor(s)
  const text = [
    'Garden expansion · ' + date(s) + ' – ' + date(s, s.day + 365),
    'Limiting factor first · ' + limit.line,
    ...yieldLines(s),
    line('Keep the plan', keep),
    line('Add one bed', add),
    line('Shift one bed’s area to open rows', rows),
    line('Simpler mixed basket', simpler),
    'Marginal reading · ' + lesson(s, keep, add, rows, simpler),
    'Read-only · same seed, weather and starting pantry. Accept a bed with “Mark out bed ' +
      (s.beds.length + 1) +
      '” or the row shift with “Shift one bed’s area into rain-fed rows”.',
  ].join('\n')
  note(s, text, { kind: 'status' })
}
