import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, put } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { independence } from '../src/simulation/independence.ts'
import { nutrition } from '../src/simulation/nutrition.ts'
const home = (edits = {}) => begin('home', 'Lublin-18', { groceries: 0, ...edits })
const week = Array(7).fill('end')
test('a local potato and bean diet cannot cover fat and vegetables', () => {
  const s = home()
  put(s, 'potato', 6, 'home', 'p')
  put(s, 'bean', 1, 'home', 'b')
  const end = run(s, week)
  const report = nutrition(end)
  assert.equal(end.totals.home, 7)
  assert.equal(report.local.vegetables, 0)
  assert.ok(report.local.fat < 0.1)
  assert.ok(independence(end).shares.food < 0.5)
  assert.match(step(end, 'status:meals').last, /Fat/)
})
test('a weekly crop mix can meet the four targets and buying it earns no local credit', () => {
  const s = home()
  const bought = run(s, ['basket', ...week])
  assert.equal(nutrition(bought).overall, 1)
  assert.equal(independence(bought).shares.food, 0)
  for (const [crop, kg] of Object.entries({
    potato: 1,
    bean: 2,
    sunflower: 1,
    carrot: 2,
    tomato: 1,
  }))
    put(s, crop, kg, 'home', crop)
  const local = run(s, week)
  assert.equal(independence(local).shares.food, 1)
  const later = run(local, week)
  assert.equal(independence(later).shares.food, 0.5)
})
test('sources stay separate even when two people share a meal and excess cannot carry into another week', () => {
  const s = home({ people: 2 })
  put(s, 'bean', 1, 'home', 'b')
  put(s, 'sunflower', 1, 'shop', 's')
  const meal = nutrition(step(s, 'end'))
  assert.ok(meal.local.fat < 0.1)
  assert.equal(meal.all.fat, 1)
  const mono = home()
  put(mono, 'sunflower', 7, 'home', 's')
  const first = run(mono, week)
  put(first, 'carrot', 7, 'home', 'c')
  const both = nutrition(run(first, week))
  assert.equal(both.local.vegetables, 0.5)
  assert.ok(both.local.fat < 0.55)
})
test('adjustable targets, missed meals and expiry of the rolling year', () => {
  const s = home({ dailyKcal: 4000 })
  put(s, 'bean', 1, 'home', 'b')
  const day = step(s, 'end')
  assert.equal(nutrition(day).local.energy, 3300 / 4000)
  assert.equal(nutrition(run(day, Array(365).fill('end'))).home, 0)
  assert.throws(() => home({ dailyFat: 0 }))
})
test('sunflower kernels can be grown from purchased stock and count only after eating', () => {
  const s = home({ soil: 2, cropDays: 30, rainChance: 100, fieldRisks: false })
  const ready = run(s, ['clear', 'seed:sunflower', 'plant:sunflower', ...Array(50).fill('end')])
  const lifted = step(ready, 'lift:0')
  assert.ok(lifted.totals.harvest > 0)
  assert.equal(nutrition(lifted).local.fat, 0)
  assert.ok(nutrition(step(lifted, 'end')).local.fat > 0)
})
test('a concentrated six day supply cannot conceal an entirely missed meal', () => {
  const s = home()
  for (const [crop, kg] of Object.entries({ sunflower: 2, bean: 1, carrot: 3 }))
    put(s, crop, kg, 'home', crop)
  const end = run(s, week)
  assert.equal(end.totals.short, 1)
  assert.equal(independence(end).shares.food, 6 / 7)
})
