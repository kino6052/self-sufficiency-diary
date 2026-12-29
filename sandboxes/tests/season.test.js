import { test } from 'node:test'
import assert from 'node:assert/strict'
import { season, seasons } from '../src/season/model.ts'

const early = ['near', 'small', 'buy', 'plant']
const good = [
  'inspect',
  'ridge',
  'small',
  'buy',
  'plant',
  'care',
  'water',
  'dig',
  'sort',
  'cellar',
  'save',
  'shop',
]
test('a hidden drainage problem can be found before committing a plot', () => {
  assert.deepEqual(season('wet', []).log, season('dry', []).log)
  assert.match(season('wet', ['inspect']).log.at(-1), /puddle/)
  assert.throws(() => season('wet', ['near', 'ridge']))
  const crop = (p) => season('wet', [...p, 'care', 'water', 'dig']).gross
  assert.ok(crop(early) < crop(['near', 'small', 'buy', 'wait']))
  assert.equal(crop(good.slice(1, 5)), crop(['near', 'small', 'buy', 'wait']))
})
test('limited summer hours force a choice on a large bed', () => {
  const path = ['near', 'large', 'buy', 'plant', 'care']
  assert.ok(season('dry', path).actions.find((a) => a.id === 'water').blocked)
  assert.throws(() => season('dry', [...path, 'water']))
  assert.ok(
    season('dry', [...early, 'care', 'water', 'dig']).gross >
      season('dry', [...early, 'care', 'skip', 'dig']).gross,
  )
})
test('gross weight balances with losses, seed and kitchen stock', () => {
  for (const site of Object.keys(seasons)) {
    const p = season(site, good)
    assert.equal(p.gross, p.loss + p.reserved + p.food)
    assert.equal(p.food + p.bought + p.traded, 24 + p.surplus)
    assert.equal(p.cash, 8 + p.bought * 3)
    assert.equal(p.reserved, 1)
    assert.equal(p.actions.length, 0)
    assert.deepEqual(p, season(site, JSON.parse(JSON.stringify(good))))
  }
})
test('a disappointing harvest allows a timed exchange before buying the remaining gap', () => {
  const path = [...early, 'rest', 'skip', 'dig', 'quick', 'shed', 'eat']
  const p = season('poor', [...path, 'shop'])
  const q = season('poor', [...path, 'trade'])
  assert.equal(q.traded, 6)
  assert.equal(q.cash, p.cash - 18)
  assert.equal(q.minutes, p.minutes + 90)
  assert.ok(q.bought > 0)
})

test('all reachable harvests balance and each unfinished phase has an action', () => {
  let ends = 0
  function walk(site, path) {
    const p = season(site, path)
    if (p.actions.length === 0) {
      assert.ok(p.summary.length)
      assert.equal(p.gross, p.loss + p.reserved + p.food)
      assert.equal(p.food + p.bought + p.traded, 24 + p.surplus)
      assert.ok(
        [p.food, p.loss, p.reserved, p.cash, p.bought, p.traded, p.left].every((n) => n >= 0),
      )
      ends++
      return
    }
    const choices = p.actions.filter((a) => !a.blocked)
    assert.ok(choices.length)
    for (const a of choices) walk(site, [...path, a.id])
  }
  for (const id of Object.keys(seasons)) walk(id, [])
  assert.ok(ends > 0)
})
