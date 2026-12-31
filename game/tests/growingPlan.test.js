import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, put, stock } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { independence } from '../src/simulation/independence.ts'
import { variety } from '../src/simulation/variety.ts'
import { largeGarden } from '../src/simulation/growingPlan.ts'
import { nutrition } from '../src/simulation/nutrition.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
function pantry() {
  const s = begin('home', 'Lublin-18', { groceries: 0, outage: 0 })
  for (const [crop, kg] of Object.entries({ potato: 1, bean: 2, carrot: 3, sunflower: 1 }))
    put(s, crop, kg, 'home', crop)
  return s
}
test('seven portions consume the actual harvest once and earn credit only at meals', () => {
  const s = step(pantry(), 'portion')
  assert.equal(stock(s), 7)
  assert.equal(s.totals.home, 0)
  assert.throws(() => step(s, 'portion'))
  const week = run(s, Array(7).fill('end'))
  assert.equal(stock(week), 0)
  assert.equal(independence(week).shares.food, 1)
  assert.deepEqual(variety(week).eaten, { potato: 1, bean: 2, carrot: 3, tomato: 0, sunflower: 1 })
  assert.equal(week.totals.home, 7)
})
test('portions cannot launder purchased stock or renew expiry dates', () => {
  const s = pantry()
  s.food[0].source = 'shop'
  assert.throws(() => step(s, 'portion'))
  s.food[0].source = 'home'
  s.food[0].expires = 6
  assert.throws(() => step(s, 'portion'))
})
test('processing costs energy, labour and cash, retains mass and cannot repeat', () => {
  const s = pantry()
  assert.throws(() => step(s, 'dry'))
  s.shed = true
  const next = step(s, 'dry')
  assert.equal(stock(next), 7)
  assert.ok(next.cash < s.cash && next.left < s.left && next.totals.grid > 0)
  assert.ok(next.food.every((x) => x.crop === 'bean' || x.expires >= 365))
  assert.throws(() => step(next, 'dry'))
})

test('the large garden feeds one adult for the entire third year using standard nutrition targets', () => {
  const save = fresh('home', 'Lublin-18', largeGarden)
  save.path = ['status:growing', ...Array(365 * 3).fill('book:goalDay'), 'status:meals']
  const final = restore(save)
  const report = independence(final)
  assert.equal(report.days, 365)
  assert.equal(final.beds.length, 93)
  assert.equal(final.years[2].stats.bought, final.years[1].stats.bought)
  for (const key of ['dailyKcal', 'dailyFat', 'dailyProtein', 'dailyVeg'])
    assert.equal(final.cfg[key], begin().cfg[key])
  assert.equal(report.shares.food, 1)
  assert.deepEqual(nutrition(final).local, { energy: 1, protein: 1, fat: 1, vegetables: 1 })
  assert.equal(final.totals.short + final.totals.thirst + final.totals.cold, 0)
  assert.equal(final.totals.exchangeMeals, 0)
  assert.ok(final.homeDays >= 365 && report.cash > 0)
  const t = final.totals
  assert.equal(
    t.harvest + t.bought + final.cfg.groceries,
    t.meals + t.gifts + t.seed + t.spoiled + stock(final),
  )
  assert.equal(final.debug, false)
  assert.match(final.last, /Food · 100%/)
})
test('annual planning respects limited land and the report costs no time', () => {
  const initial = begin('home', 'Lublin-18', { annualGarden: true, plotLimit: 4 })
  const report = step(initial, 'status:growing')
  assert.match(report.last, /93 beds estimated, 2 marked, 4 allowed/)
  assert.equal(report.left, initial.left)
  const garden = run(report, Array(50).fill('book:goalDay'))
  assert.equal(garden.beds.length, 4)
  assert.ok(garden.totals.planted <= 4)
  assert.equal(garden.totals.home, 0)
})
