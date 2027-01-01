import type { State } from './state.ts'
import { rules } from '../needs/generated.ts'

export const drinkNeed = (s: State) =>
  rules.drinkingLitres(s.cfg.upkeep, s.cfg.use, s.cfg.drinkUse, s.cfg.people)
export const potable = (s: State) => s.home.local + s.home.bought
export const utilityNeed = (s: State) => s.cfg.use * s.cfg.people - drinkNeed(s)
export const waterShort = (s: State) =>
  rules.shortage(drinkNeed(s), potable(s), utilityNeed(s), s.water)
export const capacity = (s: State) => rules.batteryCapacity(s.cfg.capacity, s.home.health)
export function wellOpen(s: State) {
  return rules.verifiedWell(s.cfg.upkeep, s.home.result)
}
export const waterDays = (s: State) =>
  rules.waterDays(drinkNeed(s), potable(s), utilityNeed(s), s.water)
