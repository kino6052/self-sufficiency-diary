import { largeGarden } from '../src/simulation/growingPlan.ts'
import { independence } from '../src/simulation/independence.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { actions, run, step } from '../src/simulation/engine.ts'

function start() {
  return begin('home', 'Lublin-18', {
    minutes: 600,
    cash: 3000,
    water: 100,
    tank: 120,
    bedCount: 4,
    dripBeds: 3,
    dripRuns: 1,
    rackDays: 2,
    capacity: 5000,
    charge: 5000,
    grid: false,
  })
}
test('a drip pass respects drinking water, clogs and needs flushing', () => {
  const s = step(start(), 'tech:lines')
  for (const bed of s.beds) {
    bed.crop = 'bean'
    bed.wet = 0
  }
  s.water = s.cfg.use + 2 * s.cfg.bedWater
  const next = step(s, 'tech:run')
  assert.equal(next.water, s.cfg.use)
  assert.deepEqual(
    next.beds.map((b) => b.wet),
    [3, 3, 0, 0],
  )
  assert.equal(next.totals.irrigated, 2 * s.cfg.bedWater)
  assert.throws(() => step(next, 'tech:run'))
  assert.ok(actions(next).find((a) => a.id === 'tech:flush').block)
  next.water += 20
  assert.equal(step(next, 'tech:flush').tech.runs, 1)
})
test('rack consumes power and water once a day, only served greens count', () => {
  const s = step(start(), 'tech:rack')
  const a = step(s, 'tech:tend')
  assert.equal(a.charge, s.charge - s.cfg.rackWh)
  assert.equal(a.water, s.water - s.cfg.rackL)
  assert.throws(() => step(a, 'tech:tend'))
  const b = run(a, ['end', 'tech:tend', 'end'])
  assert.deepEqual(b.tech.meals, [0, 1])
  assert.equal(b.beds.length, s.beds.length)
  assert.equal(step(b, 'end').tech.meals.at(-1), 0)
})

test('without a meal or power the rack cannot supply a credited side', () => {
  const s = step(
    begin('home', 'Lublin-18', {
      cash: 800,
      groceries: 0,
      rackDays: 1,
      grid: false,
      capacity: 1000,
      charge: 1000,
    }),
    'tech:rack',
  )
  const b = run(s, ['tech:tend', 'end'])
  assert.deepEqual(b.tech.meals, [0])
  assert.throws(() => step(b, 'tech:tend'), /Wh/)
  assert.equal(step(b, 'end').tech.growth, 0)
})

test('on the same land the equipped household saves labour including rack care', () => {
  function replay(smartGarden) {
    const save = fresh('home', 'Lublin-18', { ...largeGarden, smartGarden })
    save.path = Array(1095).fill('book:goalDay')
    return restore(save)
  }
  const plain = replay(false),
    tools = replay(true)
  const minutes = (s) => s.field.minutes.reduce((a, b) => a + b, 0)
  assert.ok(minutes(tools) < minutes(plain))
  assert.equal(plain.tech.rack, false)
  assert.ok(tools.tech.passes > 0)
  assert.ok(tools.tech.meals.filter(Boolean).length > 300)
  assert.equal(tools.tech.meals.length, 365)
  assert.equal(independence(tools).shares.food, 1)
  assert.equal(tools.totals.short + tools.totals.thirst, 0)
  assert.match(step(tools, 'status:fieldwork').last, /Vertical spinach/)
})
