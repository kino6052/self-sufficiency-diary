import { capacity } from './household.ts'
import { note, type State } from './state.ts'

export function debugFields(s: State) {
  return {
    left: ['Minutes left', s.cfg.minutes],
    cash: ['Cash · zł', 100000],
    water: ['Water · L', s.cfg.tank],
    charge: ['Battery · Wh', capacity(s)],
    boards: ['Boards', 1000],
    parts: ['Spares', 1000],
    fuel: ['Fuel', 1000],
    pump: ['Pump runs', s.cfg.wear],
    fatigue: ['Fatigue', 5],
    health: ['Health', 5],
  } as const
}
export function debugChange(s: State, id: string) {
  if (s.mode !== 'home') throw Error('Game only')
  if (!s.debug && id === 'debug:start') {
    s.debug = true
    note(s, 'Debug copy · My original diary is unchanged.')
    return
  }
  const fields = debugFields(s)
  const match = /^debug:([a-z]+):([0-9]+)$/.exec(id)
  if (!s.debug || !match || !Object.hasOwn(fields, match[1])) throw Error('Invalid debug change')
  const key = match[1] as keyof typeof fields
  const [label, max] = fields[key]
  const value = Number(match[2])
  if (value > max) throw Error('Outside debug range')
  note(s, 'Debug · ' + label + ' · ' + s[key] + ' → ' + value)
  if (key === 'pump') {
    s.diagnosed = false
    s.needsPart = false
  }
  if ((key === 'water' || key === 'fuel' || key === 'charge') && value < s[key])
    s.coverage.local[key] *= value / s[key]
  s[key] = value
}
