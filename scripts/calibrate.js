import { execFileSync } from 'node:child_process'
import { begin } from '../game/src/simulation/state.ts'
import { run } from '../game/src/simulation/engine.ts'
import { compactGarden } from '../game/src/simulation/growingPlan.ts'
import { arrival } from '../game/src/simulation/arrival.ts'
import { independence } from '../game/src/simulation/independence.ts'
import { nutrition } from '../game/src/simulation/nutrition.ts'

// The actual switches in the setup panel for a new household. Bare begin() has
// different defaults (seasonChance 0, microgreens/autoProjects/upkeep false).
export const UI = arrival

// The setup panel's default "Open rows" preset: standard budget, source 0,
// seasonal risk 40%, paced at 20 h/week, soil care on, no orchard or smart kit.
export function compactUI(people = 1) {
  return {
    ...compactGarden(people),
    ...UI,
    exploreRows: false,
    growTrial: false,
    backupGrosz: 0,
    wellCase: 0,
    soilCare: true,
    gardenHours: 20,
    smartGarden: false,
  }
}

const ADVERSE = { minutes: 150, wellCase: 3, boreChance: 0, outage: 60, signalLoss: 75 }

function pathKind(days, plan) {
  return plan
    ? ['status:growing', ...Array(days).fill('book:goalDay'), ...(days ? ['status:balance'] : [])]
    : Array(days).fill('book:goalDay')
}

export function scenarios() {
  const arrival = (seed) => ({
    name: 'arrival 14 d',
    seed,
    settings: UI,
    days: 14,
    path: pathKind(14, false),
    overrides: 'new-household UI switches',
  })
  const year = (seed, days, name) => ({
    name,
    seed,
    settings: UI,
    days,
    path: pathKind(days, false),
    overrides: 'new-household UI switches',
  })
  const compact = (people, seed, days, name) => ({
    name,
    seed,
    settings: compactUI(people),
    days,
    path: pathKind(days, true),
    overrides: 'compact UI plan + ' + people + ' resident(s)',
  })
  const adverse = (seed) => ({
    name: 'adverse 1 y',
    seed,
    settings: { ...compactUI(1), ...ADVERSE },
    days: 365,
    path: pathKind(365, true),
    overrides: 'compact UI 1 + minutes 150, wellCase 3, boreChance 0, outage 60, signalLoss 75',
  })
  return [
    arrival('Lublin-17'),
    arrival('Lublin-18'),
    year('Lublin-17', 365, 'year 1'),
    year('Lublin-18', 365, 'year 1'),
    year('Lublin-17', 1095, 'year 3'),
    year('Lublin-18', 1095, 'year 3'),
    compact(1, 'Lublin-18', 1095, 'compact 1'),
    {
      ...compact(1, 'Lublin-18', 1095, 'compact 1, soil care off'),
      settings: { ...compactUI(1), soilCare: false },
      overrides: 'compact UI 1 with soilCare false (one changed assumption)',
    },
    compact(2, 'Lublin-18', 1095, 'compact 2'),
    adverse('Lublin-17'),
    adverse('Lublin-18'),
    compact(1, 'Lublin-18', 3650, 'year 10'),
  ]
}

function percent(share) {
  return share === null || share === undefined ? '—' : Math.round(share * 100) + '%'
}

function repairSpend(s) {
  const h = s.home
  return (
    h.heatPreventiveSpent +
    h.heatBreakdownSpent +
    h.replacements.reduce((sum, x) => sum + x.cost, 0) +
    h.guardFits.reduce((sum, x) => sum + x.cost, 0) +
    s.totals.spareSpent
  )
}

export function homeMassShare(s) {
  const days = s.coverage.days
  return days.length ? days.reduce((n, d) => n + d.food, 0) / (days.length * s.cfg.people) : null
}

