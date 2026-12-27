import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lessons, paths, games, sources } from '../src/guide/content.ts'
import { search, calculate, answered } from '../src/guide/model.ts'

test('every lesson has a unique link, valid practice, references and a connected path', () => {
  const ids = lessons.map((l) => l.id)
  assert.equal(ids.length, new Set(ids).size)
  const ordered = Object.values(paths).flat()
  assert.deepEqual(new Set(ordered), new Set(ids))
  for (const l of lessons) {
    assert.ok(games[l.game])
    for (const id of l.related) assert.ok(ids.includes(id) && id !== l.id)
    for (const id of l.refs) assert.match(sources[id][1], /^https:/)
    assert.ok(l.steps.length >= 3 && l.related.length >= 2)
    assert.equal(l.answers.filter((_, i) => answered(l, i)).length, 1)
  }
})
test('search includes lesson bodies and works with filters and accents', () => {
  assert.ok(search('lublin').some((l) => l.id === 'soil'))
  assert.ok(search('zloty').length)
  assert.ok(search('  potato    gifts  ').some((l) => l.id === 'usage'))
  assert.deepEqual(search('never_a_topic'), [])
  for (const facet of ['need', 'system', 'project']) {
    const l = lessons[0]
    assert.ok(search('', facet, l[facet]).every((r) => r[facet] === l[facet]))
  }
})
test('the worked calculations use units, reject missing values and catch impossible stock', () => {
  assert.equal(calculate('usage', [2, 8, 2, 1, 1]), 6)
  assert.equal(calculate('usage', [0, 2, 3, 0, 0]), null)
  assert.equal(calculate('bed', [120, 60, 2.5, 15]), 94.875)
  assert.equal(calculate('bed', [10, 60, 5, 15]), null)
  assert.equal(calculate('bed', [120]), null)
})

import { routesFor, validate, topics } from '../src/guide/model.ts'
test('shared lesson routes, prerequisites and book references stay independent', () => {
  validate()
  const routes = routesFor('storage')
  assert.ok(routes.length >= 2)
  assert.ok(routes.every((route) => route[0] === 'root' && route.every((id) => topics[id])))
  assert.ok(!routes.flat().includes('usage'))
})

test('all planning tools keep shortages and zero denominators distinct', () => {
  assert.equal(calculate('cash', [320, 0, 410]), -90)
  assert.equal(calculate('power', [35, 3]), 105)
  assert.equal(calculate('yield', [36, 1.5]), 24)
  assert.equal(calculate('yield', [36, 0]), null)
  assert.equal(calculate('usage', [2, NaN, 0, 0, 0]), null)
})
