import type { State } from './state.ts'

export type CostKind = 'unavoidable' | 'optional' | 'capital'
export type CashMonth = {
  key: string
  name: string
  from: number
  to: number
  days: number
  openingCash: number
  closingCash: number
  openingArrears: number
  closingArrears: number
  earned: number
  spent: number
  billed: number
  paid: number
  costs: Record<CostKind, number>
  orders: number
  travel: number
  jobs: number
  project: number
  help: number
  exchange: number
  gifts: number
  received: number
}
export type CashBook = {
  key: string
  from: number
  openingCash: number
  openingArrears: number
  earned: number
  spent: number
  billed: number
  paid: number
  costs: Record<CostKind, number>
  orders: number
  travel: number
  jobs: number
  projectStart: number
  helpStart: number
  exchangeStart: number
  giftStart: number
  receivedStart: number
  months: CashMonth[]
}

const zeroCosts = (): Record<CostKind, number> => ({
  unavoidable: 0,
  optional: 0,
  capital: 0,
})
const NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
function at(start: number, day: number) {
  return new Date(start + day * 86400000)
}
export function monthKey(start: number, day: number) {
  const d = at(start, day)
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0')
}
export function monthName(key: string) {
  const [year, month] = key.split('-')
  return NAMES[Number(month) - 1] + ' ' + year
}
export function cashBook(cash: number, start: number, day = 0): CashBook {
  return {
    key: monthKey(start, day),
    from: day,
    openingCash: cash,
    openingArrears: 0,
    earned: 0,
    spent: 0,
    billed: 0,
    paid: 0,
    costs: zeroCosts(),
    orders: 0,
    travel: 0,
    jobs: 0,
    projectStart: 0,
    helpStart: 0,
    exchangeStart: 0,
    giftStart: 0,
    receivedStart: 0,
    months: [],
  }
}

// Durable property comes first; operating costs that keep the household
// running come second; jars and other extras stay visible as optional.
export function costKind(id: string): CostKind {
  if (
    /^(basket|shop:|seed:|plant:|water$|fuel$|well:|waste:(book|service)$|home:pests$|heat:repair$|part$|orderSpare$|service$|tech:(mend|replace)$)/.test(
      id,
    )
  )
    return 'unavoidable'
  if (/^(jars$|dry$|tech:(tray|tend)$)/.test(id)) return 'optional'
  if (
    /^(rows:bins$|solarKit$|install$|power:|waste:toilet$|home:(screen|fence)$|order$|cover:|frame:|fruit:plant:|tech:(lines|rows|rack)$|gravity:fit$)/.test(
      id,
    )
  )
    return 'capital'
  return 'optional'
}

export function spend(s: State, id: string, amount: number, travel = false) {
  if (!amount) return
  const kind = travel ? 'unavoidable' : costKind(id)
  s.money.spent += amount
  s.money.costs[kind] += amount
  if (travel) s.money.travel += amount
  if (id === 'order' || id === 'orderSpare') s.money.orders += amount
  if (id === 'work') s.money.jobs++
}
export function earn(s: State, amount: number, job = false) {
  if (!amount) return
  s.money.earned += amount
  if (job) s.money.jobs++
}
export function billCharge(s: State, amount: number) {
  s.money.billed += amount
}
export function billPay(s: State, amount: number) {
  if (!amount) return
  s.money.paid += amount
  s.money.costs.unavoidable += amount
}

function statement(s: State, key: string): CashMonth {
  const m = s.money
  return {
    key,
    name: monthName(key),
    from: m.from,
    to: s.day,
    days: Math.max(0, s.day - m.from),
    openingCash: m.openingCash,
    closingCash: s.cash,
    openingArrears: m.openingArrears,
    closingArrears: s.arrears,
    earned: m.earned,
    spent: m.spent,
    billed: m.billed,
    paid: m.paid,
    costs: { ...m.costs },
    orders: m.orders,
    travel: m.travel,
    jobs: m.jobs,
    project: s.project.spent - m.projectStart,
    help: s.totals.help - m.helpStart,
    exchange: s.totals.exchangeMeals - m.exchangeStart,
    gifts: s.totals.gifts - m.giftStart,
    received: s.totals.received - m.receivedStart,
  }
}

// Called after the last day of a month has closed. The closing cash and
// arrears become the opening balance of the next month.
export function rollMonth(s: State, month: number, year: number) {
  const key = year + '-' + String(month + 1).padStart(2, '0')
  s.money.months.push(statement(s, key))
  s.money = {
    key: monthKey(s.start, s.day),
    from: s.day,
    openingCash: s.cash,
    openingArrears: s.arrears,
    earned: 0,
    spent: 0,
    billed: 0,
    paid: 0,
    costs: zeroCosts(),
    orders: 0,
    travel: 0,
    jobs: 0,
    projectStart: s.project.spent,
    helpStart: s.totals.help,
    exchangeStart: s.totals.exchangeMeals,
    giftStart: s.totals.gifts,
    receivedStart: s.totals.received,
    months: s.money.months,
  }
}

export function currentMonth(s: State): CashMonth {
  return statement(s, s.money.key)
}
export function cashMonths(s: State) {
  return [...s.money.months, currentMonth(s)]
}

