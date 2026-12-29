import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assistant, archive } from '../src/study/model.ts'

test('installing is different from testing, and maintenance competes with time off', () => {
  const p = assistant('signal', ['download', 'next'])
  assert.ok(p.actions.find((a) => a.id === 'local').blocked)
  assert.equal(p.rest, 60)
  const q = assistant('signal', ['download', 'test', 'next', 'local', 'pack', 'next'])
  assert.equal(q.jobs, 1)
  assert.equal(q.spent, 0)
  assert.equal(q.rest, 55)
  assert.throws(() => assistant('signal', ['next', 'cloud']))
})
test('a power cut blocks both models but a paper method still works', () => {
  const path = ['download', 'test', 'next', 'next']
  assert.throws(() => assistant('power', [...path, 'local']))
  const p = assistant('power', ['paper', 'next', 'next', 'sheet', 'pack'])
  assert.equal(p.jobs, 1)
  assert.match(p.log.join(' '), /bags/)
})
test('a snapshot saves enough time to finish the order after a failed update', () => {
  const start = ['download', 'test']
  const p = assistant('update', [...start, 'next', 'next', 'repair', 'local'])
  assert.ok(p.actions.find((a) => a.id === 'pack').blocked)
  const q = assistant('update', [...start, 'backup', 'next', 'next', 'restore', 'local', 'pack'])
  assert.equal(q.jobs, 1)
})
test('the whole week can be worked by hand or through paid cloud access', () => {
  for (const method of ['manual', 'cloud']) {
    const path = ['next', ...Array(4).fill([method, 'pack', 'next']).flat()]
    const p = assistant('steady', path)
    assert.equal(p.jobs, 4)
    assert.equal(p.spent, method === 'cloud' ? 24 : 0)
    assert.deepEqual(p.actions, [])
    assert.throws(() => assistant('steady', [...path, 'next']))
  }
})
test('filing a record changes neither an old answer nor the search index', () => {
  const p = archive('detour', ['measure', 'file'])
  assert.equal(p.answer, 15)
  assert.equal(archive('detour', ['measure', 'file', 'ask']).answer, 15)
  assert.equal(archive('detour', ['measure', 'file', 'index']).answer, 15)
  assert.throws(() => archive('detour', ['index']))
})
test('the route, source and date matter even when an old length works', () => {
  for (const [site, length] of Object.entries({ detour: 25, near: 10, same: 15 })) {
    const path = ['source', 'measure', 'file', 'index', 'ask']
    const p = archive(site, path)
    assert.equal(p.answer, length)
    assert.equal(p.left, 0)
    const q = archive(site, [...path, 'buy' + length])
    assert.equal(q.short, 0)
    assert.equal(q.extra, 0)
    assert.deepEqual(q.actions, [])
    assert.deepEqual(q, archive(site, JSON.parse(JSON.stringify([...path, 'buy' + length]))))
  }
  assert.equal(archive('detour', ['buy15']).short, 10)
  assert.equal(archive('near', ['buy15']).extra, 5)
  assert.throws(() => archive('near', ['ask', 'ask', 'ask', 'ask', 'ask', 'measure']))
})

test('a dated diary entry stays private until linked to the garden library', () => {
  const path = ['measure', 'journal', 'ask']
  const p = archive('near', path)
  assert.equal(p.answer, 15)
  assert.match(p.facts.join(' '), /Private/)
  assert.throws(() => archive('near', [...path, 'index']))
  assert.equal(archive('near', [...path, 'file', 'index', 'ask']).answer, 10)
})

import { morning, outages } from '../src/study/morning.ts'
test('one missing service can block two routines while another still works', () => {
  assert.deepEqual(morning('grid', ['test']).lost, ['Water trays', 'Read plan'])
  assert.deepEqual(morning('signal', ['test']).lost, ['Read plan', 'Contact Ania'])
  assert.deepEqual(morning('pump', ['test']).lost, ['Water trays'])
})
test('the same outage repeats after preparation and the earlier result survives', () => {
  for (const site of Object.keys(outages)) {
    const p = morning(site, ['test', 'can', 'copy', 'visit', 'repeat'])
    assert.deepEqual(p.lost, [])
    assert.deepEqual(p.before, morning(site, ['test']).lost)
    assert.deepEqual(p.actions, [])
    assert.match(p.summary.join(' '), /one morning/)
  }
})
test('tracing a dependency reveals the route without repairing it', () => {
  const p = morning('grid', ['water', 'plan', 'test'])
  assert.equal(p.lost.length, 2)
  assert.match(p.facts.join(' '), /pump/)
  assert.throws(() => morning('grid', ['water', 'water']))
  assert.throws(() => morning('grid', ['water', 'plan', 'phone', 'can', 'visit']))
  assert.throws(() => morning('grid', ['repeat']))
})
