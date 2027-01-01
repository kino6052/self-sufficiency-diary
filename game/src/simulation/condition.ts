import { drinkNeed, potable, waterShort } from './reserves.ts'
import { rules } from '../needs/generated.ts'
import { sky } from './severe.ts'
import { serviceDue } from './maintenance.ts'
import { stock, weather, type State } from './state.ts'

export const lostMinutes = rules.lostMinutes

// The valve always reserves the household water allowance before irrigation.
export function condition(s: State, homePeople = s.cfg.people) {
  const w = weather(s),
    c = s.cfg
  const missed: string[] = [],
    trouble: string[] = []
  function need(name: string, short: number, unit: string) {
    if (short <= 0) return
    missed.push(name)
    trouble.push('Need ' + short + ' ' + unit + ' ' + name)
  }
  need('food', homePeople - stock(s), 'kg')
  need('water', waterShort(s, homePeople), 'L')
  if (potable(s) < drinkNeed(s, homePeople)) trouble.push('Drinking water low')
  if (!s.home.backup) {
    if (c.upkeep && !s.home.heatLeft && w.heat) {
      missed.push('heat')
      trouble.push('Heater offline')
    } else need('fuel', w.heat - s.fuel, 'bundles of')
  }
  if (s.mode === 'home' && c.well && !s.pump)
    trouble.push(s.diagnosed ? 'Pump needs service' : 'Pump stopped')
  if (serviceDue(s)) trouble.push('Pump · ' + s.pump + ' runs left')
  if (!w.grid) trouble.push('Grid off')
  if (!w.signal) trouble.push('No signal')
  if (w.muddy) trouble.push('Muddy road +30 min')
  if (s.dirt > 4) trouble.push('Washing piled up')
  if (s.lonely >= 7) trouble.push(s.lonely + ' days alone')
  const heavy = s.mode === 'home' && c.fieldRisks && s.field.today >= c.heavyMin
  if (heavy) trouble.push('Heavy field day · extra fatigue')
  const tomorrow = Math.max(
    0,
    Math.min(
      5,
      s.fatigue +
        (heavy ? 2 : 0) +
        (s.left < 30 ? 1 : -1) +
        (s.dirt + homePeople > 4 ? 1 : 0) +
        (missed.length ? 1 : 0) -
        (s.today.includes('film') ? 2 : 0),
    ),
  )
  return {
    trouble,
    missed,
    tomorrow,
    lost: lostMinutes(s.fatigue, c.minutes),
    weather: sky(w),
  }
}
