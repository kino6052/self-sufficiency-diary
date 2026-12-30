import { withdraw } from './independence.ts'
import { date, weather, type Food, type State } from './state.ts'

// Forecast meals in expiry order. Only a homegrown tomato lot can be saved.
export function surplus(s: State) {
  let served = 0
  const losses: { lot: Food; kg: number }[] = []
  for (const lot of s.food) {
    if (lot.release !== undefined) continue
    const capacity = Math.max(0, (lot.expires - s.day) * s.cfg.people - served)
    const fresh = Math.min(capacity, lot.kg)
    served += fresh
    if (lot.crop === 'tomato' && lot.source === 'home' && lot.kg > fresh)
      losses.push({ lot, kg: lot.kg - fresh })
  }
  return losses
}

export function shelf(s: State) {
  let held = 0,
    stored = 0
  for (const lot of s.food) {
    if (lot.release === undefined) continue
    stored += lot.kg
    if (lot.release > s.day) held += lot.kg
  }
  return { held, stored }
}

export function preserve(s: State, losses: ReturnType<typeof surplus>, kg: number) {
  const c = s.cfg
  const { month, year } = weather(s)
  const winter = (Date.UTC(year, 11, 1) - s.start) / 86400000
  const expires = s.day + c.jarDays
  const release =
    month < 2
      ? s.day
      : Math.max(s.day, Math.min(winter, expires - Math.ceil((kg + shelf(s).stored) / c.people)))
  let left = kg
  for (const loss of losses) {
    if (!left) break
    const amount = Math.min(left, loss.kg)
    loss.lot.kg -= amount
    s.food.push({ ...loss.lot, kg: amount, release, expires })
    left -= amount
  }
  s.food = s.food.filter((f) => f.kg).sort((a, b) => a.expires - b.expires)
  s.jars -= kg
  withdraw(s, 'fuel', c.jarFuel)
  s.totals.preserved += kg
  s.totals.jarMinutes += c.jarMin
  s.totals.jarFuel += c.jarFuel
  return (
    'I put up ' +
    kg +
    ' kg of tomatoes. ' +
    c.jarFuel +
    (c.jarFuel === 1 ? ' fuel bundle used. Open from ' : ' fuel bundles used. Open from ') +
    date(s, release) +
    ' or sooner if food runs out.'
  )
}
