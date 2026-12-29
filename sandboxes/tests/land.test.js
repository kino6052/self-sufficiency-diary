import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, act, run, options, view, report, properties } from '../src/land/model.ts'

test('only nearby paths are visible from home and the three first impressions agree', () => {
  const s = begin('brook')
  for (const id of Object.keys(properties)) assert.deepEqual(view(begin(id)), view(s))
  assert.throws(() => act(s, 'meadow'))
  assert.throws(() => act(s, 'measure'))
  assert.ok(!view(s).seen.includes('orchard'))
  assert.ok(!view(s).seen.includes('meadow'))
})
test('returning after rain corrects the old claim without editing earlier notes', () => {
  const a = run('brook', ['well', 'meadow', 'pin'])
  const b = ['tomorrow', 'well', 'meadow'].reduce(act, a)
  assert.deepEqual(b.entries.slice(0, a.entries.length), a.entries)
  assert.equal(a.observations.meadow.drain, undefined)
  assert.equal(b.observations.meadow.drain, false)
  assert.equal(b.pin, 'meadow')
  assert.equal(report(act(b, 'commit')).issues.length, 1)
})
test('route length and available hose are separate observations', () => {
  const walk = run('brook', ['shed', 'tape', 'kitchen', 'measure'])
  assert.equal(walk.observations.kitchen.distance, 12)
  assert.equal(walk.hose, undefined)
  const checked = ['house', 'well', 'hose'].reduce(act, walk)
  assert.equal(checked.hose, 20)
  assert.equal(checked.observations.kitchen.distance, 12)
})
test('passing time changes sunlight observations without revealing other plots', () => {
  const p = run('brook', ['kitchen', 'afternoon'])
  assert.equal(p.observations.kitchen.am, true)
  assert.equal(p.observations.kitchen.pm, false)
  assert.deepEqual(p.observations.orchard, {})
})

test('each property offers a fully verified plot and supports deterministic replay', () => {
  for (const [id, plot] of [
    ['brook', 'orchard'],
    ['hill', 'kitchen'],
    ['lane', 'meadow'],
  ]) {
    const route = plot === 'meadow' ? ['well', 'meadow'] : ['shed', plot]
    const path = [
      'well',
      'hose',
      'house',
      'shed',
      'tape',
      'tomorrow',
      ...route,
      'measure',
      'pin',
      'afternoon',
      'commit',
    ]
    const s = run(id, path)
    assert.deepEqual(report(s), { issues: [], gaps: [], deferred: false })
    assert.deepEqual(options(s), [])
    assert.deepEqual(
      s,
      path.slice(5).reduce(act, JSON.parse(JSON.stringify(run(id, path.slice(0, 5))))),
    )
  }
})
test('a good guess leaves evidence gaps, and deferral discloses no hidden issues', () => {
  const guessed = report(run('hill', ['kitchen', 'pin', 'commit']))
  assert.equal(guessed.issues.length, 0)
  assert.equal(guessed.gaps.length, 4)
  const deferred = report(run('brook', ['well', 'meadow', 'pin', 'defer']))
  assert.ok(deferred.deferred)
  assert.deepEqual(deferred.issues, [])
})
test('an afternoon observation cannot fill in a missed morning', () => {
  const s = run('lane', ['afternoon', 'kitchen', 'tomorrow', 'tomorrow'])
  assert.equal(s.observations.kitchen.am, undefined)
  assert.equal(s.observations.kitchen.pm, true)
  assert.equal(s.observations.kitchen.drain, undefined)
  assert.throws(() => act(s, 'tomorrow'))
})

import { claim, inspect } from '../src/land/model.ts'
test('inspection leaves character knowledge unchanged and the claim stays provisional until rain', () => {
  const p = run('brook', ['well', 'meadow'])
  const before = structuredClone(p)
  assert.equal(inspect(p).plots.meadow.drain, false)
  assert.deepEqual(before, p)
  assert.equal(claim(p), 'Untested')
  assert.equal(claim(run('brook', ['tomorrow', 'well', 'meadow'])), 'Contradicted')
  assert.equal(claim(run('lane', ['tomorrow', 'well', 'meadow'])), 'Consistent with one shower')
})
