import type { State } from './state.ts'
import { rules } from '../needs/generated.ts'

export const drinkNeed = (s: State, people = s.cfg.people) =>
  rules.drinkingLitres(s.cfg.upkeep, s.cfg.use, s.cfg.drinkUse, people)
export const potable = (s: State) => s.home.local + s.home.bought
export const utilityNeed = (s: State, people = s.cfg.people) =>
  s.cfg.use * people - drinkNeed(s, people)
export const waterShort = (s: State, people = s.cfg.people) =>
  rules.shortage(drinkNeed(s, people), potable(s), utilityNeed(s, people), s.water)
export const capacity = (s: State) => rules.batteryCapacity(s.cfg.capacity, s.home.health)
export function wellOpen(s: State) {
  return rules.verifiedWell(s.cfg.upkeep, s.home.result)
}
export const waterDays = (s: State) =>
  rules.waterDays(drinkNeed(s), potable(s), utilityNeed(s), s.water)
