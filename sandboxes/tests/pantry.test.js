import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generate, configure } from '../../shared/world/generate.ts'
import { winter, pantry, plan } from '../src/world/pantry.ts'
const w = generate('Lublin-17')
const week = ['process', 'give', 'next', 'next', 'next', 'next', 'eat', ...Array(3).fill('next')]
test('Sunday passes only stored fruit with all earlier costs, even when empty', () => {
  for (const path of [week, Array(7).fill('next')]) {
    const sun = winter(w, 'kitchen', path)
    const oct = winter(w, 'kitchen', [...path, 'winter'])
    assert.equal(oct.stock, sun.stored)
    assert.equal(oct.minutes, sun.minutes)
    assert.equal(oct.spent, sun.spent)
    assert.equal(oct.stock, path === week ? 5 : 0)
  }
  assert.throws(() => winter(w, 'kitchen', ['winter']))
  const orchard = ['split', ...Array(4).fill('pick'), 'kitchen', ...week, 'winter']
  const oct = winter(w, 'orchard', orchard)
  assert.equal(oct.stock, 5)
  assert.equal(oct.spent, w.settings.treeCost * 2)
})
test('cash, time and inventory are separate constraints', () => {
  const c = { ...plan, opening: 0, budget: 0 }
  const poor = pantry(w, [], c)
  assert.ok(!poor.actions.some((a) => a.id === 'shop' || a.id === 'use'))
  assert.throws(() => pantry(w, ['shop'], c))
  assert.throws(() => pantry(w, ['shop'], { ...c, budget: 500, time: 1 }))
  const end = pantry(w, Array(5).fill('close'), c)
  assert.equal(end.missing, end.demand)
  assert.throws(() => pantry(w, [...Array(5).fill('close'), 'close'], c))
  assert.throws(() => pantry(w, [], { ...c, opening: -1 }))
})
test('100 villages balance the ledger across five months and replay after renaming', () => {
  const outcomes = new Set()
  for (let i = 0; i < 100; i++) {
    const world = generate('fruit ' + i)
    const path = []
    let p = pantry(world, path)
    while (!p.done) {
      assert.ok(p.stock >= 0 && p.cash >= 0 && p.left >= 0)
      path.push(p.actions[0].id)
      p = pantry(world, path)
    }
    assert.equal(p.used + p.stock + p.lost, plan.opening)
    assert.equal(p.used + p.bought + p.traded + p.missing, p.demand)
    assert.equal(p.cash + p.spent, plan.budget)
    assert.equal(
      p.minutes,
      p.history.reduce((s, a) => s + a.minutes, 0),
    )
    assert.deepEqual(
      p.rows,
      pantry(configure(world, { neighbour: 'Ada', grower: 'Ola' }), path).rows,
    )
    outcomes.add(JSON.stringify(p.rows))
  }
  assert.ok(outcomes.size > 50)
})
test('moving stock prevents a forecast loss and leaves the same price and demand', () => {
  const jan = ['close', 'close', 'close']
  const storm = pantry(w, jan)
  const exposed = pantry(w, [...jan, 'close'])
  const protectedLot = pantry(w, [...jan, 'move', 'close'])
  assert.equal(protectedLot.stock - exposed.stock, plan.loss)
  assert.equal(protectedLot.minutes - exposed.minutes, w.settings.checkMin)
  assert.equal(protectedLot.demand, exposed.demand)
  assert.equal(protectedLot.cash, exposed.cash)
  assert.throws(() => pantry(w, [...jan, 'move', 'move']))
  assert.equal(storm.stock, plan.opening)
})
test('swaps consume time once and shop purchases respect the remaining budget', () => {
  const c = { ...plan, opening: 0, budget: 8, time: 500 }
  const helped = pantry(w, ['trade'], c)
  assert.equal(helped.left, c.time - w.settings.helpMin)
  assert.throws(() => pantry(w, ['trade', 'trade'], c))
  const paid = pantry(w, ['trade', 'shop', 'close'], c)
  assert.equal(paid.rows[0].gap, 0)
  assert.equal(paid.bought, 1)
  assert.equal(paid.traded, 2)
  assert.equal(paid.stock, 0)
  assert.equal(paid.left, c.time)
  assert.ok(paid.cash < c.price)
})
