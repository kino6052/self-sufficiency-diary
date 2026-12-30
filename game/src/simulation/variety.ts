import { crops, foods, type Crop } from '../../../shared/food.ts'
import type { State } from './state.ts'

export function basket(c: State['cfg']) {
  const recipe = { potato: 4, bean: 1, carrot: 1, tomato: 1 }
  const items = crops.map((crop) => ({ crop, kg: recipe[crop] * c.people }))
  const kg = items.reduce((n, item) => n + item.kg, 0)
  const cost = items.reduce(
    (n, { crop, kg }) => n + kg * (crop === 'potato' ? c.foodPrice : foods[crop].price),
    0,
  )
  return { items, kg, cost }
}

export function cashReserve(s: State) {
  const c = s.cfg
  return s.arrears + c.bill + (s.varied ? basket(c).cost : c.foodPrice * c.people * 7)
}

export function variety(s: State) {
  const history = s.coverage.days
  const eaten: Record<Crop, number> = { potato: 0, bean: 0, carrot: 0, tomato: 0 }
  const weeks = Math.floor(history.length / 7)
  let mixed = 0
  const week = new Set<Crop>()
  for (let i = 0; i < history.length; i++) {
    const meal = history[history.length - 1 - i].eaten
    for (const crop of crops) {
      eaten[crop] += meal[crop]
      if (meal[crop]) week.add(crop)
    }
    if (i % 7 === 6) {
      if (week.size >= 3) mixed++
      week.clear()
    }
  }
  const main = crops.reduce((a, b) => (eaten[a] >= eaten[b] ? a : b))
  const total = crops.reduce((n, k) => n + eaten[k], 0)
  const share = total
    ? foods[main].name + ' ' + Math.round((100 * eaten[main]) / total) + '% by weight'
    : 'No meals yet'
  const line = share + (weeks ? ' · 3+ crops in ' + mixed + '/' + weeks + ' weeks' : '')
  return { eaten, weeks, mixed, line }
}
