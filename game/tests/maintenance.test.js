import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather } from '../src/simulation/state.ts'
import { actions, run, step, priority, review } from '../src/simulation/engine.ts'
import { restore, fresh } from '../src/simulation/saves.ts'
import { condition } from '../src/simulation/condition.ts'

const config = { wear: 3, parts: 10, water: 0, tank: 120, rainChance: 0, outage: 0, serviceMin: 25 }

function competingFailures() {
  const s = begin('home', 'Lublin-18', {
    upkeep: true,
    minutes: 900,
    cash: 300,
    rainChance: 0,
    signalLoss: 0,
    outage: 0,
    voltageChance: 0,
    water: 120,
    wellCase: 1,
    testDays: 1,
    parts: 1,
  })
  s.day = 260
  s.home.heatLeft = 0
  s.pump = 0
  s.diagnosed = true
  s.needsPart = true
  s.home.result = 'clear'
  s.tech.runs = 0
  s.tech.life = 0
  s.tech.mended = false
  s.tech.retired = false
  for (const bed of s.beds) {
    bed.crop = 'bean'
    bed.wet = 0
    bed.days = 60
  }
  return s
}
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
  assert.equal(serviced.totals.valveMinutes, 35)
  assert.equal(serviced.totals.partsUsed, 1)
  assert.equal(serviced.totals.work - s.totals.work, 35)
  assert.match(review(serviced).join(' '), /0 pump repairs/)
  assert.throws(() => step(step(serviced, 'pump'), 'maintain'), /spare/i)
  const dry = begin('home', 'Lublin-18', { well: false })
  assert.ok(!actions(dry).some((a) => a.id === 'maintain'))
  assert.throws(() => step(dry, 'maintenance:compare'))
})

test('the report puts the most urgent repair, next action and waiting cost first', () => {
  const s = competingFailures()
  const pump = step(s, 'status:equipment').last
  assert.match(pump, /Urgent · Pump stopped → Book the indicated service · waiting costs 6 days of stored water/)
  const fixed = step(s, 'fix')
  const cold = step(fixed, 'status:equipment').last
  assert.match(cold, /Urgent · No heater on a cold night → Book a heater repair · waiting costs one cold night/)
  const warm = step(fixed, 'heat:repair')
  const hose = step(warm, 'status:equipment').last
  assert.match(hose, /Urgent · Drip lines due → Retire drip lines and hand water · waiting costs 40 min per hand-watering pass/)
})
test('competing failures leave a residual shortage when chosen manually, read or left away', () => {
  const s = competingFailures()
  const pumpAndHose = run(s, ['fix', 'tech:mend', 'end'])
  assert.ok(pumpAndHose.pump > 0)
  assert.equal(pumpAndHose.totals.partsUsed, 1)
  assert.equal(pumpAndHose.tech.life > 0, true)
  assert.equal(pumpAndHose.totals.cold, 1)
  assert.equal(pumpAndHose.home.heatLeft, 0)
  assert.ok(pumpAndHose.cash < s.cfg.heatRepair)
  assert.equal(pumpAndHose.totals.spareSpent, 0)
  const pumpAndHeat = run(s, ['fix', 'heat:repair'])
  assert.ok(pumpAndHeat.pump > 0)
  assert.ok(pumpAndHeat.home.heatLeft > 0)
  assert.ok(pumpAndHeat.cash < s.cfg.dripRepairCost)
  assert.equal(pumpAndHeat.tech.life, 0)
  assert.equal(pumpAndHeat.tech.retired, false)
  const reader = step(s, 'book:day')
  assert.ok(reader.pump > 0)
  assert.ok(reader.home.heatLeft > 0)
  assert.equal(reader.totals.cold, 0)
  assert.equal(reader.tech.life, 0)
  assert.equal(reader.tech.retired, false)
  assert.equal(reader.totals.partsUsed, 1)
  const away = step(s, 'away:go:7')
  assert.equal(away.pump, 0)
  assert.equal(away.parts, 1)
  assert.equal(away.home.heatLeft, 0)
  assert.equal(away.tech.life, 0)
  assert.equal(away.totals.cold, 0)
  assert.match(away.last, /House unheated for 7 cold nights/)
  assert.match(away.last, /First · /)
})
test('stock consumed, bought, borrowed and shared are distinct records and replay identically', () => {
  const base = { ...config, parts: 0 }
  const s = begin('home', 'Lublin-18', base)
  const bought = step(s, 'part')
  assert.equal(bought.parts, 1)
  assert.equal(bought.totals.partsBought, 1)
  assert.equal(bought.totals.spareSpent, s.cfg.partPrice)
  bought.pump = 1
  const used = step(bought, 'maintain')
  assert.equal(used.parts, 0)
  assert.equal(used.totals.partsUsed, 1)
  assert.equal(used.totals.pumpMinutes - bought.totals.pumpMinutes, s.cfg.serviceMin)
  assert.equal(used.totals.work - bought.totals.work, s.cfg.serviceMin)
  assert.match(
    step(used, 'status:equipment').last,
    /Spares history · 1 used · 1 bought for 25 zł · 0 borrowed · 0 returned or shared/,
  )
  const borrowed = step(s, 'borrowPart')
  assert.equal(borrowed.parts, 1)
  assert.equal(borrowed.totals.partsBorrowed, 1)
  const returned = step(borrowed, 'repayPart')
  assert.equal(returned.parts, 0)
  assert.equal(returned.totals.partsGiven, 1)
  assert.equal(returned.near.due, -1)
  const save = fresh('home', 'Lublin-18', base)
  save.path = ['part', 'borrowPart', 'repayPart']
  const replay = restore(save)
  const direct = run(begin('home', 'Lublin-18', base), ['part', 'borrowPart', 'repayPart'])
  assert.deepEqual(replay, direct)
  assert.equal(replay.totals.spareSpent, s.cfg.partPrice)
  assert.equal(replay.cash, s.cash - s.cfg.partPrice)
  assert.match(replay.last, /My debt is settled/)
  const annual = review(replay).join('\n')
  assert.match(annual, /Tools · .*0 spares used, 1 bought for 25 zł, 1 borrowed, 1 returned or shared/)
  assert.match(annual, /Garden tools · /)
})
