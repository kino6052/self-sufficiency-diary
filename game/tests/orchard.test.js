import { fruitPlan } from '../src/simulation/orchard.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, stock } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { land } from '../src/simulation/ogorod.ts'
import { compactGarden } from '../src/simulation/growingPlan.ts'
const start = (edits = {}) =>
  begin('home', 'Lublin-18', { ...compactGarden(1), orchard: true, ...edits })
test('perennial plants reserve free land once and cost time and money', () => {
  const s = start(),
    a = step(s, 'fruit:plant:apple')
  assert.equal(land(a).remaining, land(s).remaining - s.cfg.appleArea)
  assert.equal(a.cash, s.cash - s.cfg.appleCost)
  assert.ok(a.field.today > 0)
  assert.equal(stock(a), stock(s))
  assert.throws(() => step(a, 'fruit:plant:apple'))
  assert.throws(() => step(start({ propertyM2: 1070 }), 'fruit:plant:apple'))
  assert.throws(() => step(a, 'fruit:pick:apple'))
})
test('autopilot maintains the same plants for three seasons and eats both harvests', () => {
  const s = run(start({ ...fruitPlan(1), gardenHours: 20 }), Array(365).fill('book:goalDay'))
  assert.equal(s.fruit.apple.eaten + s.fruit.berry.eaten, 0)
  const a = run(s, Array(365).fill('book:goalDay'))
  assert.ok(a.fruit.berry.eaten > 0)
  assert.equal(a.fruit.apple.eaten, 0)
  const b = run(a, Array(365).fill('book:goalDay'))
  assert.ok(b.fruit.apple.eaten > 0)
  assert.equal(b.fruit.apple.planted, s.fruit.apple.planted)
  assert.ok(b.fruit.apple.pruned > s.fruit.apple.planted)
  assert.equal(b.totals.short, 0)
  assert.equal(land(b).remaining, 898)
  assert.equal(b.fruit.apple.lost + b.fruit.berry.lost, 0)
  assert.match(step(b, 'status:orchard').last, /servings/)
})
test('summer dryness and skipped pruning reduce the crop, and trips waste fruit', () => {
  function july(rainChance, pruned) {
    const s = start({ rainChance, cash: 2000 })
    s.day = 365
    Object.assign(s.fruit.berry, { planted: 2026, pruned })
    return run(s, Array(76).fill('end'))
  }
  const a = july(100, 2027)
  assert.ok(a.fruit.berry.ripe > july(0, 2027).fruit.berry.ripe)
  assert.ok(a.fruit.berry.ripe > july(100, 0).fruit.berry.ripe)
  const picked = step(a, 'fruit:pick:berry')
  assert.equal(picked.fruit.berry.eaten, 0)
  const away = step(picked, 'away:go:7')
  assert.equal(away.fruit.berry.eaten, 0)
  assert.equal(away.fruit.berry.lost, picked.fruit.bowl.left)
  const home = step(picked, 'end')
  assert.equal(home.fruit.berry.eaten, 1)
  assert.equal(home.coverage.days.at(-1).localNutrition.energy, 100)
  const late = run(a, Array(32).fill('end'))
  assert.equal(late.fruit.berry.lost, a.fruit.berry.ripe)
  assert.equal(late.fruit.berry.ripe, 0)
})
