import { rules } from '../needs/generated.ts'
import { crops, foods, type Crop } from './crops.ts'
import type { State } from './state.ts'

const fat: Record<Crop, number> = { potato: 1, bean: 10, carrot: 2, tomato: 2, sunflower: 515 }
function goals(c: State['cfg']) {
  return { energy: c.dailyKcal, protein: c.dailyProtein, fat: c.dailyFat, vegetables: c.dailyVeg }
}
const keys = ['energy', 'protein', 'fat', 'vegetables'] as const
const labels: Record<(typeof keys)[number], string> = {
  energy: 'Energy',
  protein: 'Protein',
  fat: 'Fat',
  vegetables: 'Vegetables',
}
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
function coverage(s: State, history: State['coverage']['days'], source: 'localNutrition' | 'totalNutrition') {
  const targets = goals(s.cfg)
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
export function nutrition(s: State, history = s.coverage.days) {
  const local = coverage(s, history, 'localNutrition'),
    all = coverage(s, history, 'totalNutrition')
  return { local: local.targets, all: all.targets, overall: all.score, home: local.score }
}

// Meteorological seasons, matching the season entries: Dec-Feb, Mar-May, Jun-Aug
// and Sep-Nov. Coverage is recalculated inside each season because a weekly
// target cannot carry across a season boundary.
function season(s: State, day: number) {
  const d = new Date(s.start + day * 86400000),
    month = d.getUTCMonth(),
    year = d.getUTCFullYear()
  const names = ['Winter', 'Spring', 'Summer', 'Autumn']
  const index = month === 11 || month <= 1 ? 0 : month <= 4 ? 1 : month <= 7 ? 2 : 3
  return names[index] + ' ' + (month === 11 ? year + 1 : year)
}
export type SeasonGap = {
  name: string
  days: number
  home: number
  overall: number
  purchases: number
}
// Report only what the recorded days support. The weakest tracked target names a
// homegrown shortfall; every source and the gap it fills are kept beside it.
export function nutritionGap(s: State) {
  const history = s.coverage.days,
    days = history.length
  const partial = days < 365,
    missingDays = Math.max(0, Math.min(s.day, 365) - days)
  if (!days)
    return { days, partial: true, missingDays, weakest: null, seasons: [] as SeasonGap[], worst: null }
  const local = coverage(s, history, 'localNutrition'),
    all = coverage(s, history, 'totalNutrition')
  let weakest: (typeof keys)[number] = keys[0]
  for (const key of keys) if (local.targets[key] < local.targets[weakest]) weakest = key
  const buckets = new Map<string, number[]>()
  for (let i = 0; i < days; i++) {
    const name = season(s, s.day - days + i)
    const list = buckets.get(name) ?? []
    list.push(i)
    buckets.set(name, list)
  }
  const seasons: SeasonGap[] = [...buckets].map(([name, indices]) => {
    const subset = indices.map((i) => history[i])
    const l = coverage(s, subset, 'localNutrition'),
      a = coverage(s, subset, 'totalNutrition')
    return {
      name,
      days: indices.length,
      home: l.score,
      overall: a.score,
      purchases: Math.max(0, a.score - l.score),
    }
  })
  const worst = seasons.reduce((low, x) => (x.home < low.home ? x : low), seasons[0])
  return {
    days,
    partial,
    missingDays,
    weakest: {
      key: weakest,
      label: labels[weakest],
      home: local.targets[weakest],
      all: all.targets[weakest],
      purchases: Math.max(0, all.targets[weakest] - local.targets[weakest]),
    },
    seasons,
    worst,
  }
}

export function percent(share: number) {
  return Math.min(share < 1 - 1e-9 ? 99 : 100, Math.round(100 * share)) + '%'
}

export function nutritionLines(s: State) {
  const targets = goals(s.cfg)
  const { local, all, home, overall } = nutrition(s)
  const gap = nutritionGap(s)
  return [
    'Homegrown / all sources',
    'Food · ' + percent(home) + ' / ' + percent(overall),
    ...keys.map(
      (key) =>
        labels[key] + ' · ' + percent(local[key]) + ' / ' + percent(all[key]),
    ),
    'Enough food · overall ' +
      (overall >= 1 - 1e-9 ? 'yes' : 'no') +
      ' · homegrown ' +
      (home >= 1 - 1e-9 ? 'yes' : 'no'),
    gap.weakest
      ? 'Weakest homegrown target · ' +
        gap.weakest.label +
        ' · ' +
        percent(gap.weakest.home) +
        ' homegrown · ' +
        percent(gap.weakest.all) +
        ' with purchases'
      : 'Weakest homegrown target · no completed day yet',
    gap.worst
      ? 'Greatest seasonal gap · ' +
        gap.worst.name +
        ' · ' +
        percent(gap.worst.home) +
        ' homegrown · ' +
        percent(gap.worst.overall) +
        ' overall · purchases cover ' +
        percent(gap.worst.purchases)
      : 'Greatest seasonal gap · no completed day yet',
    ...(gap.partial
      ? [
          'Partial year · ' +
            gap.days +
            ' of 365 days' +
            (gap.missingDays ? ' · ' + gap.missingDays + ' missing' : ''),
          ...(gap.days && gap.days < 7 ? ['Partial week · ' + gap.days + ' of 7 days'] : []),
        ]
      : []),
    'Daily game targets per person · ' +
      targets.energy +
      ' kcal, ' +
      targets.protein +
      ' g protein, ' +
      targets.fat +
      ' g fat, ' +
      targets.vegetables +
      ' g vegetables.',
    'Unmodelled dietary needs · vitamins, minerals, fibre and individual requirements.',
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
