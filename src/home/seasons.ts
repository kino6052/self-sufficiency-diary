import { date, note, stock, totals, type State } from './state.ts'

export function closeSeason(s: State, month: number, year: number) {
  const name = ({ 1: 'Winter', 4: 'Spring', 7: 'Summer', 10: 'Autumn' } as Record<number, string>)[
    month
  ]
  if (!name) return
  const start = s.seasons.at(-1)?.to ?? 0
  const stats = totals()
  for (const k of Object.keys(stats) as (keyof typeof stats)[])
    stats[k] = s.totals[k] - s.seasonStart[k]
  const season = {
    name: name + ' ' + year,
    from: start,
    to: s.day + 1,
    stats,
    cash: s.cash,
    stock: stock(s),
    due: s.arrears,
  }
  s.seasons.push(season)
  s.seasonStart = { ...s.totals }
  note(
    s,
    season.name +
      ' · I ate ' +
      stats.home +
      ' kg from home and bought ' +
      stats.bought +
      ' kg. ' +
      (stats.short ? stats.short + ' kg short. ' : '') +
      (stats.spent + stats.paid) +
      ' zł went out. ' +
      stats.earned +
      ' zł came in.',
    { kind: 'season' },
  )
}
export function period(s: State, season: State['seasons'][number]) {
  const t = season.stats
  return [
    season.name + ' · ' + date(s, season.from) + ' – ' + date(s, season.to - 1),
    'Harvest · ' +
      t.harvest +
      ' kg picked, ' +
      t.fieldLoss +
      ' left in the field, ' +
      t.seed +
      ' held for seed.',
    'Meals · ' +
      t.home +
      ' of ' +
      t.meals +
      ' kg from home. ' +
      t.short +
      ' kg short. ' +
      season.stock +
      ' kg left.',
    'Water · ' + t.thirst + ' L short. Heating · ' + t.cold + ' cold nights.',
    'Money · ' +
      t.spent +
      ' zł purchases, ' +
      t.paid +
      ' zł bills paid, ' +
      t.earned +
      ' earned. ' +
      season.due +
      ' outstanding.',
    'Time · ' +
      t.work +
      ' min work, ' +
      t.study +
      ' learning, ' +
      t.leisure +
      ' leisure, ' +
      t.company +
      ' with friends.',
  ]
}
