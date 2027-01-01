import { nutrition } from './nutrition.ts'
import { date, type State } from './state.ts'

export type Point = {
  from: string
  to: string
  food: number
  minutes: number
  stress: number | null
  cost: number
}
// Match the nutrition score's seven-day windows. Never compare a partial week to a full one.
export function trends(s: State): Point[] {
  const days = s.coverage.days
  const size = days.length >= 14 ? 7 : 1
  const count = Math.min(8, Math.floor(days.length / size))
  return Array.from({ length: count }, (_, i) => {
    const back = (count - i) * size
    const block = days.slice(days.length - back, days.length - back + size)
    const minutes = s.field.minutes
    return {
      from: date(s, s.day - back),
      to: date(s, s.day - back + size - 1),
      food: nutrition(s, block).home,
      minutes: minutes
        .slice(minutes.length - back, minutes.length - back + size)
        .reduce((a, b) => a + b, 0),
      stress: s.cfg.mentalLoad ? block.reduce((sum, d) => sum + d.stress, 0) / size : null,
      cost: block.reduce((sum, d) => sum + d.cash, 0),
    }
  })
}

export function trendNote(now: Point, prior?: Point) {
  if (!prior) return ''
  const gain = now.food - prior.food
  const extra = now.minutes - prior.minutes
  const period = now.from !== now.to ? 'last week' : 'the day before'
  if (now.food > 0 && prior.food === 0) return 'Food I grew is on the table.'
  if (extra >= 60 && gain <= 0)
    return (
      'I spent ' +
      Math.round(extra / 6) / 10 +
      ' h more in the garden than ' +
      period +
      '. ' +
      (gain < 0
        ? 'Less of my food came from home.'
        : now.food
          ? 'My food share held steady.'
          : 'Still waiting for food from the garden.')
    )
  if (gain >= 0.01 && extra <= 0)
    return (
      'More of my food came from home with ' + (extra < 0 ? 'less' : 'the same') + ' garden time.'
    )
  if (now.stress !== null && prior.stress !== null && now.stress - prior.stress >= 1)
    return 'I felt more on edge than ' + period + '.'
  return ''
}
