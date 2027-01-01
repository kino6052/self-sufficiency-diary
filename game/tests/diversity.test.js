import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, put, weather, stock } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { variety } from '../src/simulation/variety.ts'

test('variety counts meals, excluding gifts, losses and unfinished weeks', () => {
  const s = begin()
  s.food = []
  put(s, 'tomato', 1, 'home', 'gift')
  put(s, 'carrot', 2, 'shop', 'soon')
  s.food[0].expires = 1
  s.food[1].expires = 1
  put(s, 'potato', 7, 'opening', 'old')
  const week = run(s, ['gift', ...Array(7).fill('end')])
  const v = variety(week)
  assert.equal(v.weeks, 1)
  assert.equal(v.mixed, 0)
  assert.equal(v.eaten.tomato, 0)
  assert.equal(v.eaten.carrot, 1)
  assert.equal(v.eaten.potato, 6)
  assert.equal(variety(step(s, 'end')).weeks, 0)
})
test('one mixed trip charges household prices and requires room, shop and money', () => {
  const s = begin('home', 'Lublin-18', { people: 2, foodPrice: 5 })
  const next = step(s, 'basket')
  assert.equal(stock(next) - stock(s), 14)
  assert.equal(s.cash - next.cash, 136)
  assert.equal(s.left - next.left, weather(s).trip)
  assert.equal(next.totals.bought, 14)
  for (const options of [{ shop: false }, { cash: 0 }])
    assert.throws(() => step(begin('home', 'a', options), 'basket'))
  s.cfg.storage = stock(s) + 13
  assert.throws(() => step(s, 'basket'))
})
test('food rehearsal leaves today intact and yields two replayable years', () => {
  const save = fresh('home', 'Lublin-18', {
    // Keep this historical energy comparison independent of later stress rules.
    waitDays: 0,
    effortStress: false,
    preserveSurplus: false,
    fieldRisks: false,
    onlineGarden: false,
    backyard: false,
    restFirst: false,
  })
  const s = restore(save)
  const report = step(s, 'foodYear:compare')
  assert.match(report.last, /Local power · 61.6% vs 60.6%/)
  assert.deepEqual({ ...report, log: s.log, last: s.last }, s)
  const a = step(s, 'foodYear:staple')
  const b = step(s, 'foodYear:varied')
  for (const end of [a, b]) {
    assert.equal(end.day, 365)
    assert.ok(report.last.includes(end.last))
    assert.equal(end.totals.exchangeMeals, 0)
    assert.equal(step(end, 'end').day, 366)
  }
  assert.equal(weather(a).rain, weather(b).rain)
  assert.ok(variety(b).mixed > variety(a).mixed)
  assert.ok(variety(b).eaten.potato < variety(a).eaten.potato)
  assert.deepEqual(restore({ ...save, path: ['foodYear:varied'] }), b)
})
test('a change of plan applies today, falls back to affordable staples and can be reversed', () => {
  const s = begin('home', 'Lublin-18', { groceries: 0, cash: 21, pay: 0 })
  const mixed = step(s, 'foodYear:mix')
  assert.equal(mixed.left, s.left)
  assert.equal(mixed.day, 0)
  const next = step(mixed, 'book:goalDay')
  assert.equal(next.totals.shopMeals, 1)
  assert.equal(next.totals.exchangeMeals, 0)
  assert.equal(variety(next).eaten.potato, 1)
  assert.equal(step(next, 'foodYear:basic').varied, false)
  assert.match(step(next, 'status:meals').last, /Potatoes · 1 kg/)
})
test('variety uses complete weeks ending yesterday and drops the oldest day after a year', () => {
  const s = begin()
  const day = step(s, 'end').coverage.days[0]
  s.coverage.days = Array(365).fill(day)
  s.coverage.days[0] = { ...day, eaten: { potato: 0, bean: 1, tomato: 0, carrot: 0 } }
  s.coverage.days[1] = { ...day, eaten: { potato: 0, bean: 0, tomato: 1, carrot: 0 } }
  assert.equal(variety(s).mixed, 0)
  assert.equal(variety(s).weeks, 52)
  assert.equal(variety(step(s, 'end')).eaten.bean, 0)
})
