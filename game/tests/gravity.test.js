import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { run, step } from '../src/simulation/engine.ts'
function garden(cfg = {}) {
  const s = begin('home', 'Lublin-18', {
    cash: 2000,
    minutes: 600,
    water: 300,
    tank: 300,
    rainChance: 0,
    grid: false,
    charge: 0,
    solar: 0,
    fieldRisks: false,
    ...cfg,
  })
  for (const bed of s.beds)
    Object.assign(bed, { crop: 'potato', wet: 0, days: 110, planted: 0, weedDue: 130 })
  return s
}
const setup = ['gravity:fit', 'gravity:fill']
test('a finite reserve protects connected beds in a blackout and keeps house water separate', () => {
  const s = garden({ gravityBeds: 1 })
  const prep = run(s, setup)
  assert.equal(s.water, prep.water + prep.gravity.litres)
  assert.equal(s.cash - prep.cash, s.cfg.gravityPrice)
  assert.ok(prep.field.today > 0)
  const back = step(prep, 'away:go:14')
  assert.equal(back.water, prep.water)
  assert.equal(back.gravity.litres + back.totals.irrigated, prep.gravity.litres)
  assert.ok(back.beds[0].growth > back.beds[1].growth)
  assert.ok(back.last.includes('dry'))
  assert.equal(back.charge, 0)
})
test('clogging requires a manual flush, empty tanks cannot irrigate', () => {
  const s = run(garden({ gravityDoses: 1 }), [...setup, 'away:go:7'])
  assert.equal(s.totals.irrigated, s.cfg.bedWater)
  assert.match(s.last, /filter/i)
  const clean = step(s, 'gravity:flush')
  assert.ok(clean.gravity.litres < s.gravity.litres)
  assert.ok(step(clean, 'end').totals.irrigated > s.totals.irrigated)
  const low = run(garden({ gravityCapacity: 10 }), [...setup, 'away:go:7'])
  assert.equal(low.totals.irrigated, 10)
  assert.match(low.last, /empty/i)
  assert.throws(() => run(garden({ water: 0 }), setup))
})
test('mulching reduces demand in hot weather and uses compost', () => {
  const s = garden({ compost: 4 })
  s.day = 80
  s.read.push('mulch')
  const dry = run(s, [...setup, 'away:go:14'])
  const mulch = run(s, ['mulch:0', 'mulch:1', ...setup, 'away:go:14'])
  assert.equal(mulch.compost, 2)
  assert.ok(mulch.totals.irrigated < dry.totals.irrigated)
})
test('rain skips exposed beds and the powered valve cannot double-water a bed', () => {
  const s = garden({ rainChance: 100, grid: true, outage: 0 })
  s.beds[0].covered = true
  const back = run(s, [...setup, 'end'])
  assert.equal(back.totals.irrigated, s.cfg.bedWater)
  const one = garden({ grid: true, outage: 0, bedCount: 1 })
  one.valve = 4
  const a = run(one, [...setup, 'end'])
  assert.equal(a.valve, 4)
  assert.equal(a.totals.irrigated, one.cfg.bedWater)
})
