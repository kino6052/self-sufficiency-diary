import { drinkNeed, potable } from './reserves.ts'
import { householdReserve } from './variety.ts'
import { date, note, stock, weather, type State } from './state.ts'

type Apply = (s: State, id: string) => void
type Deficit = { food: number; water: number; heat: number; bill: number }
type Day = {
  day: number
  deficit: Deficit
  cash: number
  reserve: number
  earned: number
}
type Run = { days: Day[]; final: State; startShort: boolean; startDay: number }

const HORIZON = 365
const round = (n: number) => Math.round(n * 10) / 10
const span = (n: number) => (n === 1 ? '1 day' : n + ' days')

export const missingCostsLine =
  'Not priced this year · dental care, seasonal illness, mental health, coping, accidents and fires are still planning scope.'

function deficit(s: State): Deficit {
  const c = s.cfg,
    w = weather(s)
  return {
    food: Math.max(0, c.people - stock(s)),
    water: Math.max(0, drinkNeed(s) - potable(s)),
    heat: w.heat > 0 && !s.home.heatLeft ? 1 : 0,
    bill: s.arrears,
  }
}

function run(s: State, apply: Apply, setup: (s: State) => void): Run {
  const copy = structuredClone(s)
  const startDay = copy.day
  const startShort = copy.cash < householdReserve(copy)
  setup(copy)
  const days: Day[] = []
  for (let i = 0; i < HORIZON; i++) {
    apply(copy, 'book:goalDay')
    days.push({
      day: copy.day,
      deficit: deficit(copy),
      cash: copy.cash,
      reserve: householdReserve(copy),
      earned: copy.totals.earned,
    })
  }
  return { days, final: copy, startShort, startDay }
}

function labels(d: Deficit): string[] {
  const out: string[] = []
  if (d.food) out.push('food shortfall ' + round(d.food) + ' kg')
  if (d.water) out.push('thirst ' + round(d.water) + ' L')
  if (d.heat) out.push('cold night')
  if (d.bill) out.push('unpaid bill ' + round(d.bill) + ' zł')
  return out
}

function firstNeed(days: Day[], extra: Day[]): { at: Day; text: string } | null {
  for (let i = 0; i < days.length; i++) {
    const now = days[i].deficit,
      base = extra[i].deficit
    const labelsAndAmounts: string[] = []
    if (now.food > base.food) labelsAndAmounts.push('food shortfall +' + round(now.food - base.food) + ' kg')
    if (now.water > base.water) labelsAndAmounts.push('thirst +' + round(now.water - base.water) + ' L')
    if (now.heat > base.heat) labelsAndAmounts.push('cold night')
    if (now.bill > base.bill) labelsAndAmounts.push('unpaid bill +' + round(now.bill - base.bill) + ' zł')
    if (labelsAndAmounts.length) return { at: days[i], text: labelsAndAmounts.join(' + ') }
  }
  return null
}

function firstAbsolute(days: Day[]): { at: Day; text: string } | null {
  for (const day of days) {
    const text = labels(day.deficit)
    if (text.length) return { at: day, text: text.join(' + ') }
  }
  return null
}

function recovery(days: Day[], extra: Day[], fromDay: number): { at: Day; days: number } | 'unfinished' | null {
  const start = extra.findIndex((d) => d.day === fromDay)
  if (start < 0) return null
  for (let i = start; i < days.length; i++) {
    const now = days[i].deficit,
      base = extra[i].deficit
    if (
      now.food <= base.food &&
      now.water <= base.water &&
      now.heat <= base.heat &&
      now.bill <= base.bill
    )
      return { at: days[i], days: days[i].day - fromDay }
  }
  return 'unfinished'
}

function reserveShort(days: Day[]): Day | null {
  return days.find((d) => d.cash < d.reserve) || null
}

function reserveRecovery(days: Day[], fromDay: number): { at: Day; days: number } | 'unfinished' | null {
  const start = days.findIndex((d) => d.day === fromDay)
  if (start < 0) return null
  for (let i = start; i < days.length; i++) {
    if (days[i].cash >= days[i].reserve)
      return { at: days[i], days: days[i].day - fromDay }
  }
  return 'unfinished'
}

