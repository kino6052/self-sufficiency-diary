import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, act, run, choices, fit, frames, volume, ending, sites } from '../src/bed/model.ts'

const timber = ['joint', 'cut:0:1200', 'cut:1:1200', 'cut:2:550', 'cut:3:550']
test('cut consumes stock and kerf, leaving a usable offcut', () => {
  const original = begin('yard')
  const first = act(original, 'cut:0:1200')
  assert.deepEqual(original.pieces, [1800, 1800])
  assert.deepEqual(first.pieces, [1200, 1800, 597])
  assert.equal(first.sawdust, 3)
  assert.throws(() => act(first, 'cut:2:600'))
  assert.equal(choices(first).includes('cut:0:1100'), true)
})
test('the ends fit between the rails, and fill uses interior dimensions', () => {
  const state = run('yard', timber)
  assert.deepEqual(frames(state), ['1200x550'])
  assert.equal(volume('1200x550'), 95)
  assert.equal(fit(state, '1200x550'), true)
  assert.throws(() => act(state, 'fill'))
  const joined = act(state, 'join:1200x550')
  assert.ok(!choices(joined).includes('fill'))
  assert.ok(ending(act(act(joined, 'soil'), 'fill')))
})
test('a full-width end can be salvaged by trimming after a failed fit', () => {
  const mistake = ['cut:0:600', 'cut:1:600', 'cut:2:1100', 'cut:3:1100']
  const bad = run('yard', mistake)
  assert.equal(fit(bad, '1100x600'), false)
  const tried = act(bad, 'join:1100x600')
  assert.throws(() => act(tried, 'fill'))
  assert.throws(() => act(tried, 'cut:0:550'))
  const fixed = [
    'undoJoints',
    'joint',
    'cut:0:550',
    'cut:1:550',
    'join:1100x550',
    'soil',
    'fill',
  ].reduce(act, tried)
  assert.ok(ending(fixed))
  assert.equal(fixed.sawdust, 18)
})

test('all plots are buildable from their original boards and within budget', () => {
  for (const [site, long, short] of [
    ['yard', 1200, 550],
    ['path', 1100, 500],
    ['shed', 1100, 550],
  ]) {
    let state = begin(site)
    assert.ok(!choices(state).includes('cut:0:550'))
    for (const id of [
      'measure',
      'joint',
      'cut:0:' + long,
      'cut:1:' + long,
      'cut:2:' + short,
      'cut:3:' + short,
      'try:' + long + 'x' + short,
      'join:' + long + 'x' + short,
    ]) {
      state = act(state, id)
      assert.equal(state.pieces.reduce((a, b) => a + b) + state.sawdust, sites[site].stock * 2)
    }
    if (!choices(state).includes('fill')) state = act(state, 'soil')
    state = act(state, 'fill')
    assert.ok(state.money >= 0 && state.soil >= 0)
    assert.deepEqual(run(site, state.path), state)
    assert.deepEqual(choices(state), [])
  }
})
test('buying a replacement uses up money needed for soil', () => {
  const state = run('yard', ['board', 'soil'])
  assert.equal(state.money, 0)
  assert.throws(() => act(state, 'board'))
  assert.throws(() => act(state, 'soil'))
})

import { unused } from '../src/bed/model.ts'
test('a fastened frame reserves exactly four pieces', () => {
  const joined = run('yard', [...timber, 'join:1200x550'])
  assert.deepEqual(unused(joined), [44, 44])
  assert.deepEqual(unused(act(joined, 'undoJoints')), joined.pieces)
})
