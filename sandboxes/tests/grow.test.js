import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, act, choices, observe, finish, run } from '../src/grow/model.ts'

test('two drooping seedlings hide opposite root conditions', () => {
  const dry = begin('sill'),
    wet = begin('desk')
  assert.equal(observe(dry), observe(wet))
  assert.notEqual(act(dry, 'probe').entry, act(wet, 'probe').entry)
  assert.ok(!choices(dry).includes('soak'))
  assert.throws(() => act(wet, 'drain'))
  const read = act(wet, 'waterBook')
  assert.ok(choices(read).includes('drain'))
  assert.equal(read.water, wet.water)
  assert.equal(act(read, 'drain').day, 1)
})
test('damage accumulates overnight and a late rescue takes time', () => {
  const wet = begin('desk')
  const neglected = run('desk', ['water', 'night', 'water', 'night'])
  assert.ok(neglected.roots < wet.roots)
  const rescued = ['waterBook', 'drain'].reduce(act, neglected)
  assert.equal(rescued.roots, neglected.roots)
  assert.ok(act(rescued, 'night').roots > rescued.roots)
  assert.equal(neglected.day, 3)
})
test('a repeated routine stays deterministic across save boundaries', () => {
  const path = ['probe', 'waterBook', 'soak', 'night', 'window', 'night']
  assert.deepEqual(
    run('sill', path),
    path.slice(3).reduce(act, JSON.parse(JSON.stringify(run('sill', path.slice(0, 3))))),
  )
  assert.throws(() => run('sill', ['water', 'water']))
  assert.equal(finish(begin('sill')), undefined)
})

import { starts, weather } from '../src/grow/model.ts'
test('all three starts allow recovery, while a fixed daily pour fails', () => {
  for (const s in starts) {
    let p = begin(s)
    while (!finish(p)) {
      const take = (id) => {
        if (choices(p).includes(id)) p = act(p, id)
      }
      take('waterBook')
      take('lightBook')
      take('probe')
      if (p.water < 40) take('soak')
      if (p.water > 83) take('drain')
      take(weather(p.day).temp === 29 ? 'shade' : 'window')
      take('foodBook')
      if (p.food < 14) take('feed')
      take('night')
    }
    assert.equal(p.day, 22)
    assert.match(finish(p), /sturdy/)
    assert.deepEqual(choices(p), [])
    let fixed = begin(s)
    while (!finish(fixed)) fixed = act(act(fixed, 'water'), 'night')
    assert.equal(fixed.health, 0)
  }
})
test('heat, food and light independently change growth', () => {
  const base = { ...begin('attic'), food: 45, bright: true }
  const grow = (changes) => act({ ...base, ...changes }, 'night').growth
  for (const change of [{ day: 5 }, { food: 0 }, { bright: false }])
    assert.ok(grow(change) < grow({}))
})
