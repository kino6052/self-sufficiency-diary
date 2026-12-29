import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, scenarios } from '../src/experiments/scenarios.ts'
import { step, actions, run, review, priority } from '../../game/src/simulation/engine.ts'
import { fresh, restore } from '../../game/src/simulation/saves.ts'
import { stock, weather } from '../../game/src/simulation/state.ts'
const act = (s, ...ids) => ids.reduce(step, s)
const offer = (s, id) => actions(s).find((a) => a.id === id && !a.block)
test('all twelve field experiments use one clock, a review and an open continuation', () => {
  assert.equal(Object.keys(scenarios).length, 12)
  for (const key of Object.keys(scenarios)) {
    const s = begin(key)
    assert.ok(offer(s, scenarios[key].first))
    const end = run(s, Array(scenarios[key].days).fill('end'))
    assert.ok(review(end).length)
    assert.equal(step(end, 'end').day, end.day + 1)
    assert.equal(s.day, 0)
  }
})
test('49 rain overflow and a pump outage compete with the same bed', () => {
  const s = begin('barrel', 'dry', { tank: 20, water: 20, grid: false, charge: 0 })
  assert.ok(!offer(s, 'pump'))
  const watered = step(s, 'irrigate')
  assert.ok(watered.water < s.water)
  assert.ok(watered.beds[0].wet > s.beds[0].wet)
  assert.throws(() => step(watered, 'pump'))
})
test('50 a laptop and a pump draw down the same battery', () => {
  const s = begin('battery', 'black', { grid: false, charge: 100, pumpWh: 100 })
  const p = step(s, 'pump')
  assert.equal(p.charge, 0)
  assert.ok(!offer(p, 'study:download'))
  assert.equal(s.charge, 100)
})
test('51 rerouting a delivery trades time for access', () => {
  const s = begin('road')
  assert.ok(!offer(s, 'door'))
  const t = step(s, 'collect')
  assert.equal(t.boards, s.boards + s.cfg.load)
  assert.ok(t.left < s.left)
  assert.ok(!offer(t, 'collect'))
})
test('52 borrowing creates a deadline and building consumes material once', () => {
  const s = act(begin('drill'), 'borrow', 'build')
  assert.equal(s.boards, 0)
  assert.ok(s.shed)
  const late = act(s, 'end', 'end', 'end')
  assert.ok(late.trust < s.trust)
  assert.equal(step(late, 'return').due, -1)
})
test('53 insulation reduces demand during a cold spell', () => {
  const s = begin('heat')
  assert.ok(step(step(s, 'seal'), 'end').fuel > step(s, 'end').fuel)
})
test('54 land clearing consumes time and missing a planting window has consequences', () => {
  const s = begin('bed')
  const p = act(s, 'clear', 'plant:potato')
  assert.equal(p.seeds.potato, s.seeds.potato - 1)
  assert.ok(p.beds[0].lot)
  assert.ok(!offer(run(s, ['end', 'end', 'clear']), 'plant:potato'))
})
test('55 gifts, spoilage and food eaten stay distinct', () => {
  const s = begin('meals')
  const t = act(s, 'gift', 'end')
  assert.ok(stock(t) < stock(s))
  assert.equal(t.totals.gifts, 1)
  assert.equal(t.totals.meals, 1)
})
test('56 cash earned cannot erase compulsory bills', () => {
  const s = begin('cash')
  const t = act(s, 'work', 'end')
  assert.equal(t.totals.earned, s.cfg.pay)
  assert.equal(t.totals.billed, s.cfg.bill)
  assert.equal(t.arrears, 0)
})
test('57 cleaning takes water and time', () => {
  const s = begin('wash')
  const t = step(s, 'wash')
  assert.ok(t.water < s.water && t.left < s.left && t.dirt < s.dirt)
})
test('58 a favour runs on the household clock', () => {
  const due = act(begin('care'), 'promise', 'end')
  const kept = act(due, 'help', 'end')
  const missed = step(due, 'end')
  assert.ok(kept.trust > missed.trust)
  assert.ok(kept.totals.help > missed.totals.help)
})
test('59 an offline model survives signal loss and only retrieves indexed estimates', () => {
  const s = act(begin('library'), 'study:download', 'study:test', 'count', 'end')
  assert.equal(weather(s).signal, false)
  assert.ok(!step(s, 'ask').last.includes('bundles recorded'))
  const t = act(s, 'study:verify', 'study:index', 'ask')
  assert.match(t.last, /bundles recorded/)
})
test('60 maintenance competes with winter power', () => {
  const s = begin('repair')
  assert.ok(!offer(s, 'pump'))
  assert.ok(offer(act(s, 'inspect', 'fix'), 'pump'))
})
test('a tired worker can miss a planting day under identical weather', () => {
  const a = begin('bed', 'plot', { minutes: 145 })
  a.day = 1
  const b = structuredClone(a)
  b.fatigue = 2
  assert.ok(offer(step(a, 'clear'), 'plant:potato'))
  assert.ok(!offer(step(b, 'clear'), 'plant:potato'))
  assert.deepEqual(weather(a), weather(b))
})
test('AI consultation cites known conditions and a lesson without revealing the hidden fault', () => {
  const s = begin('repair')
  const a = step(s, 'advice')
  assert.match(a.last, /pump/i)
  assert.doesNotMatch(a.last, /worn part/)
  assert.equal(a.answers.length, 1)
  assert.ok(a.left < s.left)
  assert.throws(() => step(begin('repair', 'Lublin-17', { cell: false }), 'advice'))
})
test('an automatic valve consumes reserve and wears out without emptying the house tank', () => {
  const c = { grid: false, water: 40, charge: 300, valveRuns: 1 }
  const s = act(begin('barrel', 'sun', c), 'install', 'end')
  assert.equal(s.totals.irrigated, s.cfg.bedWater)
  assert.ok(s.charge < c.charge)
  assert.equal(s.valve, 0)
  const low = act(begin('barrel', 'sun', { ...c, water: 8 }), 'install', 'end')
  assert.equal(low.totals.irrigated, 0)
  assert.equal(low.totals.thirst, 0)
})

test('exercise slots replay only with their own initializer', () => {
  const save = fresh('bed', 'sample', {}, begin)
  assert.throws(() => restore(save))
  assert.equal(restore(save, 'practice', begin).mode, 'bed')
  assert.equal(priority(act(begin('repair'), 'inspect')).id, 'fix')
  assert.equal(priority(act(begin('drill'), 'borrow')).id, 'build')
})
