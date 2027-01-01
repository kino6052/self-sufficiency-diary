import { stream } from '../../../shared/world/generate.ts'
import type { weather } from './state.ts'

// Independent yearly draws leave the ordinary rain, outages and travel streams intact.
export const gardenRisk = 40
const windows = [
  { spell: 'frost', first: 7, starts: 18, length: 1, extra: 0 },
  { spell: 'outbreak', first: 3, starts: 24, length: 1, extra: 0 },
  { spell: 'drought', first: 1, starts: 13, length: 12, extra: 6 },
  { spell: 'downpour', first: 1, starts: 24, length: 4, extra: 3 },
] as const
export function seasonalEvent(
  seed: string,
  chance: number,
  year: number,
  month: number,
  day: number,
) {
  const season = windows[month - 4]
  if (!chance || !season) return null
  const rng = stream(seed, 'house/seasons/' + year + '/' + season.spell)
  if (rng(100) >= chance) return null
  const start = season.first + rng(season.starts)
  const length = season.length + rng(season.extra + 1)
  return day >= start && day < start + length ? { spell: season.spell, first: day === start } : null
}
export function warning(w: ReturnType<typeof weather>) {
  if (!w.onset) return ''
  switch (w.spell) {
    case 'frost':
      return 'Frost tonight. I can cover tender plants where the frames are ready.'
    case 'drought':
      return 'A hot, dry spell. I’ll check under the mulch before watering.'
    case 'downpour':
      return 'Heavy rain. I need to check the low spots and bring in ripe rows.'
    default:
      return ''
  }
}
export function sky(w: ReturnType<typeof weather>) {
  const name =
    w.spell === 'frost'
      ? 'frost tonight'
      : w.spell === 'drought'
        ? 'drought'
        : w.spell === 'downpour'
          ? 'heavy rain'
          : w.rain
            ? 'rain'
            : 'dry'
  return w.temp + ' °C · ' + name
}
