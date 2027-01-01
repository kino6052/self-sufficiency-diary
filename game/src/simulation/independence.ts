import { capacity, wellOpen, waterDays } from './reserves.ts'
import { nutrition, nutrients, percent, nutritionSummary } from './nutrition.ts'
import { variety, cashReserve } from './variety.ts'
import type { Crop } from './crops.ts'
import type { State } from './state.ts'
import { gardenAim, gardenLock } from './returns.ts'

type Day = {
  stress: number
  eaten: Record<Crop, number>
  localNutrition: ReturnType<typeof nutrients>
  totalNutrition: ReturnType<typeof nutrients>
  food: number
  water: number
  heat: number
  neededHeat: number
  power: number
  usedPower: number
  cash: number
}

export function ledger() {
  return {
    local: { water: 0, fuel: 0, charge: 0 },
    used: 0,
    solarUsed: 0,
    cashToDate: 0,
    days: [] as Day[],
  }
}

// Mixed stores are drawn proportionally. Opening supplies and purchases
// increase inventory without creating any locally sourced credit.
export function withdraw(s: State, key: 'water' | 'fuel' | 'charge', amount: number) {
  const pool = s.coverage.local
  const available = Math.min(pool[key], s[key])
  const local = s[key] ? (amount * available) / s[key] : 0
  pool[key] = Math.max(0, available - local)
  s[key] -= amount
  return local
}
function sunlight(s: State, rain: number) {
  return rain ? 0 : s.cfg.solar + (s.panel ? s.cfg.panelWh : 0)
}
export function power(s: State, amount: number, w: { grid: boolean; rain: number }) {
  if (!amount) return
  const m = s.coverage
  if (w.grid) {
    const direct = Math.min(amount, Math.max(0, sunlight(s, w.rain) - m.solarUsed))
    m.solarUsed += direct
    s.totals.grid += amount - direct
  } else {
    m.solarUsed += withdraw(s, 'charge', amount)
    s.totals.battery += amount
  }
  m.used += amount
}
export function recharge(s: State, w: { grid: boolean; rain: number }) {
  const room = capacity(s) - s.charge
  const solar = Math.min(
    room,
    Math.max(0, sunlight(s, w.rain) - (w.grid ? s.coverage.solarUsed : 0)),
  )
  s.coverage.local.charge += solar
  if (w.grid) s.totals.grid += room - solar
  s.charge += w.grid ? room : solar
}
export function finishCoverage(
  s: State,
  food: number,
  water: number,
  heat: number,
  neededHeat: number,
  eaten: Day['eaten'],
  grown: Day['eaten'],
  fruit = 0,
) {
  const m = s.coverage
  const cash = s.totals.spent + s.totals.billed
  m.days.push({
    stress: s.mind.stress,
    eaten,
    localNutrition: nutrients(grown, fruit),
    totalNutrition: nutrients(eaten, fruit),
    food,
    water,
    heat,
    neededHeat,
    power: m.solarUsed,
    usedPower: m.used,
    cash: cash - m.cashToDate,
  })
  if (m.days.length > 365) m.days.shift()
  m.cashToDate = cash
  m.used = 0
  m.solarUsed = 0
}
export const categories = ['food', 'water', 'heat', 'power'] as const
export type Category = (typeof categories)[number]
export function independence(s: State) {
  const history = s.coverage.days
  const days = history.length
  const total = (field: Exclude<keyof Day, 'eaten' | 'localNutrition' | 'totalNutrition'>) =>
    history.reduce((sum, d) => sum + d[field], 0)
  const peopleDays = days * s.cfg.people
  const needs = {
    food: peopleDays,
    water: peopleDays * s.cfg.use,
    heat: total('neededHeat'),
    power: total('usedPower'),
  }
  const shares = { food: null, water: null, heat: null, power: null } as Record<
    Category,
    number | null
  >
  let sum = 0,
    count = 0
  for (const key of categories) {
    if (!needs[key]) continue
    const share = key === 'food' ? nutrition(s).home : Math.min(1, total(key) / needs[key])
    shares[key] = share
    sum += share
    count++
  }
  // Do not round partial coverage up to a perfect index.
  const score = count
    ? Math.min(sum < count - 1e-9 ? 99 : 100, Math.round((100 * sum) / count))
    : null
  return { score, days, shares, cash: total('cash') }
}
export function indexLines(s: State) {
  const { days, score, shares, cash } = independence(s)
  if (score === null) return ['Self-sufficiency · first score tomorrow']
  const percentage = (k: Category) => (shares[k] === null ? '—' : percent(shares[k]))
  return [
    'Self-sufficiency · ' + score + '/100 · ' + days + (days === 1 ? ' day' : ' days'),
    'Food ' + percentage('food') + ' · Water ' + percentage('water'),
    'Heat ' + percentage('heat') + ' · Power ' + percentage('power'),
    'Homegrown · ' + nutritionSummary(s),
    variety(s).line,
    'Purchases and bills · ' + cash + ' zł',
  ]
}

export function pauseProjects(s: State) {
  if (!s.cfg.restFirst) return ''
  if (s.left < s.cfg.quietMin || s.fatigue >= 2) return 'I’ll leave the rest of today free.'
  const week = s.mind.evenings.slice(-7)
  if (
    s.cfg.mentalLoad &&
    (s.mind.stress >= 2 || (week.length === 7 && week.filter(Boolean).length < 5))
  )
    return 'I need a few quiet evenings before adding another job.'
  return ''
}
// Rank feasible improvements by the uncovered share of each need. The
// caller applies the ordinary action checks again before spending anything.
export function improvements(s: State, windowOpen: boolean) {
  if (pauseProjects(s)) return []
  const { shares } = independence(s)
  // Keep the old priority order while replaying older diaries.
  if (!s.useWeeklyBasket && s.coverage.days.length)
    shares.food =
      s.coverage.days.reduce((n, d) => n + d.food, 0) / (s.coverage.days.length * s.cfg.people)
  const c = s.cfg
  const candidates: { id: string; why: string; gap: number }[] = []
  function offer(key: Category, id: string, why: string) {
    const share = shares[key]
    if (share === null || share >= 1 - 1e-9) return
    if (c.restFirst && share * 100 >= c.enoughPercent) return
    candidates.push({ id, why, gap: 1 - share })
  }
  const reserve = cashReserve(s)
  if (c.shop && !s.panel && c.panelWh > 0 && s.cash >= reserve + c.panelPrice && c.rainChance < 100)
    offer(
      'power',
      'solarKit',
      'I checked the electricity column. I can afford a solar kit and still cover the next bill and groceries.',
    )
  if (
    windowOpen &&
    !gardenLock(s) &&
    s.beds.every((b) => b.crop) &&
    s.beds.length <
      Math.min(
        c.plotLimit,
        c.bedCount + 2 * (s.years.length + 1),
        gardenAim.bedsPerPerson * c.people,
      ) &&
    (Object.values(s.seeds).some(Boolean) || (c.shop && s.cash > reserve))
  )
    offer('food', 'expand', 'My beds still cover too few meals. There’s time to plant another.')
  if (!s.insulated && c.house && s.boards)
    offer('heat', 'seal', 'A board in the draughty wall can save fuel every cold night.')
  if (s.fuel < 6) offer('heat', 'wood', 'I can set aside wood from here for the next cold night.')
  if (c.well && wellOpen(s) && s.pump && waterDays(s) < 2)
    offer('water', 'pump', 'I can fill the tank here instead of bringing water in.')
  return candidates.sort((a, b) => b.gap - a.gap)
}