export function monthDetail(s: State, m: CashMonth) {
  return [
    'Cash · ' +
      m.openingCash +
      ' + ' +
      m.earned +
      ' earned − ' +
      m.spent +
      ' purchases − ' +
      m.paid +
      ' bills = ' +
      m.closingCash,
    'Arrears · ' +
      m.openingArrears +
      ' + ' +
      m.billed +
      ' billed − ' +
      m.paid +
      ' paid = ' +
      m.closingArrears,
    'Costs · ' +
      m.costs.unavoidable +
      ' unavoidable · ' +
      m.costs.optional +
      ' optional · ' +
      m.costs.capital +
      ' capital',
    'Included in costs · planned projects ' +
      m.project +
      ' zł · orders and postage ' +
      m.orders +
      ' zł · travel meals ' +
      m.travel +
      ' zł',
    'Help and exchange · ' +
      m.help +
      ' min helping · ' +
      m.exchange +
      ' kg exchanged · ' +
      m.gifts +
      ' kg given · ' +
      m.received +
      ' kg received (no cash value)',
    'Project savings · ' +
      s.project.fund +
      ' zł stay part of cash, not another expense. ' +
      m.jobs +
      ' paid job' +
      (m.jobs === 1 ? '' : 's') +
      '.',
  ]
}

function reason(m: CashMonth, key: 'earned' | 'spent' | 'paid') {
  if (key === 'earned')
    return m.jobs ? m.jobs + ' paid job' + (m.jobs === 1 ? '' : 's') : 'no paid work this month'
  if (key === 'paid')
    return m.billed ? 'the monthly bill and any arrears' : 'money set aside earlier'
  if (m.orders && m.orders >= m.travel && m.orders >= m.costs.capital) return 'orders and postage'
  if (m.travel && m.travel >= m.costs.capital) return 'travel meals'
  if (m.costs.capital && m.costs.capital >= m.costs.optional) return 'equipment and building'
  if (m.costs.optional > m.costs.unavoidable - m.paid) return 'optional extras'
  return 'food, water, fuel and repairs'
}

// Name the largest changed line against the previous month, or the largest
// line in the first month, and give one concrete reason.
export function monthHeadline(s: State, m: CashMonth) {
  const index = s.money.months.findIndex((x) => x.key === m.key && x.from === m.from)
  const previous = index > 0 ? s.money.months[index - 1] : undefined
  const change = m.closingCash - m.openingCash
  const lines = [
    { key: 'earned' as const, label: 'paid work', value: m.earned, prior: previous?.earned },
    { key: 'spent' as const, label: 'purchases', value: m.spent, prior: previous?.spent },
    { key: 'paid' as const, label: 'bill payments', value: m.paid, prior: previous?.paid },
  ]
  const top = previous
    ? [...lines].sort(
        (a, b) => Math.abs(b.value - (b.prior ?? 0)) - Math.abs(a.value - (a.prior ?? 0)),
      )[0]
    : [...lines].sort((a, b) => b.value - a.value)[0]
  const delta = previous ? top.value - (top.prior ?? 0) : top.value
  const what = previous
    ? top.label +
      (delta === 0
        ? ' stayed level'
        : delta > 0
          ? ' rose ' + delta + ' zł'
          : ' fell ' + -delta + ' zł') +
      ' on ' +
      monthName(previous.key)
    : top.label + ' came to ' + top.value + ' zł'
  return (
    'Month closed · ' +
    m.name +
    ' · cash ' +
    m.closingCash +
    ' zł (' +
    (change >= 0 ? '+' : '−') +
    Math.abs(change) +
    ') · biggest change: ' +
    what +
    ' · ' +
    reason(m, top.key) +
    '.'
  )
}

export function moneyLines(s: State) {
  const months = s.money.months.slice(-2)
  const current = currentMonth(s)
  const lines = [
    'This month · ' +
      current.name +
      ' · opening ' +
      current.openingCash +
      ' zł · earned ' +
      current.earned +
      ' zł · purchases ' +
      current.spent +
      ' zł · bills paid ' +
      current.paid +
      ' zł · cash ' +
      current.closingCash +
      ' zł',
    'Billed ' + current.billed + ' zł · still due ' + current.closingArrears + ' zł.',
    ...(months.length
      ? [
          'Last closed month · ' +
            monthHeadline(s, months.at(-1)!) +
            (months.length > 1 ? ' Before that · ' + monthHeadline(s, months[0]) : ''),
        ]
      : ['No month has closed yet.']),
    ...monthDetail(s, months.at(-1) ?? current).slice(0, 4),
    ...months.slice(-1).flatMap((m) => monthDetail(s, m).slice(4)),
    'Exchange and help · ' +
      current.help +
      ' min helping · ' +
      current.exchange +
      ' kg exchanged · ' +
      current.gifts +
      ' kg given · ' +
      current.received +
      ' kg received. No cash value is invented.',
    'Savings earmarked for projects · ' + s.project.fund + ' zł still count as cash.',
  ]
  return lines
}

// Only direct mains draw for backup heat is outside the fixed monthly bill.
// Cumulative rounding keeps fractions across month boundaries.
export function pendingHeat(s: State) {
  return Math.round((s.totals.backupGridWh * s.cfg.backupGrosz) / 100000) - s.totals.backupBilled
}