function paidWorkChange(s: State, extra: number) {
  const c = s.cfg
  if (c.pay <= 0) return 'paid work cannot be measured at 0 zł'
  const jobs = Math.round(extra / c.pay)
  if (!jobs) return 'no extra paid hours'
  const hours = round((Math.abs(jobs) * c.jobMin) / 60)
  return jobs > 0
    ? '+' + jobs + ' paid job' + (jobs === 1 ? '' : 's') + ' (' + hours + ' h)'
    : Math.abs(jobs) + ' paid job' + (jobs === 1 ? '' : 's') + ' less (' + hours + ' h lost)'
}

function when(s: State, day: Day) {
  return 'day ' + day.day + ' (' + date(s, day.day) + ')'
}

function preventive(s: State) {
  const c = s.cfg
  if (c.well && s.parts < 1) {
    const cost = c.shop ? c.partPrice : c.cell ? c.partPrice + c.shipping : null
    if (cost === null)
      return 'Preventive decision · no shop or cell: ask for a spare before a breakdown rather than buying one.'
    const affordable = s.cash >= householdReserve(s) + cost
    return (
      'Preventive decision · keep one spare for the pump or valve' +
      (affordable
        ? ': ' + cost + ' zł fits the cash above the household reserve.'
        : ': ' + cost + ' zł is not funded above the reserve; save ' + paidWorkChange(s, cost) + '.')
    )
  }
  if (s.parts > 0)
    return 'Preventive decision · the spare already on the shelf covers the first pump or valve failure; no new purchase is needed.'
  return 'Preventive decision · keep the known household reserve; no pump or service spare is modelled for this household.'
}

export function badYearReport(s: State, apply: Apply) {
  const baseline = run(s, apply, () => {})
  const scenarios: { label: string; run: Run }[] = [
    { label: 'Delayed deliveries', run: run(s, apply, (x) => x.interruptions.push({ system: 'road', from: x.day, until: x.day + HORIZON })) },
    { label: 'Unavailable paid work', run: run(s, apply, (x) => x.interruptions.push({ system: 'cell', from: x.day, until: x.day + HORIZON })) },
    { label: 'Broken pump', run: run(s, apply, (x) => { x.pump = 0 }) },
  ]
  const lines = [
    'Bad year · next ' +
      HORIZON +
      ' days from day ' +
      s.day +
      '; one interruption at a time, same household, seed and weather.',
    'Baseline · first need ' +
      (() => {
        const first = firstAbsolute(baseline.days)
        return first ? when(s, first.at) + ': ' + first.text : 'none'
      })() +
      ' · reserve ' +
      (reserveShort(baseline.days)
        ? 'short from ' + when(s, reserveShort(baseline.days)!)
        : baseline.startShort
          ? 'already short at the start'
          : 'held') +
      ' · paid work is the reference.',
  ]
  for (const scenario of scenarios) {
    const r = scenario.run
    const first = firstAbsolute(r.days)
    const extra = firstNeed(r.days, baseline.days)
    const recovered = extra
      ? recovery(r.days, baseline.days, extra.at.day)
      : null
    const short = reserveShort(r.days)
    const reserveBack = short ? reserveRecovery(r.days, short.day) : null
    lines.push(
      scenario.label +
        ' · first need ' +
        (first ? when(s, first.at) + ': ' + first.text : 'none') +
        ' · beyond baseline ' +
        (extra ? when(s, extra.at) + ': ' + extra.text : 'none') +
        ' · recovery ' +
        (extra
          ? recovered === 'unfinished'
            ? 'still short at ' + when(s, r.days.at(-1)! ) + '; no recovery date is invented'
            : recovered
              ? when(s, recovered.at) + ' (' + span(recovered.days) + ')'
              : 'not measured'
          : 'no extra need to recover from') +
        ' · reserve ' +
        (short
          ? 'short from ' + when(s, short) + '; ' +
            (reserveBack === 'unfinished'
              ? 'still short at ' + when(s, r.days.at(-1)!) + '; no recovery date is invented'
              : reserveBack
                ? 'recovered ' + when(s, reserveBack.at) + ' (' + span(reserveBack.days) + ')'
                : 'not recovered')
          : r.startShort
            ? 'already short at the start'
            : 'held') +
        ' · paid work ' +
        paidWorkChange(s, r.final.totals.earned - baseline.final.totals.earned) +
        '.',
    )
  }
  lines.push(preventive(s))
  lines.push(missingCostsLine)
  lines.push('Reviewing this costs no time; only this status entry is added to the diary.')
  return lines.join('\n')
}

export function resilienceTrial(s: State, id: string, apply: Apply) {
  if (id !== 'resilience:compare') throw Error('Unknown bad-year rehearsal')
  note(s, badYearReport(s, apply), { kind: 'status' })
}
