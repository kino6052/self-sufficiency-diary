import { growthBlocked } from './fieldwork.ts'
import { foods } from './crops.ts'
import { stream } from '../../../shared/world/generate.ts'
import type { Config, State, weather } from './state.ts'

export const textures = ['', 'sand', 'loam', 'clay']
export function ground(seed: string, c: Config, i: number) {
  const roll = stream(seed, 'soil/' + i)
  const texture = c.soil || 1 + roll(3)
  return {
    mulch: false,
    row: false,
    weedDue: 0,
    texture,
    fertility: 55 + roll(26),
    checked: false,
    organic: 0,
    framed: false,
    sheet: false,
    covered: false,
    previous: '',
    cause: '',
    drained: 0,
  }
}
type Bed = State['beds'][number]
export function retention(b: Bed) {
  return b.texture + 1 + b.organic
}
export function yieldKg(b: Bed) {
  if (!b.crop) return 0
  return Math.floor((foods[b.crop].yield * b.growth) / b.days)
}
export function sample(b: Bed) {
  return (
    textures[b.texture] +
    ' · ' +
    (b.fertility >= 75 ? 'rich' : b.fertility >= 55 ? 'moderate' : 'depleted') +
    ' · holds ' +
    retention(b) +
    ' moisture units.'
  )
}
export function finishCrop(b: Bed) {
  b.previous = b.crop ?? ''
  b.fertility = Math.max(25, b.fertility - (b.crop === 'bean' ? 3 : 12))
  b.organic = Math.max(0, b.organic - 1)
  b.mulch = false
  b.row = false
  b.crop = null
  b.cleared = false
  b.ready = false
  b.growth = 0
  b.stress = 0
  b.lot = ''
  b.cause = ''
}
// Moisture units are relative. All beds see the same weather, before texture and cover effects.
export function grow(s: State, w: ReturnType<typeof weather>, events: string[]) {
  for (const [i, b] of s.beds.entries()) {
    const rain = b.covered ? 0 : w.rain,
      cap = retention(b)
    const incoming = b.wet + rain
    const excess = Math.max(0, incoming - cap)
    b.drained += excess
    const heat = w.temp + (b.covered ? 4 : 0)
    const wet = Math.min(incoming, cap)
    const evaporation = heat >= 23 ? 2 : 1
    b.wet = Math.max(0, wet - evaporation + (b.mulch && heat >= 23 ? 1 : 0))
    if (!b.crop) continue
    const name = 'Bed ' + (i + 1) + ' · ' + b.crop
    if (b.ready) {
      if (s.day - b.planted >= b.days + 14) {
        const lost = yieldKg(b)
        s.totals.fieldLoss += lost
        events.push(name + ' left too long. ' + lost + ' kg lost before picking.')
        finishCrop(b)
      }
      continue
    }
    if (w.spell === 'frost' && !b.covered && s.day - b.planted >= 5 && b.crop !== 'carrot') {
      b.growth *= 0.55
      s.field.frostBeds++
      events.push(name + ' · frost damaged new growth.')
    }
    const obstacle =
      s.mode === 'home' && s.cfg.fieldRisks
        ? growthBlocked(s, i)
          ? 'wilting'
          : s.day >= b.weedDue + 3
            ? 'weeds'
            : ''
        : ''
    const cause =
      wet === 0
        ? 'dry'
        : heat < (b.crop === 'tomato' ? 12 : 5)
          ? 'cold'
          : heat > 28
            ? 'too hot'
            : excess && b.texture === 3
              ? 'saturated'
              : obstacle
    if (cause === 'dry') s.field.dryDays++
    if (cause === 'wilting') s.field.stalled++
    if (cause && cause !== 'weeds') {
      b.stress++
      if (cause !== b.cause) events.push(name + ' · ' + cause + '.')
    } else {
      const repeat = b.previous === b.crop ? 10 : 0
      const crowded = cause === 'weeds'
      if (crowded) {
        s.field.stalled += 0.5
        if (b.cause !== cause) events.push(name + ' · weeds are slowing growth.')
      }
      b.growth += Math.max(10, b.fertility - repeat) / (crowded ? 200 : 100)
    }
    b.cause = cause
    if (s.day + 1 - b.planted >= b.days) {
      b.ready = true
      events.push(name + ' ready · ' + yieldKg(b) + ' kg. Lift within 14 days.')
    }
  }
  if (s.batch > 0 && w.temp >= 5 && --s.batch === 0) {
    s.compost++
    events.push('One compost batch is ready.')
  }
}
