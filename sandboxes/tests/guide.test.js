import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lessons, paths, games, sources } from '../../shared/guide/content.ts'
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

import { chapters } from '../../shared/guide/content.ts'
import { fieldStudies } from '../../shared/guide/studies.ts'
import { labs } from '../src/labs/catalog.ts'

test('every chapter teaches a distinct skill with a question, practice and an explicit modeling gap', () => {
  assert.equal(fieldStudies.length, chapters.length)
  for (const [i, [start]] of chapters.entries()) {
    const study = fieldStudies.find((s) => s.chapter === i + 1)
    assert.ok(study)
    assert.ok(
      study.pages.length &&
        study.pages.every((p) => p >= start && p < (chapters[i + 1]?.[0] ?? 267)),
    )
    assert.ok(lessons.some((l) => l.id === study.id))
    assert.ok(study.assumption && study.skill && study.future && study.prompt && study.practice)
    assert.ok(study.requires.every((id) => lessons.some((l) => l.id === id)))
    if (study.game === 'sandboxes') assert.ok(labs.some((l) => l.id === study.lab))
    assert.ok(search(study.skill).some((l) => l.id === study.id))
  }
})

import { studyOrder } from '../src/guide/model.ts'
test('study order expands prerequisites once, without importing related topics', () => {
  assert.deepEqual(studyOrder('kitchen'), ['survey', 'routes'])
  assert.deepEqual(studyOrder('flock'), ['priority', 'cash'])
  assert.ok(!studyOrder('flock').includes('bees'))
})
test('planning examples preserve units and expose invalid inventory', () => {
  assert.equal(calculate('routes', [3, 2, 7]), 42)
  assert.equal(calculate('barrel', [20, 16, 12]), 8)
  assert.equal(calculate('barrel', [20, 22, 1]), null)
  assert.equal(calculate('preserve', [30, 6, 12, 5]), 7)
  assert.equal(calculate('preserve', [20, 6, 12, 5]), null)
  assert.equal(calculate('reach', [100, 50, 0]), 50)
})
