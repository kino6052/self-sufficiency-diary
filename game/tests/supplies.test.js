import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'

const config = { parts: 0, shop: false, signalLoss: 0, rainChance: 0, spareDays: 2, shipping: 7 }
test('a prepaid order arrives only once and survives a save and a muddy road', () => {
  const save = fresh('home', 'Lublin-18', config)
  save.path = ['orderSpare', 'end']
  const s = restore(save)
  assert.equal(s.cash, s.cfg.cash - s.cfg.partPrice - 7)
  assert.equal(s.parts, 0)
  assert.throws(() => step(s, 'orderSpare'))
  assert.throws(() => step(s, 'collectSpare'))
  s.interruptions.push({ system: 'road', from: 2, until: 4 })
  const held = step(s, 'end')
  assert.match(step(held, 'status:equipment').last, /bridge/i)
  assert.equal(held.parts, 0)
  const arrived = run(held, ['end', 'end', 'end'])
  assert.equal(arrived.parts, 1)
  assert.equal(arrived.spareDue, -1)
  assert.equal(arrived.totals.spareDelays, 2)
  assert.equal(arrived.cash, s.cash)
  const picked = step(held, 'collectSpare')
  assert.equal(picked.left, held.left - weather(held).trip)
  assert.equal(run(picked, ['end', 'end']).parts, 1)
})
test('cash and signal limit orders, a local purchase remains possible', () => {
  for (const edit of [{ cell: false }, { cash: 0 }])
    assert.throws(() => step(begin('home', 'Lublin-18', { ...config, ...edit }), 'orderSpare'))
  const s = begin('home', 'Lublin-18', { ...config, cell: false, shop: true })
  assert.equal(step(s, 'part').parts, 1)
})
test('ordering ahead under identical road closures can save days without water', () => {
  const s = begin('home', 'Lublin-18', {
    ...config,
    wear: 1,
    water: 24,
    pumpL: 8,
    outage: 0,
    groceries: 40,
  })
  s.interruptions.push({ system: 'road', from: 3, until: 7 })
  const report = step(s, 'supply:compare')
  assert.deepEqual({ ...report, last: s.last, log: s.log }, s)
  const early = step(s, 'supply:reserve'),
    late = step(s, 'supply:wait')
  assert.deepEqual(weather(early), weather(late))
  assert.equal(early.day, 30)
  assert.ok(early.totals.thirst < late.totals.thirst)
  assert.match(report.last, /L short/)
})
test('a prepaid delivery during a pump rehearsal is not a negative spare use', () => {
  const s = step(begin('home', 'Lublin-18', config), 'orderSpare')
  for (const mode of ['compare', 'early', 'late']) {
    assert.doesNotMatch(step(s, 'maintenance:' + mode).last, /-1 spares/)
  }
})
test('work ahead stops for a held parcel and automatic delivery clears a collection plan', () => {
  const s = step(begin('home', 'Lublin-18', config), 'orderSpare')
  s.interruptions.push({ system: 'road', from: 2, until: 3 })
  const held = step(s, 'until')
  assert.equal(held.day, 2)
  const next = run(held, ['tomorrow:collectSpare', 'end'])
  assert.equal(next.intent, null)
  assert.equal(next.parts, 1)
})
