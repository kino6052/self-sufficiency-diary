import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, act, options, need, project, totals, crops, homes, run } from '../src/food/model.ts'

test('reconciling gifts, leftovers and losses changes the plan, not actual meals', () => {
  const p = begin('solo')
  assert.equal(need(p, 'potato'), 8)
  assert.equal(need(act(p, 'audit'), 'potato'), 6)
  assert.equal(project(p)[0].foods.potato.bought, 8)
  assert.equal(act(p, 'start').history[0].foods.potato.bought, 6)
})
test('an ample September harvest cannot feed the previous spring', () => {
  const p = run('solo', ['audit', '+potato', '+potato', '+potato', 'cellar'])
  const rows = project(p)
  assert.ok(totals(rows).harvest >= 72)
  assert.equal(rows[0].foods.potato.bought, 6)
  assert.equal(rows[6].foods.potato.bought, 0)
  assert.ok(rows[12].foods.potato.open > 0)
  assert.ok(totals(rows.slice(12)).bought < totals(rows.slice(0, 12)).bought)
})
test('preservation moves tomato surplus into later meals and records losses', () => {
  const p = run('solo', ['audit', '+tomato'])
  const a = project(p),
    b = project(act(p, 'preserve'))
  assert.ok(b[7].foods.tomato.used > a[7].foods.tomato.used)
  assert.ok(b[5].foods.tomato.lost > 0)
  assert.ok(totals(b).bought < totals(a).bought)
})

test('every crop balances every month for every household', () => {
  for (const home of Object.keys(homes)) {
    const p = run(home, [
      'audit',
      '+potato',
      '+potato',
      '+carrot',
      '+bean',
      '+tomato',
      'preserve',
      'cellar',
    ])
    const rows = project(p)
    for (const [i, row] of rows.entries())
      for (const c of crops) {
        const f = row.foods[c]
        assert.equal(f.open + f.harvest, f.lost + f.used + f.close)
        assert.equal(f.open, i ? rows[i - 1].foods[c].close : 0)
        assert.equal(f.used + f.bought, need(p, c))
        assert.ok(Object.values(f).every((v) => v >= 0))
      }
    assert.deepEqual(run(home, [...p.path, 'start', 'year', 'year']).history, rows)
  }
})

test('the same garden cannot exceed its area and the forecast survives a revision', () => {
  let p = run('solo', Array(8).fill('+bean'))
  assert.throws(() => act(p, '+potato'))
  const first = act(p, 'start')
  assert.throws(() => act(first, '-bean'))
  assert.equal(first.estimate.bought, totals(project(p).slice(0, 12)).bought)
  assert.notEqual(first.estimate.bought, totals(project(first).slice(0, 12)).bought)
  const revised = act(run('solo', [...first.path, 'year', 'year']), 'replan')
  assert.equal(revised.previous.bought, totals(project(first)).bought)
})
test('equal planting areas contribute different shares of energy and protein', () => {
  const beans = totals(project(run('solo', ['audit', '+bean'])))
  const roots = totals(project(run('solo', ['audit', '+carrot'])))
  assert.ok(beans.protein > roots.protein)
  assert.ok(beans.used < roots.used)
})

import { review } from '../src/food/model.ts'
test('the crop review separates shopping from losses and carries remaining stock', () => {
  const rows = project(run('solo', ['audit', '+potato', '+potato', '+potato', 'cellar']))
  assert.deepEqual(review(rows.slice(0, 12), 'potato'), {
    harvest: 84,
    used: 36,
    bought: 36,
    lost: 0,
    left: 48,
  })
  assert.equal(review(rows.slice(12), 'potato').lost, 30)
  assert.equal(review(rows.slice(12), 'bean').bought, 12)
})
