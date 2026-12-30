import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, put, weather } from '../src/simulation/state.ts'
import { run, step } from '../src/simulation/engine.ts'
import { independence } from '../src/simulation/independence.ts'
import { fresh, restore } from '../src/simulation/saves.ts'

const home = (edits = {}) =>
  begin('home', 'Lublin-18', {
    groceries: 0,
    water: 0,
    fuel: 0,
    rainChance: 0,
    outage: 0,
    signalLoss: 0,
    ...edits,
  })
test('scores only completed days, excludes unused heat and counts actual on-site supply', () => {
  const s = home()
  assert.equal(independence(s).score, null)
  assert.equal(weather(s).heat, 0)
  put(s, 'potato', 1, 'home', 'mine')
  const full = run(s, ['pump', 'end'])
  const i = independence(full)
  assert.equal(i.shares.food, (770 / 2000 + 20 / 50 + 1 / 70) / 4)
  assert.equal(i.shares.water, 1)
  assert.equal(i.shares.heat, null)
  assert.equal(i.shares.power, 0)
  assert.equal(i.score, 40)
  assert.equal(independence(step(home(), 'end')).score, 0)
})
test('grid charging, initial stock and earnings are external, only consumed solar counts', () => {
  const s = home({ water: 50, groceries: 1, charge: 0, solar: 100 })
  const day = run(s, ['pump', 'end'])
  const i = independence(day)
  assert.equal(i.shares.food, 0)
  assert.equal(i.shares.water, 0.5)
  assert.equal(i.shares.power, 1)
  const off = home({ grid: false, solar: 100, charge: 0 })
  const charged = step(off, 'end')
  assert.equal(independence(charged).shares.power, null)
  assert.equal(independence(run(charged, ['pump', 'end'])).shares.power, 1)
  assert.equal(independence(run(home({ grid: false }), ['pump', 'end'])).shares.power, 0)
})
test('short heat, meals and water cannot improve the score, and purchases do not cancel against pay', () => {
  const s = home({ people: 2, water: 1 })
  s.day = 270
  assert.ok(weather(s).heat > 0)
  put(s, 'bean', 1, 'home', 'mine')
  const result = run(s, ['work', 'part', 'end'])
  const i = independence(result)
  assert.equal(i.shares.food, (3300 / 4000 + 1 + 10 / 140) / 4)
  assert.equal(i.shares.heat, 0)
  assert.equal(i.shares.water, 0)
  assert.equal(i.cash, s.cfg.partPrice)
})
test('index covers only the last 365 nights and survives replay', () => {
  const save = fresh('home', 'Lublin-18', { water: 0, rainChance: 0, outage: 0 })
  save.path = ['pump', 'end', ...Array(365).fill('end')]
  const s = restore(save)
  assert.equal(independence(s).days, 365)
  assert.equal(independence(s).shares.power, null)
  assert.match(step(s, 'status:progress').last, /Self-sufficiency/)
})
test('goal-led reading improves measured coverage over the original policy without shortages', () => {
  const base = home({
    groceries: 14,
    water: 60,
    fuel: 50,
    rainChance: 38,
    outage: 6,
    signalLoss: 8,
  })
  const old = run(base, Array(365).fill('book:day'))
  const updated = run(base, Array(365).fill('book:goalDay'))
  assert.ok(independence(updated).score > independence(old).score)
  assert.ok(updated.totals.home > old.totals.home)
  assert.equal(updated.totals.short + updated.totals.thirst + updated.totals.cold, 0)
  assert.equal(updated.totals.received, 0)
  assert.equal(updated.arrears, 0)
})

test('harvest, exchanges and opening fuel cannot be credited as consumption from home', () => {
  const s = home({ fuel: 10 })
  s.day = 270
  put(s, 'bean', 1, 'gift', 'exchange')
  put(s, 'potato', 12, 'home', 'unused')
  s.food.reverse()
  const bought = step(s, 'end')
  assert.equal(independence(bought).shares.food, 0)
  assert.equal(independence(bought).shares.heat, 0)
  const mixed = run(s, ['wood', 'end'])
  assert.ok(Math.abs(independence(mixed).shares.heat - 2 / 12) < 1e-9)
})
test('a single daily solar budget is shared between uses and charging', () => {
  const s = home({ solar: 50, charge: 0, capacity: 200, pumpWh: 100 })
  const result = run(s, ['pump', 'pump', 'end'])
  assert.equal(independence(result).shares.power, 0.25)
  assert.equal(result.coverage.local.charge, 0)
  assert.equal(result.totals.grid, 350)
})
test('the automatic reading path and annual index survive an offline save', () => {
  const save = fresh('home', 'Lublin-18')
  save.path = Array(18).fill('book:goal')
  const s = restore(save)
  assert.deepEqual(independence(s), independence(restore(JSON.parse(JSON.stringify(save)))))
  assert.ok(s.panel)
  assert.ok(s.beds.length > s.cfg.bedCount)
})
