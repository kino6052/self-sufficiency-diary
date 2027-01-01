import { rules } from '../needs/generated.ts'
import { crops, foods, type Crop } from './crops.ts'
import type { State } from './state.ts'

const fat: Record<Crop, number> = { potato: 1, bean: 10, carrot: 2, tomato: 2, sunflower: 515 }
function goals(c: State['cfg']) {
  return { energy: c.dailyKcal, protein: c.dailyProtein, fat: c.dailyFat, vegetables: c.dailyVeg }
}
const keys = ['energy', 'protein', 'fat', 'vegetables'] as const
const empty = () => ({ energy: 0, protein: 0, fat: 0, vegetables: 0 })

export function nutrients(meal: Record<Crop, number>, fruit = 0) {
  const result = empty()
  result.energy += fruit * 100
  result.protein += fruit
  for (const crop of crops) {
    const kg = meal[crop]
    if (!kg) continue
    result.energy += kg * foods[crop].kcal
    result.protein += kg * foods[crop].protein
    result.fat += kg * fat[crop]
    if (crop === 'tomato' || crop === 'carrot') result.vegetables += kg * 1000
  }
  return result
}

// Work backwards from yesterday. A partial week contributes only its actual days.
export function nutrition(s: State) {
  const targets = goals(s.cfg)
  const history = s.coverage.days
  function coverage(source: 'localNutrition' | 'totalNutrition') {
    let credit = 0
    const result = empty()
    for (let end = history.length; end > 0; end -= 7) {
      const start = Math.max(0, end - 7),
        days = end - start
      const block = empty()
      let kg = 0
      for (let i = start; i < end; i++) {
        const day = history[i]
        if (source === 'localNutrition') kg += day.food
        else for (const crop of crops) kg += day.eaten[crop] ?? 0
        const amounts = day[source]
        for (const key of keys) block[key] += amounts[key]
      }
      let met = 0
      for (const key of keys) {
        const covered = rules.nutrientDays(days, block[key], targets[key], s.cfg.people)
        result[key] += covered
        met += covered
      }
      credit += Math.min(kg / s.cfg.people, met / keys.length)
    }
    for (const key of keys) result[key] /= history.length || 1
    return { targets: result, score: credit / (history.length || 1) }
  }
  const local = coverage('localNutrition'),
    all = coverage('totalNutrition')
  return { local: local.targets, all: all.targets, overall: all.score, home: local.score }
}

export function percent(share: number) {
  return Math.min(share < 1 - 1e-9 ? 99 : 100, Math.round(100 * share)) + '%'
}

export function nutritionLines(s: State) {
  const targets = goals(s.cfg)
  const { local, all, home, overall } = nutrition(s)
  return [
    'Homegrown / all sources',
    'Food · ' + percent(home) + ' / ' + percent(overall),
    ...keys.map(
      (key) =>
        key[0].toUpperCase() +
        key.slice(1) +
        ' · ' +
        percent(local[key]) +
        ' / ' +
        percent(all[key]),
    ),
    'Daily game targets per person · ' +
      targets.energy +
      ' kcal, ' +
      targets.protein +
      ' g protein, ' +
      targets.fat +
      ' g fat, ' +
      targets.vegetables +
      ' g vegetables.',
    'These four checks leave out vitamins and minerals.',
  ]
}

export function mealLine(s: State) {
  const { home, overall } = nutrition(s)
  return 'Food targets · ' + percent(home) + ' homegrown · ' + percent(overall) + ' all sources'
}

export function nutritionSummary(s: State) {
  const { local } = nutrition(s)
  return keys.map((k) => k + ' ' + percent(local[k])).join(' · ')
}
