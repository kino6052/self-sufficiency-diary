import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, stock } from '../src/simulation/state.ts'
import { step } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { basket } from '../src/simulation/variety.ts'
test('preview costs no time and checks commitments', () => {
  const s = begin()
  s.promise = 3
  const a = step(s, 'away:check:7')
  assert.equal(a.day, 0)
  assert.equal(a.cash, s.cash)
  assert.match(a.last, /promise/i)
  assert.throws(() => step(begin('home', 'a', { cash: 0 }), 'away:go:7'))
  assert.throws(() => step(s, 'away:go:30'))
})
test('two weeks away buy meals, conserve household supplies and replay as one entry', () => {
  const save = fresh('home', 'a', { people: 2, cash: 1500, rainChance: 0 })
  const s = restore(save)
  save.path = ['away:go:14']
  const a = restore(save)
  assert.equal(a.day, 14)
  assert.equal(a.log.length, s.log.length + 1)
  assert.equal(a.water, s.water)
  assert.equal(stock(a), stock(s))
  assert.equal(a.totals.spent, 2 * basket(s.cfg, true).cost)
  assert.equal(a.totals.shopMeals, 28)
  assert.equal(a.totals.short + a.totals.thirst, 0)
  assert.equal(a.coverage.days.length, 14)
  assert.equal(a.totals.work, 0)
  assert.deepEqual(a, restore(JSON.parse(JSON.stringify(save))))
})
test('unattended crops, obligations, valve and pantry keep running', () => {
  const s = begin('home', 'a', {
    cash: 1500,
    rainChance: 0,
    grid: true,
    outage: 0,
    water: 100,
    tank: 100,
  })
  s.food[0].expires = 3
  s.promise = 2
  s.valve = 3
  Object.assign(s.beds[0], { crop: 'potato', wet: 0, days: 100, planted: 0 })
  const a = step(s, 'away:go:7')
  assert.equal(a.totals.missed, 1)
  assert.ok(a.totals.irrigated > 0)
  assert.equal(a.totals.spoiled, 14)
  assert.match(a.last, /14 kg/)
  assert.match(a.last, /First/)
})
test('the check distinguishes upcoming harvests from losses during a trip', () => {
  const s = begin()
  Object.assign(s.beds[0], { crop: 'potato', planted: -99, days: 100, growth: 95 })
  const preview = step(s, 'away:check:7')
  assert.match(preview.last, /Due to ripen · 1/)
  const back = step(preview, 'away:go:7')
  assert.match(back.last, /1 ready to pick/)
  assert.equal(back.totals.fieldLoss, 0)
  const late = step(back, 'away:go:14')
  assert.ok(late.totals.fieldLoss > 0)
  assert.equal(late.beds[0].ready, false)
})
