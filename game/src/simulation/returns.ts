import { rules } from '../needs/generated.ts'
import { nutrition } from './nutrition.ts'
import type { State } from './state.ts'

export type GardenYear = { foodShare: number; gardenMinutes: number; quiet: number | null }

// Capture both rolling windows on the same anniversary, before either loses a day.
export function gardenYear(s: State): GardenYear {
  return {
    foodShare: nutrition(s).home,
    gardenMinutes: s.field.minutes.reduce((sum, m) => sum + m, 0),
    quiet: s.cfg.mentalLoad
      ? s.mind.quietDays - s.years.reduce((sum, y) => sum + (y.quiet ?? 0), 0)
      : null,
  }
}

const round = (n: number) => Math.round(n * 10) / 10
const points = (y: GardenYear) =>
  Math.min(y.foodShare < 1 - 1e-9 ? 99.9 : 100, round(y.foodShare * 100))
function change(n: number, unit: string) {
  return n === 0
    ? 'same ' + unit + 's'
    : Math.abs(n) + (n > 0 ? ' more ' : ' fewer ') + unit + (Math.abs(n) === 1 ? '' : 's')
}
export function returnNote(years: readonly GardenYear[]) {
  const now = years.at(-1),
    before = years.at(-2)
  if (!now)
    return 'Diminishing returns · If the next ten hours grow less food than the first ten, would I rather keep the evening free?'
  const food = points(now),
    hours = round(now.gardenMinutes / 60)
  if (!before)
    return (
      'Year 1 · ' +
      hours +
      ' garden hours for ' +
      food +
      '% of my food needs. Next year I’ll check what extra hours bought me.'
    )
  const oldFood = points(before),
    oldHours = round(before.gardenMinutes / 60)
  const gain = round(food - oldFood),
    extra = round(hours - oldHours)
  const quieter = now.quiet !== null && before.quiet !== null ? now.quiet - before.quiet : null
  const facts = [
    'Years ' +
      (years.length - 1) +
      ' → ' +
      years.length +
      ' · food ' +
      oldFood +
      '% → ' +
      food +
      '%',
    change(extra, 'garden hour'),
  ]
  if (quieter !== null) facts.push(change(quieter, 'quiet evening'))
  if (extra <= 0)
    return (
      facts.join(' · ') +
      (gain > 0 && quieter !== null && quieter < 0
        ? '\nI grew more of my food, but had less time to switch off. What changed?'
        : '')
    )
  let lesson = ''
  if (gain <= 0) lesson = 'No gain in food coverage. I’ll check what went wrong before adding beds.'
  else if (rules.diminishingReturns(oldFood, oldHours, gain, extra)) {
    const rate = (n: number) => round(n) || '<0.1'
    lesson =
      'Signs of diminishing returns · ' +
      rate(extra / gain) +
      ' h per point gained, up from ' +
      rate(oldHours / oldFood) +
      ' on average. Is another bed worth it?'
  }
  return [facts.join(' · '), lesson].filter(Boolean).join('\n')
}

// The modest-garden design aims. A configured limit can be stricter.
export const gardenAim = { food: 80, bedsPerPerson: 20 }
export function foodGoal(s: State) {
  return s.cfg.growTrial && s.plot.trial
    ? Math.min(s.cfg.foodAim, s.cfg.enoughPercent)
    : gardenAim.food
}
export function nextSeason(s: State) {
  const d = new Date(s.start + s.day * 86400000),
    month = d.getUTCMonth(),
    starts = [2, 5, 8, 11]
  const next = starts.find((m) => m > month)
  const target = Date.UTC(d.getUTCFullYear() + (next === undefined ? 1 : 0), next ?? starts[0], 1)
  return Math.round((target - d.getTime()) / 86400000) + s.day
}
export function gardenLock(s: State) {
  return s.garden.plan && s.day < s.garden.review ? s.garden.plan : ''
}
