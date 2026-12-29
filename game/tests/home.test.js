import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather, date, stock } from '../src/simulation/state.ts'
import { step, actions, run, review } from '../src/simulation/engine.ts'
const act = (s, ...ids) => ids.reduce(step, s)
const offer = (s, id) => actions(s).find((a) => a.id === id && !a.block)
test('a seven-day break uses the same daily events and names never change weather', () => {
  const s = begin()
  assert.deepEqual(step(s, 'week'), run(s, Array(7).fill('end')))
  const renamed = begin('home', s.world.seed, { player: 'Ola' })
  assert.deepEqual(weather(s), weather(renamed))
  assert.equal(date(s), '17 Apr 2026')
})
test('my diary revises the estimate against actual gifts without changing the original note', () => {
  const s = act(begin(), 'gift', 'end', 'estimate')
  assert.equal(s.estimate.missing, 2)
  const revised = act(s, 'end', 'reconcile')
  assert.equal(revised.estimate.eaten, 1)
  assert.equal(revised.totals.meals, 2)
  assert.ok(revised.log.some((entry) => entry.text === s.last))
  assert.throws(() => step(revised, 'reconcile'))
})
test('the final diary and sandbox cannot import each other’s saves', () => {
  assert.throws(() => restore(fresh('bed', 'A'), 'game'))
  assert.throws(() => restore(fresh('home', 'A'), 'practice'))
  assert.throws(() => step(begin(), 'lab:pantry:0'))
})
test('field guide reading is separate from practical experience', () => {
  const p = act(begin(), 'learn:potato')
  assert.ok(p.read.includes('potato'))
  assert.equal(p.confidence, 0)
  assert.throws(() => step(p, 'learn:unknown'))
})
test('two seasons conserve food, water, cash and recorded time across save boundaries', () => {
  const config = { minutes: 400, cropDays: 10 }
  const s = begin('home', 'Cottage', config)
  const plan = [
    'clear',
    'plant:potato',
    ...Array(10).fill('routine'),
    'keep:0',
    ...Array(104).fill('routine7'),
  ]
  const p = run(s, plan)
  const t = p.totals
  assert.equal(p.years.length, 2)
  assert.equal(p.seeds.potato, 1)
  assert.equal(
    stock(s) + t.harvest + t.received + t.bought,
    stock(p) + t.meals + t.spoiled + t.seed + t.gifts,
  )
  assert.equal(s.water + t.rain + t.drawn + t.delivered, p.water + t.overflow + t.water)
  assert.equal(p.cash, s.cash + t.earned - t.spent - t.paid)
  const half = JSON.parse(JSON.stringify(run(s, plan.slice(0, 10))))
  assert.deepEqual(run(half, plan.slice(10)), p)
  assert.deepEqual(run(s, ['routine7']), run(s, Array(7).fill('routine')))
})
import { priority } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
test('setting a priority is optional and diagnosis suggests the next step', () => {
  assert.equal(priority(begin()).id, 'think')
  const { last } = act(begin(), 'think')
  assert.match(last, /May/)
})
test('turning off the grid does not change cellular reception', () => {
  for (let i = 0; i < 70; i++) {
    const a = begin('home', 'property' + i)
    const b = begin('home', 'property' + i, { grid: false })
    assert.equal(weather(a).signal, weather(b).signal)
  }
})
test('versioned slots survive notes and do not run invalid history', () => {
  const save = fresh('home', 'sample', { neighbour: 'Ada', player: 'Maja' })
  save.notes[0] = 'I might wait'
  save.path.push('clear', 'plant:bean', 'end')
  const a = restore(save)
  assert.deepEqual(a, restore(JSON.parse(JSON.stringify(save))))
  assert.throws(() => restore({ ...save, version: 2 }))
  assert.throws(() => restore({ ...save, path: ['lift:1'] }))
})
