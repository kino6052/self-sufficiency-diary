import assert from 'node:assert/strict'
import { UI, compactUI, homeMassShare, scenarios } from './calibrate.js'
import { run } from '../game/src/simulation/engine.ts'
import { begin } from '../game/src/simulation/state.ts'
import { nutrition } from '../game/src/simulation/nutrition.ts'
import { independence } from '../game/src/simulation/independence.ts'
import { peakWeek, weekCheck } from '../game/src/simulation/helper.ts'
import { land } from '../game/src/simulation/ogorod.ts'
const baseline = process.argv.includes('--baseline')
const config = baseline ? { ...UI, exploreRows: false, growTrial: false, backupGrosz: 0 } : UI
const decade = process.argv.includes('--decade')
const pct = (x) => (x === null ? '-' : Math.round(100 * x))
const hours = (m) => Math.round(m / 6) / 10
function compare(seed, plan, settings, days = [14, 365, 1095]) {
  const start = begin('home', seed, settings)
  let s = start
  if (days.length > 1) {
    const pages = run(start, Array(45).fill('book:goal'))
    const daily = run(start, Array(pages.day).fill('book:goalDay'))
    for (const key of ['cash', 'totals', 'food', 'coverage', 'plot', 'mind'])
      assert.deepEqual(pages[key], daily[key], plan + ' ' + key)
    console.error(seed, plan, '45 pages match', daily.day, 'days')
  }
  for (const day of days) {
    s = run(s, Array(day - s.day).fill('book:goalDay'))
    const f = nutrition(s),
      a = independence(s).shares,
      t = s.totals,
      w = weekCheck(s, start.totals, 365)
    console.log(
      seed,
      plan,
      day,
      ...[homeMassShare(s), f.home, f.overall, a.water, a.heat, a.power].map(pct),
      s.beds.length,
      land(s).field,
      ...[peakWeek(s.field.minutes), w.diarist, w.helper, w.combined].map(hours),
      s.mind.highDays,
      s.mind.quietDays,
      s.arrears,
      t.billed,
      t.cold,
      t.short,
      t.thirst,
      t.backupNights,
      t.bought,
      t.spoiled,
      t.dirty,
      s.cash,
    )
  }
}
console.log(
  'seed plan day kg% home% all% water% heat% power% beds rowsM2 gardenH diaristH helperH combinedH high quiet arrears billed cold short thirst backup bought spoiled dirty cash',
)
if (decade) {
  for (const seed of ['Lublin-18', 'Lublin-17', 'Lublin-19']) {
    compare(
      seed,
      'arrival',
      config,
      Array.from({ length: 10 }, (_, i) => 365 * (i + 1)),
    )
  }
} else
  for (const seed of ['Lublin-18', 'Lublin-17']) {
    compare(seed, 'arrival', config)
    compare(seed, 'compact', compactUI())
  }
if (!baseline && !decade) {
  for (const [name, c] of [
    ['two', compactUI(2)],
    ['help', { ...compactUI(2), helperDays: 7, helperMinutes: 60 }],
    ['small', { ...UI, trialArea: 75 }],
    ['large', { ...UI, trialArea: 450 }],
    ['fastWater', { ...UI, handWaterMin: 10 }],
    ['slowWater', { ...UI, handWaterMin: 40 }],
    ['adverse', scenarios().find((x) => x.name.startsWith('adverse')).settings],
  ])
    compare('Lublin-18', name, c, [1095])
  compare('Lublin-19', 'arrival', UI, [1095])
}
