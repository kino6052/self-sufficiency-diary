import { utilityNeed } from './reserves.ts'
import { withdraw } from './independence.ts'
import type { State } from './state.ts'

type Add = (
  id: string,
  label: string,
  min: number,
  work: () => string,
  why?: string | false,
  cost?: number,
) => void

// A separate header tank feeds a fixed set of low-pressure, moisture-responsive outlets.
export function gravityActions(s: State, add: Add) {
  const c = s.cfg,
    g = s.gravity
  const zone = s.beds.flatMap((b, i) => (b.crop && !b.ready ? [i] : [])).slice(0, c.gravityBeds)
  if (!g.beds.length) {
    if (zone.length)
      add(
        'gravity:fit',
        'Fit gravity drip to beds ' + zone.map((i) => i + 1).join(', '),
        c.gravityFitMin,
        () => {
          g.beds = zone
          g.doses = c.gravityDoses
          return (
            'I tested the low-pressure outlets on beds ' +
            zone.map((i) => i + 1).join(', ') +
            '. The separate tank still needs filling.'
          )
        },
        !c.shop
          ? 'No shop nearby'
          : c.gravityCapacity < Math.max(c.bedWater, c.flushL)
            ? 'Tank too small to water or flush'
            : '',
        c.gravityPrice,
      )
    return
  }
  const amount = Math.min(c.gravityCapacity - g.litres, Math.max(0, s.water - utilityNeed(s)))
  if (g.litres < c.gravityCapacity)
    add(
      'gravity:fill',
      'Transfer ' + amount + ' L to the gravity tank',
      5 + Math.ceil(amount / 10),
      () => {
        withdraw(s, 'water', amount)
        g.litres += amount
        return (
          'I filled the gravity tank to ' + g.litres + ' L. The house has ' + s.water + ' L left.'
        )
      },
      !amount && 'Refill the house tank first',
    )
  if (g.doses < c.gravityDoses)
    add(
      'gravity:flush',
      'Clean the gravity filter',
      c.flushMin,
      () => {
        g.litres -= c.flushL
        s.totals.water += c.flushL
        g.doses = c.gravityDoses
        return 'I rinsed the filter with ' + c.flushL + ' L and checked flow at each outlet.'
      },
      g.litres < c.flushL && 'Fill the gravity tank first',
    )
  if (zone.length && zone.join() !== g.beds.join())
    add(
      'gravity:move',
      'Move outlets to beds ' + zone.map((i) => i + 1).join(', '),
      c.flushMin,
      () => {
        g.beds = zone
        return 'I moved the gravity lines to the growing beds.'
      },
    )
}
export function gravityLine(s: State) {
  const g = s.gravity
  const left = Math.floor(g.litres / s.cfg.bedWater)
  const reason = !g.doses
    ? 'filter clogged'
    : !left
      ? 'empty or below one dose'
      : Math.min(left, g.doses) + ' doses left'
  return (
    'Gravity · beds ' + g.beds.map((i) => i + 1).join(', ') + ' · ' + g.litres + ' L · ' + reason
  )
}
export function waterByGravity(s: State, rain: number, events: string[]) {
  const g = s.gravity,
    c = s.cfg
  for (const i of g.beds) {
    if (!g.doses || g.litres < c.bedWater) break
    const b = s.beds[i]
    if (!b.crop || b.ready || b.wet > 0 || (!b.covered && rain)) continue
    b.wet += 3
    g.doses--
    g.litres -= c.bedWater
    s.totals.irrigated += c.bedWater
    s.totals.water += c.bedWater
    if (!g.doses || g.litres < c.bedWater) events.push(gravityLine(s))
  }
}
