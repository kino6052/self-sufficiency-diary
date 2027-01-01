import { fresh, restore } from '../src/simulation/saves.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { actions, step } from '../src/simulation/engine.ts'
import { outlook } from '../src/simulation/mind.ts'

function garden(options = {}) {
  const s = step(
    begin('home', 'Lublin-18', {
      upkeep: true,
      mentalLoad: true,
      cash: 3000,
      minutes: 900,
      water: 120,
      dripLife: 2,
      dripExtension: 2,
      bedCount: 3,
      rainChance: 0,
      outage: 0,
      ...options,
    }),
    'tech:lines',
  )
  for (const b of s.beds) {
    b.crop = 'bean'
    b.wet = 0
    b.days = 60
  }
  return s
}
function pass(s) {
  for (const b of s.beds) b.wet = 0
  return step(s, 'tech:run')
}
test('preventive coupling work saves time, a flush alone never repairs wear', () => {
  const worn = pass(garden({ dripRuns: 1 }))
  assert.ok(outlook(worn).open.includes('irrigation maintenance'))
  const flushed = step(worn, 'tech:flush')
  assert.equal(flushed.tech.life, 1)
  const early = step(flushed, 'tech:mend')
  assert.equal(early.tech.life, 3)
  assert.equal(early.cash, flushed.cash - worn.cfg.dripRepairCost)
  const failed = pass(flushed)
  assert.equal(failed.tech.life, 0)
  assert.ok(!actions(failed).some((a) => a.id === 'tech:flush' || a.id === 'tech:run'))
  const late = step(failed, 'tech:mend')
  assert.ok(failed.left - late.left > flushed.left - early.left)
  assert.equal(late.tech.runs, 0)
  assert.equal(late.tech.life, 2)
})
test('a second failure needs replacement or retirement and manual watering protects the house', () => {
  const s = pass(pass(step(pass(garden({ dripLife: 1 })), 'tech:mend')))
  assert.throws(() => step(s, 'tech:mend'))
  const replaced = step(s, 'tech:replace')
  assert.equal(replaced.cash, s.cash - s.cfg.dripPrice)
  assert.equal(replaced.tech.life, 1)
  assert.equal(replaced.tech.passes, 3)
  const retired = step(s, 'tech:retire')
  assert.ok(!outlook(retired).open.includes('irrigation maintenance'))
  retired.beds[0].wet = 0
  retired.water = retired.cfg.use - retired.cfg.drinkUse + retired.cfg.bedWater - 1
  assert.throws(() => step(retired, 'irrigate'), /house/)
})
test('autopilot retires worn lines that cannot save time and leaves them retired', () => {
  const s = pass(garden({ dripLife: 1, dripBeds: 1, smartGarden: true }))
  s.beds[0].wet = 0
  const next = step(s, 'book:day')
  assert.ok(next.tech.retired)
  assert.equal(next.tech.dripSpent, s.tech.dripSpent)
  assert.equal(next.tech.repairs, s.tech.repairs)
  assert.equal(step(next, 'book:day').tech.runs, -1)
})

test('a blackout stalls dry beds unless I spend time watering by hand', () => {
  const s = garden({ grid: true, outage: 100, charge: 0, solar: 0, fieldRisks: false })
  assert.throws(() => pass(s), /Wh/)
  const missed = step(s, 'end')
  const manual = step(s, 'irrigate')
  assert.equal(manual.left, s.left - s.cfg.handWaterMin)
  const saved = step(manual, 'end')
  assert.equal(missed.beds[0].cause, 'dry')
  assert.notEqual(saved.beds[0].cause, 'dry')
  assert.equal(missed.field.dryDays, saved.field.dryDays + 1)
  assert.equal(saved.tech.life, s.cfg.dripLife)
})
test('autopilot services useful lines and keeps money for essentials', () => {
  const s = pass(garden())
  assert.equal(step(s, 'book:day').tech.repairs, 1)
  const expensive = pass(garden({ dripRepairCost: 3000 }))
  assert.equal(step(expensive, 'book:day').tech.repairs, 0)
})
test('older diaries keep their original irrigation schedule', () => {
  const save = fresh('home', 'Lublin-18', { upkeep: true, minutes: 600, cash: 1000 })
  delete save.config.dripLife
  save.path = ['tech:lines']
  const s = restore(save)
  assert.equal(s.cfg.dripLife, 0)
  assert.doesNotMatch(step(s, 'status:fieldwork').last, /hose life/)
})
test('time comparison charges fitting and service, and counts only the beds reached', () => {
  const s = garden({ dripLife: 2, dripRuns: 1 })
  s.beds[2].wet = 2
  const a = step(s, 'tech:run')
  const b = step(step(a, 'tech:mend'), 'tech:flush')
  const c = b.cfg
  assert.equal(b.tech.dripMinutes, c.dripFitMin + c.dripMin + c.dripRepairMin + c.flushMin)
  assert.equal(b.tech.dripSpent, c.dripPrice + c.dripRepairCost)
  assert.equal(b.tech.handEstimate, 2 * c.handWaterMin)
  assert.match(step(b, 'status:fieldwork').last, /40 min by hand/)
})
test('autopilot uses actual workload at replacement even when a full pass would save time', () => {
  const s = pass(pass(step(pass(garden({ dripLife: 1 })), 'tech:mend')))
  assert.ok(s.tech.dripMinutes >= s.tech.handEstimate)
  assert.equal(step(s, 'book:day').tech.retired, true)
  const cheap = pass(
    pass(
      step(
        pass(garden({ dripLife: 1, dripFitMin: 1, dripRepairMin: 1, dripFailureMin: 1 })),
        'tech:mend',
      ),
    ),
  )
  assert.equal(step(cheap, 'book:day').tech.replacements, 1)
})

test('the drip report separates actual cost and time from the estimated hand-watering time', () => {
  const s = pass(garden({ dripLife: 2 }))
  const report = step(s, 'status:fieldwork').last
  assert.match(report, /Drip since arrival · \d+ zł · \d+ min including setup and service · estimated \d+ min by hand/)
});
