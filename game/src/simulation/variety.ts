import { crops, foods, emptyMeal, type Crop } from './crops.ts'
import type { State } from './state.ts'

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
    s.arrears + c.bill + (s.varied ? basket(c, s.useWeeklyBasket).cost : c.foodPrice * c.people * 7)
  )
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
