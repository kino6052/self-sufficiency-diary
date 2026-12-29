import { test } from 'node:test'
import assert from 'node:assert/strict'
import { learn, practice, automate } from '../src/study/water.ts'

test('a cached lesson works after reception drops, but it supplies no measurements', () => {
  const evening = learn('uneven', ['syllabus', 'cache', 'next', 'video'])
  assert.equal(evening.measured, false)
  assert.throws(() => learn('uneven', ['next', 'video']))
  assert.throws(() => learn('uneven', ['next', 'cache']))
  assert.ok(evening.actions.some((a) => a.id === 'pair'))
})
test('a first reading can hide a problem at the far end', () => {
  const path = ['next', 'single']
  assert.deepEqual(learn('even', path).facts, learn('uneven', path).facts)
  assert.equal(learn('uneven', [...path, 'keep']).correct, false)
  assert.equal(learn('even', [...path, 'keep']).correct, true)
  for (const [site, answer] of Object.entries({ even: 'keep', uneven: 'inspect', low: 'longer' })) {
    const p = learn(site, ['book', 'next', 'pair', answer])
    assert.ok(p.measured && p.correct)
    assert.equal(p.actions.length, 0)
  }
})
test('giving up an evening to reading can crowd out a field check', () => {
  const p = learn('low', ['cache', 'next', 'video', 'single'])
  assert.ok(p.actions.find((a) => a.id === 'pair').blocked)
  assert.throws(() => learn('low', ['cache', 'next', 'video', 'single', 'pair']))
})
test('a demonstration and an independent pour count separately', () => {
  const p = practice('steady', ['demo', 'pour4', 'pour4'])
  assert.equal(p.independent, 2)
  assert.equal(p.guided, 1)
  assert.equal(p.actions.length, 0)
  assert.throws(() => practice('steady', ['demo', 'demo', 'demo', 'demo']))
})
test('a successful timing fails after a change of flow and can be corrected', () => {
  const p = practice('slow', ['pour4', 'pour4', 'pour4'])
  assert.equal(p.misses, 1)
  assert.equal(p.independent, 2)
  assert.match(p.log.at(-1), /100 mL/)
  const q = practice('slow', ['pour4', 'pour4', 'pour4', 'pour8'])
  assert.equal(q.independent, 3)
  assert.equal(q.misses, 1)
  assert.equal(q.actions.length, 0)
  const r = practice('swap', ['sample', 'pour4', 'pour4', 'sample', 'pour5'])
  assert.equal(r.independent, 3)
  assert.ok(r.log.some((t) => t.includes('80 mL')))
})
test('the work saved depends on the amount of work being replaced', () => {
  const path = ['install', ...Array(6).fill('check')]
  assert.ok(automate('small', path).saved < 0)
  assert.ok(automate('large', path).saved > 0)
  const hand = automate('large', Array(6).fill('hand'))
  assert.equal(hand.saved, 0)
  assert.equal(hand.cash, 0)
  assert.throws(() => automate('small', ['auto']))
})
test('a timer can run while a tray gets nothing, and repair does not erase missed weeks', () => {
  const path = ['install', 'auto', 'auto', 'auto']
  const p = automate('fault', path)
  assert.equal(p.missed, 1)
  const q = automate('fault', [...path, 'repair', 'check', 'check', 'check'])
  assert.equal(q.missed, 1)
  assert.equal(q.actions.length, 0)
  assert.equal(q.cash, 140)
  const caught = automate('fault', [
    'install',
    'check',
    'check',
    'check',
    'repair',
    'check',
    'check',
    'check',
  ])
  assert.equal(caught.missed, 0)
  assert.ok(caught.minutes > automate('large', ['install', ...Array(6).fill('check')]).minutes)
})

test('the saved outline unlocks a short offline exercise and leaves time free', () => {
  const p = learn('low', ['syllabus', 'next', 'exercise', 'pair', 'longer'])
  assert.equal(p.left, 10)
  assert.ok(p.correct)
  assert.throws(() => learn('low', ['next', 'exercise']))
})
test('a failed component can remain unnoticed while watering by hand', () => {
  const p = automate('fault', ['install', ...Array(6).fill('hand')])
  assert.match(p.summary.at(-1), /repair/)
  assert.equal(p.missed, 0)
})
test('the drawing has no access to an unmeasured cup', () => {
  assert.deepEqual(learn('uneven', []).readings, [])
  assert.deepEqual(learn('uneven', ['next', 'single']).readings, [200])
  assert.deepEqual(learn('uneven', ['next', 'single', 'pair']).readings, [200, 100])
})
