import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
const setup = {
  upkeep: true,
  autoProjects: true,
  microgreens: true,
  minutes: 600,
  cash: 6000,
  wellCase: 1,
  signalLoss: 0,
}
const days = (n) => Array(n).fill('book:goalDay')
test('the reader finishes prevention, power and garden projects and replays them', () => {
  const save = fresh('home', 'Lublin-18', setup)
  save.path = days(150)
  const s = restore(save)
  assert.ok(s.panel && s.home.toilet && s.home.screen)
  assert.ok(s.tech.passes > 0)
  assert.ok(s.tech.cuts >= 10)
  assert.equal(s.arrears + s.totals.short + s.totals.thirst, 0)
  assert.deepEqual(restore(save), s)
})
test('a budget household saves between shifts and completes a project', () => {
  const s = run(begin('home', 'Lublin-18', { ...setup, cash: 350 }), days(200))
  assert.ok(s.project.shifts > 0)
  assert.ok(s.project.shifts <= 29)
  assert.ok(s.home.toilet)
  assert.equal(s.arrears, 0)
})
test('an uneconomic toilet, redundant drip and risk-free fencing are skipped', () => {
  const s = run(
    begin('home', 'Lublin-18', {
      ...setup,
      truckCost: 1,
      handWaterMin: 1,
      intrusionRisk: 0,
      pestRisk: 0,
    }),
    days(100),
  )
  assert.equal(s.home.toilet || s.home.fence || s.home.screen, false)
  assert.equal(s.tech.runs, -1)
})
test('no project or repeat sowing takes the grocery and bill reserve', () => {
  const s = begin('home', 'Lublin-18', { ...setup, cash: 70, cell: false })
  s.tech.cuts = s.tech.trays = 1
  const a = step(s, 'book:goalDay')
  assert.equal(a.tech.trays, 1)
  assert.equal(a.project.completed, 0)
})
test('a failed treatment can trigger one affordable bore and a new lab check', () => {
  const s = run(
    begin('home', 'Lublin-18', { ...setup, wellCase: 3, boreChance: 100, boreCost: 400 }),
    days(90),
  )
  assert.equal(s.home.attempts, 1)
  assert.equal(s.home.result, 'clear')
})
test('a short day puts fuel and groceries ahead of an optional job', () => {
  const s = run(
    begin('home', 'Lublin-18', {
      ...setup,
      minutes: 150,
      cash: 400,
      seasonChance: 40,
      signalLoss: 6,
    }),
    days(365),
  )
  assert.equal(s.arrears + s.totals.short + s.totals.cold + s.totals.thirst, 0)
  assert.equal(s.project.shifts, 0)
})
test('resuming an older diary changes future turns only', () => {
  const save = fresh('home', 'Lublin-18', setup)
  delete save.config.autoProjects
  delete save.config.continuousGreens
  save.path = days(45)
  const old = restore(save)
  assert.equal(old.tech.cuts, 1)
  save.path.push('book:upgrade', ...days(60))
  const current = restore(save)
  assert.deepEqual(current.log.slice(0, old.log.length), old.log)
  assert.ok(current.tech.cuts >= 5)
  assert.ok(current.project.completed)
})
test('a requested spinach rack has repeated harvests and uses supplies', () => {
  const s = run(begin('home', 'Lublin-18', { ...setup, smartGarden: true }), days(120))
  assert.ok(s.tech.rack)
  assert.ok(s.tech.meals.reduce((n, x) => n + x, 0) > s.cfg.rackDays)
})
