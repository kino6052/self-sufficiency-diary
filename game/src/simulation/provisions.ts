import { crops, type Crop } from './crops.ts'
import type { State } from './state.ts'

export const menu: readonly Crop[] = [
  'carrot',
  'bean',
  'potato',
  'carrot',
  'sunflower',
  'bean',
  'carrot',
]
export const ration = Object.fromEntries(
  crops.map((crop) => [crop, menu.filter((item) => item === crop).length]),
) as Record<Crop, number>
export const portions = Object.values(ration).reduce((a, b) => a + b, 0)
export function mealStock(s: State) {
  const lots = s.food.filter(
    (f) =>
      f.source === 'home' &&
      f.release === undefined &&
      f.expires >= s.day + Math.ceil(portions / s.cfg.people),
  )
  const counts = crops.map((crop) => ({
    crop,
    available: lots.reduce((n, f) => n + (f.crop === crop ? f.kg : 0), 0),
  }))
  const weeks = Math.min(
    ...counts.filter((x) => ration[x.crop]).map((x) => Math.floor(x.available / ration[x.crop])),
  )
  const missing = counts.filter((x) => x.available < ration[x.crop]).map((x) => x.crop)
  return { weeks, missing, lots, counts }
}

export function portion(s: State, lots: State['food']) {
  const needed: Record<Crop, number> = { ...ration }
  for (const f of lots) {
    const amount = Math.min(needed[f.crop], f.kg)
    if (!amount) continue
    needed[f.crop] -= amount
    f.kg -= amount
    s.portionExpiry = Math.min(s.portionExpiry, f.expires)
  }
  s.food = s.food.filter((f) => f.kg > 0)
  s.portions = portions
  return 'I set aside seven portions from my garden. I’ll split the beans, roots and kernels across the week.'
}

export function drying(s: State) {
  const lots = s.food.filter(
    (f) =>
      f.source === 'home' &&
      !f.dried &&
      f.crop !== 'bean' &&
      f.crop !== 'tomato' &&
      f.expires < s.day + s.cfg.dryDays,
  )
  const kg = Math.min(
    s.cfg.dryBatch,
    lots.reduce((n, f) => n + f.kg, 0),
  )
  return {
    kg,
    work: () => {
      let remaining = kg
      for (const f of lots) {
        if (!remaining) break
        const n = Math.min(f.kg, remaining)
        f.kg -= n
        s.food.push({ ...f, kg: n, expires: s.day + s.cfg.dryDays, dried: true })
        remaining -= n
      }
      s.food = s.food.filter((f) => f.kg > 0).sort((a, b) => a.expires - b.expires)
      return 'I dried and packed ' + kg + ' kg of harvest. I still count it by its original weight.'
    },
  }
}
