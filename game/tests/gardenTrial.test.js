import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { choices } from '../src/simulation/actions.ts'
import { largeGarden, limitingFactor, ogorodPlan, yieldEvidence } from '../src/simulation/growingPlan.ts'
import { land } from '../src/simulation/ogorod.ts'
import { fresh, restore } from '../src/simulation/saves.ts'

test('own harvests replace planning estimates and crop units stay separate', () => {
  const s = begin('home', 'Lublin-18', {
    soil: 2,
    cropDays: 30,
    rainChance: 100,
    fieldRisks: false,
    cash: 600,
    groceries: 5,
  })
  const lifted = step(run(s, ['clear', 'plant:potato', ...Array(35).fill('end')]), 'lift:0')
  const potato = yieldEvidence(lifted).find((e) => e.crop === 'potato')
  assert.equal(potato.observations, 1)
  assert.ok(potato.kgPerBed > 0)
  assert.ok(potato.kgPerM2 > 0)
  assert.equal(potato.uncertain, false)
  const carrot = yieldEvidence(lifted).find((e) => e.crop === 'carrot')
  assert.equal(carrot.uncertain, true)
  assert.match(carrot.reason, /No harvest in the last year/)
  const old = structuredClone(lifted)
  old.yields[0].day = old.day - 366
  assert.equal(yieldEvidence(old).find((e) => e.crop === 'potato').observations, 0)
  const failed = structuredClone(lifted)
  failed.yields.push({ day: failed.day, crop: 'carrot', kg: 5, stored: 0, area: 10, source: 'bed' })
  const crop = yieldEvidence(failed).find((e) => e.crop === 'carrot')
  assert.equal(crop.uncertain, true)
  assert.match(crop.reason, /All 5 kg stayed in the field or exceeded storage/)
})
test('reserved land, access, orchard and greywater are named before percentages', () => {
  const room = begin('home', 'Lublin-18', { ...ogorodPlan, cash: 1900 })
  assert.equal(land(room).remaining, 800)
  assert.equal(limitingFactor(room).factor, 'none')
  assert.match(limitingFactor(room).line, /m² free after the house, paths, beds, orchard/)
  assert.match(limitingFactor(room).line, /greywater allocation/)
  const tight = begin('home', 'Lublin-18', { ...ogorodPlan, propertyM2: 670 })
  assert.equal(land(tight).remaining, 0)
  assert.equal(limitingFactor(tight).factor, 'land')
  assert.match(limitingFactor(tight).line, /Another bed needs 10 m²/)
})
test('the one-year trial is read-only, shows every measure and replays the accepted bed', () => {
  const config = {
    ...largeGarden,
    plotLimit: 4,
    bedCount: 2,
    cash: 600,
    groceries: 10,
    mentalLoad: true,
    pay: 500,
    jobMin: 60,
  }
  const s = begin('home', 'Lublin-18', config)
  const compared = step(s, 'garden:compare')
  assert.deepEqual({ ...compared, log: s.log, last: s.last }, s)
  const text = compared.log.at(-1).text
  assert.match(text, /Limiting factor first · No next limit/)
  assert.match(text, /Last year’s own yield/)
  for (const label of ['Keep the plan', 'Add one bed', 'Shift one bed’s area to open rows', 'Simpler mixed basket'])
    assert.ok(text.includes(label), label)
  assert.match(text, /garden h · busiest week [\d.]+ h · \d+ quiet evenings · 0 kg short · \d+ kg bought/)
  assert.match(text, /Another bed vs the plan · [+\-]?[\d.]+ food points · [+\-]?[\d.]+ zł · [+\-]?[\d.]+ garden h/)
  assert.match(text, /Simpler mixed basket · [\d.]+ fewer garden hours for the same food coverage/)
  assert.ok(choices(s).some((a) => a.id === 'expand' && !a.block))
  const accepted = step(compared, 'expand')
  assert.equal(accepted.beds.length, s.beds.length + 1)
  const save = fresh('home', 'Lublin-18', config)
  save.path = ['garden:compare', 'expand']
  const replay = restore(save)
  assert.deepEqual(replay.log, accepted.log)
  assert.deepEqual(replay.beds, accepted.beds)
})
test('no land left reports purchase or the simpler plan and accepts the row shift when possible', () => {
  const tight = begin('home', 'Lublin-18', {
    ...largeGarden,
    propertyM2: 420,
    plotLimit: 4,
    cash: 600,
    groceries: 10,
  })
  assert.equal(land(tight).remaining, 0)
  const text = step(tight, 'garden:compare').log.at(-1).text
  assert.match(text, /Limiting factor first · Land and access · 0 m² free/)
  assert.match(text, /Add one bed · not possible · No land left/)
  assert.match(text, /Shift one bed’s area to open rows · not possible/)
  assert.match(text, /No expansion fits · keep the plan and buy the shortfall/)
  assert.throws(() => step(tight, 'expand'))
  const fitting = begin('home', 'Lublin-18', {
    ...largeGarden,
    propertyM2: 480,
    plotLimit: 4,
    cash: 600,
    groceries: 10,
  })
  const accepted = step(fitting, 'plot:open')
  assert.equal(accepted.cfg.ogorod, true)
  assert.equal(accepted.cfg.plotLimit, fitting.beds.length)
  assert.equal(land(accepted).field, fitting.cfg.bedM2)
})
test('a diary saved before the yield journal still restores and replays', () => {
  const save = fresh('home', 'Lublin-18', {
    soil: 2,
    cropDays: 30,
    rainChance: 100,
    fieldRisks: false,
    cash: 600,
    groceries: 5,
  })
  delete save.config.yields
  save.path = ['clear', 'plant:potato', ...Array(35).fill('end'), 'lift:0']
  const s = restore(save)
  assert.equal(s.yields.length, 1)
  assert.equal(s.yields[0].crop, 'potato')
  assert.equal(s.yields[0].source, 'bed')
})
