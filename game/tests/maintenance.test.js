import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather } from '../src/simulation/state.ts'
import { actions, run, step, priority, review } from '../src/simulation/engine.ts'
import { restore, fresh } from '../src/simulation/saves.ts'
import { condition } from '../src/simulation/condition.ts'

const config = { wear: 3, parts: 10, water: 0, tank: 120, rainChance: 0, outage: 0, serviceMin: 25 }
test('pump wear persists and early service trades a spare and time for reliability', () => {
  const save = fresh('home', 'Lublin-18', config)
  save.path = ['pump', 'pump', 'end']
  const s = restore(save)
  assert.equal(s.pump, 1)
  assert.match(condition(s).trouble.join(' '), /Pump/)
  assert.equal(priority(s).id, 'maintain')
  const early = step(s, 'maintain')
  assert.equal(early.left, s.left - 25)
  assert.equal(early.parts, s.parts - 1)
  assert.equal(early.pump, 3)
  assert.equal(early.totals.preventive, 1)
  assert.throws(() => step(early, 'maintain'))
  const late = step(s, 'pump')
  assert.equal(late.pump, 0)
  assert.equal(late.totals.breakdowns, 1)
  assert.throws(() => step(late, 'maintain'))
  assert.match(step(late, 'status:equipment').last, /stopped/i)
  assert.doesNotMatch(step(late, 'status:equipment').last, /worn part|no new part/)
  const repaired = run(late, ['inspect', 'fix'])
  assert.equal(repaired.pump, 3)
  assert.equal(repaired.totals.pumpRepairs, 1)
  assert.deepEqual(restore({ ...save, path: [...save.path, 'maintain'] }), early)
})
test('maintenance comparison uses identical days and leaves the source alone', () => {
  const s = begin('home', 'Lublin-18', config)
  const report = step(s, 'maintenance:compare')
  assert.deepEqual({ ...report, log: s.log, last: s.last }, s)
  const early = step(s, 'maintenance:early'),
    late = step(s, 'maintenance:late')
  assert.equal(early.day, s.day + 30)
  assert.deepEqual(weather(early), weather(late))
  assert.equal(early.totals.breakdowns, 0)
  assert.ok(late.totals.breakdowns > 0)
  assert.match(report.last, /spares/)
  assert.deepEqual(late.totals, run(s, Array(30).fill('routine')).totals)
})
test('the pump and valve share spares but separate repair records', () => {
  const s = begin('home', 'Lublin-18', { ...config, parts: 1 })
  s.valve = 0
  const serviced = step(s, 'service')
  assert.equal(serviced.totals.valveRepairs, 1)
  assert.equal(serviced.totals.pumpRepairs, 0)
  assert.match(review(serviced).join(' '), /0 pump repairs/)
  assert.throws(() => step(step(serviced, 'pump'), 'maintain'), /spare/i)
  const dry = begin('home', 'Lublin-18', { well: false })
  assert.ok(!actions(dry).some((a) => a.id === 'maintain'))
  assert.throws(() => step(dry, 'maintenance:compare'))
})
