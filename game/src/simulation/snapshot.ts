import type { State, weather } from './state.ts'

function subject(s: State, away: boolean | 'alone') {
  const did = (...ids: string[]) => ids.some((id) => s.today.includes(id))
  if (away || !s.cfg.house) return 'land'
  if (did('build', 'store:frame', 'store:work')) return s.shed ? 'rack' : 'frame'
  if (did('rows:bins')) return 'bins'
  if (did('collect', 'door')) return 'boards'
  if (did('order') && !s.shed) return 'plan'
  if (did('power:guard')) return 'guard'
  if (did('fix', 'maintain', 'tech:repair')) return 'tools'
  if (did('rows:survey', 'compost', 'home:screen', 'well:buy')) return 'land'
  if (did('tech:cut', 'tech:tray') || s.tech.tray === 3) return 'sill'
  if (did('preserve', 'dry')) return 'pantry'
  if (s.today.some((id) => id.startsWith('study:')) || did('advice')) return 'study'
  if (s.today.some((id) => /^(plot:|plant:|lift:|rows:|fruit:)/.test(id))) return 'land'
  if (did('film')) return 'film'
  if (did('read')) return 'read'
  if (did('wash')) return 'laundry'
  if (did('think') && s.day % 3 === 0) return 'notes'
  return 'land'
}

// Only observations. Replay rebuilds these from the existing action history.
export function snapshot(s: State, w: ReturnType<typeof weather>, away: boolean | 'alone') {
  const cut = s.today.includes('tech:cut')
  const strips = s.plot.strips
  return {
    day: s.day,
    subject: subject(s, away),
    boards: s.boards,
    progress: s.shed ? 1 : s.storeLeft ? 1 - s.storeLeft / s.cfg.storeHandMin : 0,
    capacity: s.cfg.storage,
    food: s.food.reduce((sum, lot) => sum + lot.kg, 0),
    month: w.month,
    temp: w.temp,
    rain: w.rain,
    away: !!away,
    shed: s.shed,
    frame: !!s.storeLeft,
    fence: s.home.fence,
    well: s.cfg.well,
    solar: s.panel,
    tank: s.water,
    orchard: +!!s.fruit.apple.planted + +!!s.fruit.berry.planted,
    tray: s.tech.tray,
    trayDays: s.cfg.trayDays,
    cut,
    sow: s.today.includes('tech:tray'),
    work: s.today.some((id) => /^(plant|lift|soil|mulch|rows|plot|field|water|try)/.test(id)),
    field: s.cfg.ogorod ? (s.plot.trial || s.cfg.rowsM2) * s.cfg.people : 0,
    rows: strips.slice(0, 12).map((r) => r.growth),
    beds: s.beds.slice(0, 20).map((b) => ({
      crop: b.crop,
      growth: b.growth,
      ripe: b.ready,
      stressed: b.stress > 2,
    })),
  } as const
}
export type Snapshot = ReturnType<typeof snapshot>
