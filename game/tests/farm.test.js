import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather, stock } from '../src/simulation/state.ts'
import { run, step, actions } from '../src/simulation/engine.ts'

const can = (s, id) => actions(s).some((a) => a.id === id && !a.block)
const setup = (opts = {}) =>
  begin('home', 'Lublin-18', {
    minutes: 500,
    bedCount: 1,
    cropDays: 10,
    grid: true,
    outage: 0,
    ...opts,
  })
const plant = ['clear', 'plant:potato']
test('a soil check reveals a repeatable bed without improving it', () => {
  const a = setup(),
    b = step(a, 'soil:0')
  assert.ok(b.beds[0].checked)
  assert.equal(a.beds[0].texture, b.beds[0].texture)
  assert.equal(a.beds[0].fertility, b.beds[0].fertility)
  assert.equal(b.beds[0].texture, setup({ player: 'Jan' }).beds[0].texture)
  assert.throws(() => step(b, 'soil:0'))
})
test('framing and finishing a cover use real time, material and a borrowed tool', () => {
  const a = setup({ boards: 2, rainChance: 100 })
  assert.ok(!can(a, 'cover:0'))
  const b = run(a, ['borrow', 'frame:0'])
  assert.equal(b.boards, 0)
  assert.ok(!can(b, 'frame:0'))
  assert.ok(!can(step(b, 'return'), 'cover:0'))
  const c = run(b, ['cover:0', 'return', ...plant, 'end'])
  const open = run(a, [...plant, 'end'])
  assert.ok(c.beds[0].covered)
  assert.ok(c.beds[0].wet < open.beds[0].wet)
  assert.ok(c.left <= open.left)
  assert.equal(weather(c).temp, weather(open).temp)
  assert.equal(c.due, -1)
})
test('under identical dry weather a composted bed holds water longer and feeds the pantry', () => {
  const c = { rainChance: 0, soil: 1, compost: 1 }
  const a = setup(c)
  const simulate = (path) =>
    run(a, [...path, ...plant, 'irrigate', ...Array(10).fill('end'), 'lift:0'])
  const base = simulate([])
  const better = simulate(['amend:0'])
  assert.ok(better.totals.harvest > base.totals.harvest)
  assert.equal(better.compost, 0)
  assert.equal(better.beds[0].texture, base.beds[0].texture)
  assert.ok(stock(better) > stock(base))
})
test('rain changes field inputs without rerolling temperature, signal or grid', () => {
  for (let i = 0; i < 30; i++) {
    const a = setup({ rainChance: 0 }),
      b = setup({ rainChance: 100 })
    a.day = b.day = i
    for (const k of ['temp', 'signal', 'grid']) assert.equal(weather(a)[k], weather(b)[k])
  }
})
test('a second plot can be selected and its frame survives the harvest', () => {
  const s = begin('home', 'Lublin-18', { minutes: 700, cropDays: 3 })
  const p = run(s, [
    'select:1',
    'borrow',
    'frame:1',
    'clear',
    'plant:potato',
    'return',
    'end',
    'end',
    'end',
    'lift:1',
  ])
  assert.ok(!p.beds[0].cleared)
  assert.ok(p.beds[1].framed)
  assert.equal(p.beds[1].previous, 'potato')
  assert.equal(p.beds[1].crop, null)
})
test('kitchen scraps only improve the soil after time in the compost pile', () => {
  const s = run(setup({ compost: 0, compostDays: 1 }), Array(7).fill('end'))
  const p = step(s, 'compost')
  assert.ok(!can(p, 'amend:0'))
  const q = run(p, Array(4).fill('end'))
  assert.ok(can(q, 'amend:0'))
  assert.equal(q.compost, 1)
})
test('a household plants from its saved lot after winter and can recover from an overdue bill', () => {
  const cfg = {
    bill: 30,
    cash: 0,
    pay: 500,
    signalLoss: 0,
    minutes: 550,
    cropDays: 10,
    wear: 4,
    foodPrice: 1,
    parts: 10,
  }
  const s = setup(cfg)
  const fall = run(s, [
    ...plant,
    ...Array(10).fill('routine'),
    'keep:0',
    ...Array(4).fill('routine'),
  ])
  assert.equal(fall.arrears, 30)
  assert.ok(fall.totals.harvest)
  const lot = fall.seedLots.potato
  const paid = run(fall, ['work', 'end'])
  assert.equal(paid.arrears, 0)
  const winter = run(paid, Array(35).fill('routine7'))
  const spring = run(winter, Array(15).fill('routine7'))
  const second = run(spring, ['clear', 'plant:potato'])
  assert.equal(second.beds[0].lot, lot)
  assert.equal(second.beds[0].previous, 'potato')
  assert.equal(second.day, 365)
  assert.equal(second.seasons.length, 4)
  assert.ok(second.totals.repairs > 0)
  assert.ok(second.totals.drawn > cfg.wear * s.cfg.pumpL)
})
test('working ahead stops for a ripe bed and never discards the decision', () => {
  const s = run(setup({ cropDays: 3 }), plant)
  const advanced = step(s, 'until')
  assert.equal(advanced.day, 3)
  assert.ok(can(advanced, 'lift:0'))
  assert.deepEqual(advanced, run(s, ['routine', 'routine', 'routine']))
})
test('a tight budget still buys an affordable part of the basket', () => {
  const s = setup({ cash: 16, groceries: 0, foodPrice: 3 })
  const p = step(s, 'shop:potato')
  assert.equal(stock(p), 5)
  assert.equal(p.cash, 1)
  assert.ok(!can(p, 'shop:potato'))
})
