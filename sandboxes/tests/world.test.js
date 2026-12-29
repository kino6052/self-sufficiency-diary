import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generate, configure, validate } from '../../shared/world/generate.ts'
import { play, stages } from '../src/world/model.ts'

test('a seed rebuilds the same world, including its history, regardless of other runs', () => {
  const w = generate('Leśna 42')
  generate('elsewhere')
  assert.deepEqual(generate('Leśna 42'), w)
  assert.notDeepEqual(generate('elsewhere').map, w.map)
  assert.deepEqual(w, JSON.parse(JSON.stringify(w)))
})
test('settlements have continuous river crossings, road access and distinct neighbours', () => {
  const maps = new Set(),
    events = new Set()
  for (let i = 0; i < 100; i++) {
    const w = generate('plot ' + i)
    maps.add(w.map.join(''))
    events.add(w.years.join())
    assert.equal(w.map.flat().filter((t) => t === 'bridge').length, 1)
    assert.ok(w.map[w.road].every((t) => ['road', 'bridge'].includes(t)))
    for (const point of Object.values(w.places))
      assert.ok(!['water', 'bridge', 'road'].includes(w.map[point.y][point.x]))
    assert.equal(
      new Set(Object.values(w.places).map((p) => p.x + ',' + p.y)).size,
      Object.keys(w.places).length,
    )
    assert.notEqual(w.settings.neighbour, w.settings.grower)
    assert.ok(w.history.length)
  }
  assert.ok(maps.size > 95 && events.size > 90)
})
test('renaming the residents leaves geography and the cost of travel alone', () => {
  const w = generate('mine')
  const q = configure(w, { neighbour: 'Pat', player: 'Rae', village: 'Oak' })
  assert.deepEqual(q.map, w.map)
  assert.equal(q.settings.trip, w.settings.trip)
  assert.notEqual(w.settings.neighbour, 'Pat')
  assert.throws(() => configure(w, { reach: -1 }))
  assert.throws(() => configure(w, { player: '' }))
  assert.throws(() => generate('  '))
  validate(q.settings)
})
test('late compost can delay the first harvest, or be replaced', () => {
  const w = configure(generate('1'), { ready: 8, deadline: 6 })
  const a = play(w, 'compost', ['wait', 'next', 'split', ...Array(5).fill('pick')])
  const b = play(w, 'compost', ['buy', 'next', 'split', ...Array(5).fill('pick')])
  assert.ok(a.fruit < b.fruit && a.spent < b.spent)
  assert.equal(b.annual.length, 5)
  assert.equal(b.fruit + b.lost, b.grown)
})
test('reachable width and tool position change manual inspection time', () => {
  const w = configure(generate('1'), { reach: 50, width: 100, path: 100, needPath: 90 })
  const a = play(w, 'access', ['single', 'next', 'manual'])
  const b = play(w, 'access', ['tools', 'both', 'next', 'manual'])
  assert.equal(a.unreachable, 50)
  assert.equal(b.unreachable, 0)
  assert.ok(a.visit > b.visit)
})
test('during the same interruption two systems cannot each use the entire battery', () => {
  const w = configure(generate('grid'), { battery: 300, hours: 3, vent: 100, pump: 100 })
  const p = play(w, 'glass', ['auto', 'next', 'full'])
  const q = play(w, 'glass', ['manual', 'next', 'full'])
  assert.equal(p.remaining, 0)
  assert.equal(p.gapWh, 300)
  assert.equal(q.gapWh, 0)
  assert.equal(q.remaining, 0)
  assert.ok(p.output < q.output)
  assert.throws(() => play(w, 'glass', ['next']))
})
test('a full run replays with saved parameters and balances the action ledger', () => {
  const w = generate('diary')
  const path = [
    'inspect',
    'buy',
    'next',
    'early',
    ...Array(5).fill('pick'),
    'next',
    'both',
    'next',
    'auto',
    'next',
    'small',
  ]
  const p = play(w, 'compost', path)
  assert.deepEqual(p, play(JSON.parse(JSON.stringify(w)), 'compost', path))
  assert.equal(p.actions.length, 0)
  assert.equal(
    p.minutes,
    p.history.reduce((n, e) => n + e.minutes, 0),
  )
  assert.equal(
    p.spent,
    p.history.reduce((n, e) => n + e.spent, 0),
  )
  for (const stage of Object.keys(stages)) assert.ok(play(w, stage, []).actions.length)
})

test('the river is connected and the bridge cuts across its banks', () => {
  for (let seed = 0; seed < 100; seed++) {
    const w = generate(String(seed))
    const wet = (row) => row.flatMap((t, x) => (['water', 'bridge'].includes(t) ? [x] : []))
    for (let y = 1; y < w.map.length; y++)
      assert.ok(wet(w.map[y]).some((x) => wet(w.map[y - 1]).includes(x)))
    assert.ok(w.places.house.x < w.bridge && w.places.shop.x > w.bridge)
  }
})
test('a neighbour’s commitments affect the harvest, even when the farm is identical', () => {
  const w = configure(generate('neighbours'), { earlyYear: 1, capacity: 1, helpKg: 10 })
  const busy = { ...w, visits: [false, false, false, false, false] }
  const free = { ...w, visits: [true, true, true, true, true] }
  assert.throws(() => play(busy, 'orchard', ['early', 'help']))
  assert.equal(play(free, 'orchard', ['early', 'help']).fruit, 11)
  assert.equal(play(busy, 'orchard', ['early', 'pick']).fruit, 1)
})
test('an equipment outage cannot create free energy or a phantom supply', () => {
  const w = configure(generate('power'), { hours: 0, battery: 0 })
  const p = play(w, 'glass', ['auto', 'next', 'full'])
  assert.equal(p.remaining, 0)
  assert.equal(p.output, w.settings.outputKg)
  assert.doesNotMatch(p.summary.join(' '), /postponed/)
})

test('each property connects to the road and home-to-shop distance drives travel', () => {
  for (let i = 0; i < 100; i++) {
    const w = generate('travel' + i)
    for (const { x, y } of Object.values(w.places)) {
      for (let j = Math.min(y, w.road) + 1; j < Math.max(y, w.road); j++)
        assert.equal(w.map[j][x], 'track')
    }
    const { house, shop } = w.places
    assert.equal(
      w.distance,
      Math.abs(house.y - w.road) + Math.abs(shop.y - w.road) + Math.abs(shop.x - house.x),
    )
    assert.equal(w.settings.trip, 2 * w.distance + 6 * w.rough)
  }
})
