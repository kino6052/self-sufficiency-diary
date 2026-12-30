import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, put, stock, weather } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'

function glut(options = {}) {
  const s = begin('home', 'Lublin-18', { groceries: 0, ...options })
  put(s, 'tomato', 9, 'home', 'T1')
  return s
}

test('one batch saves only the surplus, preserving weight, source, capacity and tonight’s heat', () => {
  const s = glut({ storage: 9, jarPrice: 3, jarMin: 50, jarFuel: 2 })
  const bought = step(s, 'jars')
  assert.equal(bought.cash, s.cash - 12)
  assert.equal(bought.left, s.left - weather(s).trip)
  const next = step(bought, 'preserve')
  assert.equal(next.jars, 0)
  assert.equal(next.left, bought.left - 50)
  assert.equal(next.fuel, bought.fuel - 2)
  assert.equal(stock(next), 9)
  assert.equal(next.food.find((f) => f.release !== undefined).lot, 'T1')
  assert.equal(next.totals.home, 0)
  assert.throws(() => step(next, 'preserve'))
  bought.fuel = weather(bought).heat + 1
  assert.throws(() => step(bought, 'preserve'))
  const later = run(next, Array(6).fill('end'))
  assert.equal(later.totals.spoiled, 0)
  assert.equal(later.totals.home, 6)
  assert.equal(later.totals.fromJars, 1)
  assert.equal(later.jars, 1)
  assert.equal(later.coverage.days.at(-1).food, 1)
})
test('a full shelf still expires and returns empty jars without meal credit', () => {
  const s = glut({ jars: 4, jarDays: 6 })
  const end = run(s, ['preserve', ...Array(6).fill('end')])
  assert.equal(end.totals.spoiled, 3)
  assert.equal(end.jars, 4)
  assert.equal(end.totals.fromJars, 1)
})
test('no jars without a shop, no preserving purchases or food we can finish fresh', () => {
  assert.throws(() => step(glut({ shop: false }), 'jars'))
  assert.throws(() => step(glut({ cash: 0 }), 'jars'))
  assert.throws(() => step(glut({ jars: 4, people: 2 }), 'preserve'))
  const s = glut({ jars: 4 })
  s.food[0].source = 'shop'
  assert.throws(() => step(s, 'preserve'))
})
test('matching harvests reach March with different waste and winter meals, replayable from a save', () => {
  const save = fresh('home', 'Lublin-18')
  const s = restore(save)
  const report = step(s, 'preserves:compare')
  assert.deepEqual({ ...report, log: s.log, last: s.last }, s)
  const a = step(s, 'preserves:fresh')
  const b = step(s, 'preserves:keep')
  for (const end of [a, b]) {
    assert.equal(weather(end).month, 2)
    assert.equal(end.day, 318)
    assert.ok(report.last.includes(end.last))
    assert.equal(end.totals.short + end.totals.cold, 0)
  }
  assert.equal(a.totals.harvest, b.totals.harvest)
  assert.ok(a.totals.spoiled > b.totals.spoiled)
  assert.ok(b.totals.home > a.totals.home)
  assert.ok(b.seasons.at(-1).stats.fromJars > 0)
  assert.deepEqual(restore({ ...save, path: ['preserves:keep'] }), b)
})
test('new readers save surplus, older diaries keep their original policy and can opt in', () => {
  const save = fresh('home', 'Lublin-18', { weeklyMeals: false })
  save.path = Array(150).fill('book:goalDay')
  const current = restore(save)
  assert.equal(current.totals.preserved, 4)
  assert.equal(current.totals.fromJars, 0)
  delete save.config.preserveSurplus
  const original = restore(save)
  assert.equal(original.totals.preserved, 0)
  assert.equal(original.totals.spoiled, 4)
  assert.equal(step(original, 'preserves:on').preserving, true)
  assert.match(step(current, 'status:house').last, /4 kg in jars/)
})

test('food balances and reusable jars survive a second harvest', () => {
  const s = glut({ jars: 4 })
  const first = run(s, ['preserve', ...Array(9).fill('end')])
  assert.equal(first.jars, 4)
  put(first, 'tomato', 9, 'home', 'T2')
  const next = step(first, 'preserve')
  assert.equal(next.jars, 0)
  assert.equal(next.totals.spent, 0)
  assert.equal(next.totals.preserved, 8)
  assert.equal(next.food.find((f) => f.release !== undefined).lot, 'T2')
  for (const seed of ['Lublin-18', 'Krasnik-9']) {
    const end = run(begin('home', seed), Array(730).fill('book:goalDay'))
    const t = end.totals
    assert.equal(
      end.cfg.groceries + t.harvest + t.bought + t.received,
      t.seed + t.meals + t.spoiled + t.gifts + stock(end),
    )
    assert.ok(t.fromJars <= t.home)
  }
})
test('reader leaves the grocery and bill reserve alone and skips an unaffordable batch', () => {
  const s = glut({ cash: 86 })
  const next = step(s, 'book:goalDay')
  assert.equal(next.totals.preserved, 0)
  assert.equal(next.totals.jarMinutes, 0)
  const busy = glut({ minutes: 30, jars: 4 })
  assert.throws(() => step(busy, 'preserve'))
})
