import { pendingHeat } from './money.ts'
import { crops, foods, emptyMeal, type Crop } from './crops.ts'
import { weather, type State } from './state.ts'

export function basket(c: State['cfg'], weekly: boolean) {
  const recipe = weekly
    ? { potato: 1, bean: 2, carrot: 2, tomato: 1, sunflower: 1 }
    : { potato: 4, bean: 1, carrot: 1, tomato: 1, sunflower: 0 }
  const items = crops
    .filter((crop) => recipe[crop])
    .map((crop) => ({ crop, kg: recipe[crop] * c.people }))
  const kg = items.reduce((n, item) => n + item.kg, 0)
  const cost = items.reduce(
    (n, { crop, kg }) => n + kg * (crop === 'potato' ? c.foodPrice : foods[crop].price),
    0,
  )
  return { items, kg, cost }
}

export function cashReserve(s: State) {
  const c = s.cfg
  return (
    s.arrears +
    c.bill +
    pendingHeat(s) +
    (s.varied ? basket(c, s.useWeeklyBasket).cost : c.foodPrice * c.people * 7)
  )
}

// Each part is cash that must stay available for a known obligation. Parts
// are intentionally disjoint so the report can sum them without overlap.
export type ReservePart = {
  label: string
  amount: number
  kind: 'bill' | 'food' | 'fuel' | 'service'
}
export function reserveParts(s: State): ReservePart[] {
  const c = s.cfg,
    h = s.home,
    w = weather(s)
  const parts: ReservePart[] = []
  if (s.arrears) parts.push({ label: 'Bills already due', amount: s.arrears, kind: 'bill' })
  if (c.bill + pendingHeat(s))
    parts.push({ label: 'Next monthly bill', amount: c.bill + pendingHeat(s), kind: 'bill' })
  const food = s.varied ? basket(c, s.useWeeklyBasket).cost : c.foodPrice * c.people * 7
  if (food) parts.push({ label: 'Food for a week', amount: food, kind: 'food' })
  if (w.heat && c.shop && c.fuelReserveDays && s.fuel <= w.heat * c.fuelReserveDays)
    parts.push({ label: 'Winter fuel top-up', amount: c.fuelPrice, kind: 'fuel' })
  // One spare can serve either the pump or the valve; reserve it once.
  const spare =
    c.well && s.parts < 1 && s.spareDue < 0 && (s.pump <= c.serviceWarning || s.valve === 0)
  if (spare && c.shop)
    parts.push({ label: 'Spare for pump or valve', amount: c.partPrice, kind: 'service' })
  else if (spare && c.cell)
    parts.push({
      label: 'Ordered spare with postage',
      amount: c.partPrice + c.shipping,
      kind: 'service',
    })
  if (c.house && h.heatLeft < c.heatLife && h.heatLeft <= c.heatWarning)
    parts.push({
      label: h.heatLeft ? 'Heater service' : 'Heater repair',
      amount: h.heatLeft ? c.heatService : c.heatRepair,
      kind: 'service',
    })
  if (
    c.well &&
    (h.result === 'spent' || (h.result === 'treated' && h.life <= c.use * c.people * 30))
  )
    parts.push({
      label: 'Filter cartridge and retest',
      amount: c.cartridgeCost + c.labCost,
      kind: 'service',
    })
  if (!h.toilet && h.waste > 0 && !h.truck && (h.monthly || h.waste >= c.wasteCapacity * 0.75))
    parts.push({ label: 'Pump-out truck', amount: c.truckCost, kind: 'service' })
  if (h.toilet && h.toiletUse + c.people > c.toiletLimit)
    parts.push({ label: 'Toilet container service', amount: c.toiletService, kind: 'service' })
  return parts
}
export function householdReserve(s: State) {
  return reserveParts(s).reduce((n, part) => n + part.amount, 0)
}

export function variety(s: State) {
  const history = s.coverage.days
  const eaten = emptyMeal()
  const weeks = Math.floor(history.length / 7)
  let mixed = 0
  const week = new Set<Crop>()
  for (let i = 0; i < history.length; i++) {
    const meal = history[history.length - 1 - i].eaten
    for (const crop of crops) {
      eaten[crop] += meal[crop] ?? 0
      if (meal[crop]) week.add(crop)
    }
    if (i % 7 === 6) {
      if (week.size >= 3) mixed++
      week.clear()
    }
  }
  for (const crop of crops) eaten[crop] = Math.round(eaten[crop] * 1000) / 1000
  const main = crops.reduce((a, b) => (eaten[a] >= eaten[b] ? a : b))
  const total = crops.reduce((n, k) => n + eaten[k], 0)
  const share = total
    ? foods[main].name + ' ' + Math.round((100 * eaten[main]) / total) + '% by weight'
    : 'No meals yet'
  const line = share + (weeks ? ' · 3+ crops in ' + mixed + '/' + weeks + ' weeks' : '')
  return { eaten, weeks, mixed, line }
}
