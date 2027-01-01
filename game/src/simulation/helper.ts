import type { Config } from '../needs/config.ts'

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
