import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generate, configure } from '../../shared/world/generate.ts'
import { kitchen, branch, equipment } from '../src/world/kitchen.ts'
import { play } from '../src/world/model.ts'

const w = generate('Lublin-17')
const prefix = ['split', ...Array(4).fill('pick')]
test('year five branches before picking, preserving the orchard ledger and exact crop', () => {
  const base = play(w, 'orchard', prefix)
  const yearly = play(w, 'orchard', [...prefix, 'pick'])
  const p = branch(w, 'orchard', [...prefix, 'kitchen'])
  assert.equal(p.harvest, yearly.annual[4].kg)
  assert.equal(p.minutes, base.minutes + w.settings.pickMin)
  assert.equal(p.spent, base.spent)
  assert.throws(() => branch(w, 'orchard', ['split', 'kitchen']))
  assert.throws(() => branch(w, 'orchard', [...prefix, 'pick', 'kitchen']))
  assert.equal(branch(w, 'orchard', [...prefix, 'pick']).fruit, yearly.fruit)
})
test('separate windows change arrival dates without changing total mature yield', () => {
  const p = branch(w, 'orchard', [...prefix, 'kitchen'])
  const q = branch(w, 'orchard', ['early', ...prefix.slice(1), 'kitchen'])
  assert.equal(p.harvest, q.harvest)
  assert.equal(p.queue * 2, q.queue)
  assert.equal(p.queue + p.future, p.harvest)
})
test('a full store blocks another batch. Work, meals and losses use distinct fruit', () => {
  const c = { ...equipment, occupied: w.settings.capacity - 1, batchMin: 1 }
  const p = kitchen(w, [], c)
  const path = Array.from({ length: p.schedule.findIndex((d) => d.power) }, () => 'next')
  const day = kitchen(w, path, c)
  assert.ok(day.queue > 0)
  const after = kitchen(w, [...path, 'process'], c)
  assert.equal(after.stored, 1)
  assert.equal(after.queue, day.queue - 1)
  assert.throws(() => kitchen(w, [...path, 'process', 'process'], c))
  assert.throws(() => kitchen(w, [], { ...c, occupied: w.settings.capacity + 1 }))
})
test('100 villages conserve every kilogram across the week and replay deterministically', () => {
  const conditions = new Set()
  for (let i = 0; i < 100; i++) {
    const world = generate('orchard ' + i)
    const path = []
    let p = kitchen(world, path)
    while (!p.done) {
      assert.equal(p.harvest, p.queue + p.future + p.stored + p.eaten + p.given + p.lost)
      assert.ok(p.left >= 0)
      conditions.add(p.schedule.map((d) => Number(d.power)).join(''))
      path.push(p.actions[0].id)
      p = kitchen(world, path)
    }
    assert.equal(p.harvest, p.queue + p.stored + p.eaten + p.given + p.lost)
    assert.deepEqual(p, kitchen(JSON.parse(JSON.stringify(world)), path))
    assert.throws(() => kitchen(world, [...path, 'next']))
  }
  assert.ok(conditions.size > 10)
})
test('a forecast survives replay and cannot be rewritten after an action', () => {
  const p = kitchen(w, ['forecast:18', ...Array(7).fill('next')])
  assert.equal(p.forecast, 18)
  assert.equal(p.lost, p.harvest)
  assert.match(p.summary.join(' '), /18 kg/)
  for (const path of [
    ['forecast:-1'],
    ['forecast:999999'],
    ['forecast:2', 'forecast:3'],
    ['next', 'forecast:0'],
  ])
    assert.throws(() => kitchen(w, path))
})
test('a late crop stays separate and outages block only machine work', () => {
  const q = branch(w, 'orchard', ['late', ...prefix.slice(1), 'kitchen'])
  assert.equal(q.queue, 0)
  const path = Array(4).fill('next')
  const p = kitchen(w, path)
  assert.equal(p.lost, p.harvest / 2)
  assert.ok(p.queue > 0)
  assert.throws(() => kitchen(w, [...path, 'process']))
  assert.equal(kitchen(w, [...path, 'eat']).eaten, equipment.meal)
})
