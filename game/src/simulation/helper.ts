import type { Config } from '../needs/config.ts'
import type { State } from './state.ts'

export type Helper = {
  id: string
  name: string
  available: boolean
  minutesLeft: number
}

export function helperState(cfg: Config, day: number): Helper {
  const available = cfg.people > 1 && cfg.helperDays > 0 && day % 7 < cfg.helperDays
  return {
    id: 'helper-1',
    name: cfg.helperName,
    available,
    minutesLeft: available ? cfg.helperMinutes : 0,
  }
}

export function peakWeek(history: number[], span = 7) {
  let peak = 0
  for (let end = 0; end < history.length; end++) {
    let sum = 0
    for (let i = Math.max(0, end - span + 1); i <= end; i++) sum += history[i]
    peak = Math.max(peak, sum)
  }
  return peak
}

export function weekCheck(s: State, before: State['totals'], days: number) {
  const count = Math.min(days, s.workDays.diarist.length)
  const start = s.day - count
  const diarist = s.workDays.diarist.slice(-count)
  const helper = s.workDays.helper.slice(-count)
  const combined = diarist.map((min, i) => min + (helper[i] ?? 0))
  const possible = Array.from(
    { length: count },
    (_, i) => helperState(s.cfg, start + i).minutesLeft,
  ).reduce((sum, min) => sum + min, 0)
  return {
    diarist: peakWeek(diarist),
    helper: peakWeek(helper),
    combined: peakWeek(combined),
    restDiarist: count * s.cfg.minutes - diarist.reduce((sum, min) => sum + min, 0),
    restHelper: possible - helper.reduce((sum, min) => sum + min, 0),
    foodPerPerson: count ? (s.totals.meals - before.meals) / (s.cfg.people * count) : 0,
    cash: s.cash,
  }
}