export function capture(scenario) {
  const initial = begin('home', scenario.seed, scenario.settings)
  const start = initial.day
  let noWorkDays = 0
  let maxStress = initial.mind.stress
  let before = initial.totals.work
  const s = run(initial, scenario.path, (s, id) => {
    if (id === 'book:goalDay' && s.totals.work === before) noWorkDays++
    maxStress = Math.max(maxStress, s.mind.stress)
    before = s.totals.work
  })
  const ind = independence(s),
    nut = nutrition(s),
    t = s.totals,
    f = s.field
  const peak =
    Math.max(
      0,
      ...f.minutes.map((_, i) =>
        f.minutes.slice(i, i + 7).reduce((sum, minutes) => sum + minutes, 0),
      ),
    ) / 60
  return {
    ...scenario,
    horizon: s.day - start,
    resolved: s.cfg,
    metrics: {
      foodHomeKg: homeMassShare(s),
      heat: ind.shares.heat,
      shortKg: t.short,
      boughtKg: t.bought,
      spoiledKg: t.spoiled,
      backupNights: t.backupNights,
      backupGridWh: t.backupGridWh,
      backupBilled: t.backupBilled,
      foodHomeTarget: nut.home,
      foodAllTarget: nut.overall,
      water: ind.shares.water,
      power: ind.shares.power,
      coldNights: t.cold,
      bills: t.billed,
      arrears: s.arrears,
      repairSpend: repairSpend(s),
      peakGardenHours: peak,
      leisureHours: t.leisure / 60,
      quietDays: s.mind.quietDays,
      stress: s.mind.stress,
      highStressDays: s.mind.highDays,
      maxStress,
      tolerance: s.mind.tolerance,
      noWorkDays,
    },
  }
}

function revision() {
  try {
    const hash = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
    const dirty = execFileSync('git', ['status', '--porcelain', '--untracked-files=no'], {
      encoding: 'utf8',
    }).trim()
    return hash + (dirty ? '-dirty' : '')
  } catch {
    return 'unknown'
  }
}

function table(rows) {
  const columns = [
    ['name', (r) => r.name],
    ['seed', (r) => r.seed],
    ['days', (r) => r.horizon],
    ['food home kg', (r) => percent(r.metrics.foodHomeKg)],
    ['food home target', (r) => percent(r.metrics.foodHomeTarget)],
    ['food all target', (r) => percent(r.metrics.foodAllTarget)],
    ['water', (r) => percent(r.metrics.water)],
    ['power', (r) => percent(r.metrics.power)],
    ['cold', (r) => r.metrics.coldNights],
    ['bills', (r) => r.metrics.bills],
    ['arrears', (r) => r.metrics.arrears],
    ['repair zł', (r) => Math.round(r.metrics.repairSpend)],
    ['peak garden h', (r) => r.metrics.peakGardenHours.toFixed(1)],
    ['leisure h', (r) => Math.round(r.metrics.leisureHours)],
    ['quiet nights', (r) => r.metrics.quietDays],
    ['stress', (r) => r.metrics.stress],
    ['high days', (r) => r.metrics.highStressDays],
    ['max stress', (r) => r.metrics.maxStress],
    ['tolerance', (r) => Math.round(r.metrics.tolerance)],
    ['no-work days', (r) => r.metrics.noWorkDays],
  ]
  const head = '| ' + columns.map(([h]) => h).join(' | ') + ' |'
  const rule = '| ' + columns.map(() => '---').join(' | ') + ' |'
  const body = rows.map((r) => '| ' + columns.map(([, get]) => get(r)).join(' | ') + ' |')
  return [head, rule, ...body].join('\n')
}

export function runCalibration(args = [], print = console.log) {
  const records = scenarios().map(capture)
  if (args.includes('--json')) {
    print(
      JSON.stringify(
        {
          revision: revision(),
          node: process.version,
          ui: UI,
          compactUI: compactUI(1),
          adverse: ADVERSE,
          records,
        },
        null,
        2,
      ),
    )
    return records
  }
  print('Household calibration · revision ' + revision() + ' · Node ' + process.version)
  print(
    'New household: UI switches ' +
      JSON.stringify(UI) +
      '; all other fields are begin() defaults; path: book:goalDay × days.',
  )
  print(
    'Compact: Lublin-18, compactGarden(n), ' +
      JSON.stringify({
        microgreens: true,
        autoProjects: true,
        upkeep: true,
        wellCase: 0,
        seasonChance: gardenRisk,
        soilCare: true,
        gardenHours: 20,
        smartGarden: false,
      }) +
      '; path: status:growing, book:goalDay × days, status:balance.',
  )
  print('Adverse: compact 1 plus ' + JSON.stringify(ADVERSE) + '; path as compact.')
  print(
    'Food home kg is independence() share; targets are nutrition().home and nutrition().overall. No-work days are days whose recorded work minutes did not rise.',
  )
  print(table(records))
  return records
}

if (import.meta.main) runCalibration(process.argv.slice(2))
