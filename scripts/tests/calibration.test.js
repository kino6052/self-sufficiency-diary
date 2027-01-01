import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../../game/src/simulation/state.ts'
import { UI, compactUI, scenarios, capture } from '../calibrate.js'

test('calibration records the UI switches rather than bare begin() defaults', () => {
  const ui = begin('home', 'Lublin-17', UI)
  const bare = begin('home', 'Lublin-17')
  assert.equal(ui.cfg.seasonChance, 40)
  assert.equal(ui.cfg.microgreens, true)
  assert.equal(ui.cfg.autoProjects, true)
  assert.equal(ui.cfg.upkeep, true)
  assert.equal(bare.cfg.seasonChance, 0)
  assert.equal(bare.cfg.microgreens, false)
  assert.equal(bare.cfg.autoProjects, false)
  assert.equal(bare.cfg.upkeep, false)
  const compact = compactUI(2)
  assert.equal(compact.people, 2)
  assert.equal(compact.gardenHours, 20)
  assert.equal(compact.wellCase, 0)
  assert.equal(compact.smartGarden, false)
})

test('the calibration set covers both seeds, compact plans, the adverse case and ten years', () => {
  const list = scenarios()
  const seeds = new Set(list.map((s) => s.seed))
  assert.deepEqual([...seeds].sort(), ['Lublin-17', 'Lublin-18'])
  assert.ok(list.some((s) => s.name === 'compact 1' && s.days === 1095))
  assert.ok(list.some((s) => s.name === 'compact 2' && s.days === 1095))
  const adverse = list.find((s) => s.name === 'adverse 1 y')
  assert.equal(adverse.settings.minutes, 150)
  assert.equal(adverse.settings.wellCase, 3)
  assert.equal(adverse.settings.boreChance, 0)
  assert.equal(adverse.settings.outage, 60)
  assert.equal(adverse.settings.signalLoss, 75)
  assert.ok(list.some((s) => s.name === 'year 10' && s.days === 3650))
  assert.ok(list.some((s) => s.name === 'arrival 14 d' && s.seed === 'Lublin-17'))
})

test('a captured run records its horizon, path and required metrics deterministically', () => {
  const scenario = scenarios()[0]
  const a = capture(scenario)
  const b = capture(scenario)
  assert.equal(a.horizon, 14)
  assert.equal(a.path.filter((id) => id === 'book:goalDay').length, 14)
  assert.deepEqual(a.metrics, b.metrics)
  for (const key of [
    'foodHomeKg',
    'foodHomeTarget',
    'foodAllTarget',
    'water',
    'power',
    'coldNights',
    'bills',
    'arrears',
    'repairSpend',
    'peakGardenHours',
    'leisureHours',
    'quietDays',
    'stress',
    'highStressDays',
    'maxStress',
    'tolerance',
    'noWorkDays',
  ])
    assert.ok(Number.isFinite(a.metrics[key]), key)
})
