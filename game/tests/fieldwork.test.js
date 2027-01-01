import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather } from '../src/simulation/state.ts'
import { actions, step, run } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { advice } from '../src/simulation/adviser.ts'
import { fieldHint, fieldReport, symptom, tend, wiltMastered } from '../src/simulation/fieldwork.ts'
import { compactGarden } from '../src/simulation/growingPlan.ts'
const cfg = {
  patchChance: 100,
  minutes: 600,
  bedCount: 1,
  soil: 2,
  rainChance: 100,
  tank: 300,
  water: 280,
  groceries: 40,
}
function planted(seed = 'Lublin-18') {
  return run(begin('home', seed, cfg), ['clear', 'plant:potato', ...Array(14).fill('end')])
}
test('identical symptoms hide different causes until inspection, including from AI', () => {
  const dry = planted()
  dry.mind.stress = 1 // Leave room on the scale to compare the two outcomes.
  const wet = structuredClone(dry)
  dry.field.issue.cause = 'soak'
  wet.field.issue.cause = 'drain'
  assert.deepEqual(actions(dry), actions(wet))
  assert.deepEqual(advice(dry), advice(wet))
  assert.notEqual(step(dry, 'field:probe').last, step(wet, 'field:probe').last)
  const guess = step(wet, 'field:soak')
  assert.equal(guess.water, wet.water - wet.cfg.bedWater)
  assert.equal(guess.field.mistakes, 0)
  assert.throws(() => step(guess, 'field:drain'))
  const lucky = step(dry, 'field:soak')
  assert.deepEqual(guess.mind, lucky.mind)
  const wrong = step(guess, 'end')
  const right = run(wet, ['field:probe', 'field:drain', 'end'])
  assert.ok(wrong.mind.stress > step(lucky, 'end').mind.stress)
  assert.equal(wrong.field.mistakes, 1)
  assert.equal(wrong.field.wastedMin, 15)
  assert.equal(wrong.field.wastedWater, wet.cfg.bedWater)
  assert.ok(wrong.field.issue)
  assert.equal(right.field.issue, null)
  assert.equal(right.field.solved, 1)
  assert.ok(right.beds[0].growth > wrong.beds[0].growth)
  assert.equal(weather(right).rain, weather(wrong).rain)
  assert.match(step(wrong, 'status:fieldwork').last, /1 mistake/)
})
test('weeding costs labour, neglect reduces growth, repeated rounds are due', () => {
  const s = planted()
  const tidy = step(s, 'field:weed')
  assert.equal(tidy.left, s.left - s.cfg.weedMin)
  assert.throws(() => step(tidy, 'field:weed'))
  const later = run(tidy, Array(15).fill('end'))
  assert.ok(actions(later).some((a) => a.id === 'field:weed'))
  assert.ok(later.field.weedMinutes > 0)
})
test('a visible problem replays without new rolls, old saves keep their old rules', () => {
  const save = fresh('home', 'Lublin-18', cfg)
  save.path = ['clear', 'plant:potato', ...Array(14).fill('end')]
  const s = restore(save)
  assert.ok(s.field.issue)
  assert.deepEqual(s, restore(JSON.parse(JSON.stringify(save))))
  delete save.config.fieldRisks
  const legacy = restore(save)
  assert.equal(legacy.field.issue, null)
  assert.ok(!actions(legacy).some((a) => a.id.startsWith('field:')))
})

test('weeds halve otherwise productive days after the grace period', () => {
  const s = planted()
  s.field.issue = null
  s.cfg.patchChance = 0
  const late = run(s, Array(3).fill('end'))
  const neglected = step(late, 'end')
  const tended = run(late, ['field:weed', 'end'])
  assert.ok(neglected.beds[0].growth > late.beds[0].growth)
  assert.ok(tended.beds[0].growth > neglected.beds[0].growth)
  assert.equal(neglected.field.stalled - tended.field.stalled, 0.5)
})
test('the reader can overgeneralize, then learns to check first', () => {
  const s = planted()
  s.field.lastFix = 'drain'
  s.field.issue.cause = 'pests'
  const wrong = step(s, 'book:goalDay')
  assert.match(wrong.last, /repeated the last fix/)
  const corrected = step(wrong, 'book:goalDay')
  assert.ok(corrected.field.studied)
  assert.equal(corrected.field.solved, 1)
  assert.equal(corrected.field.lastFix, 'pests')
  assert.ok(corrected.log.at(-1).record.some((line) => line.includes('Tiny insects')))
})
test('a long day of physical work leaves fatigue even with time still free', () => {
  const s = begin('home', 'Lublin-18', { minutes: 600, bedCount: 4 })
  const next = run(s, ['clear', 'clear', 'clear', 'clear', 'end'])
  assert.ok(next.fatigue > 0)
  assert.ok(next.left < s.cfg.minutes)
  assert.equal(next.field.minutes[0], 400)
})
test('a diary page stops for the symptom and the reader can take over before guessing', () => {
  const save = fresh('home', 'Lublin-18')
  save.path = Array(20).fill('book:goalDay')
  let page = restore(save)
  // A new garden review may stop the reader before the symptom.
  while (!page.field.issue && page.day < 27) page = step(page, 'book:goal')
  assert.equal(page.day, 23)
  assert.ok(page.field.issue)
  assert.match(page.last, /hang low/)
  assert.equal(page.field.issue.tried, null)
  assert.equal(step(page, 'until').day, page.day)
})


test('the same visible symptom has different causes, worth inspecting before acting', () => {
  const base = planted()
  const dry = structuredClone(base)
  const wet = structuredClone(base)
  dry.field.issue.cause = 'soak'
  wet.field.issue.cause = 'drain'
  assert.equal(symptom(dry), symptom(wet))
  assert.equal(fieldHint(dry), fieldHint(wet))
  assert.deepEqual(actions(dry), actions(wet))
  assert.deepEqual(advice(dry), advice(wet))
  const probe = step(dry, 'field:probe')
  assert.equal(probe.left, dry.left - dry.cfg.inspectMin)
  assert.notEqual(probe.last, step(wet, 'field:probe').last)
  const asked = step(dry, 'advice')
  assert.equal(asked.reference, 'wilt')
  assert.equal(asked.field.issue.cause, 'soak')
  const postponed = step(dry, 'end')
  assert.ok(postponed.field.issue)
  assert.equal(postponed.field.issue.age, dry.field.issue.age + 1)
  assert.equal(postponed.field.mistakes, dry.field.mistakes)
  assert.equal(postponed.field.wastedMin, dry.field.wastedMin)
})

test('the result stays hidden after a guess and costs its resources and stress once', () => {
  const s = planted()
  s.field.issue.cause = 'drain'
  s.mind.stress = 1
  const wrongGuess = step(s, 'field:soak')
  assert.match(wrongGuess.last, /tomorrow/)
  assert.equal(wrongGuess.field.issue.cause, 'drain')
  assert.equal(wrongGuess.field.issue.tried, 'soak')
  assert.equal(wrongGuess.water, s.water - s.cfg.bedWater)
  const wrong = step(wrongGuess, 'end')
  assert.equal(wrong.field.mistakes, s.field.mistakes + 1)
  assert.equal(wrong.field.wastedMin, 15)
  assert.equal(wrong.field.wastedWater, s.cfg.bedWater)
  const control = step(s, 'end')
  assert.ok(wrong.mind.stress > control.mind.stress)
  assert.match(wrong.mind.news, /replaying what went wrong/)
  const again = step(wrong, 'end')
  assert.equal(again.field.mistakes, wrong.field.mistakes)
  assert.equal(again.field.wastedMin, wrong.field.wastedMin)
  assert.equal(again.mind.news, '')
  assert.ok(again.field.issue)
})

test('a wrong repeated answer never verifies the page; a later evidenced fix does', () => {
  const s = planted()
  s.field.lastFix = 'drain'
  s.field.issue.cause = 'pests'
  const wrong = step(s, 'field:drain')
  assert.equal(wrong.field.verified.length, 0)
  const next = step(wrong, 'end')
  assert.equal(next.field.mistakes, s.field.mistakes + 1)
  assert.equal(next.field.verified.length, 0)
  assert.equal(next.field.transfers, 0)
  assert.equal(next.field.solved, s.field.solved)
  assert.match(next.field.news, /repeated the last fix/)
  assert.ok(next.field.issue)
  assert.equal(next.field.issue.cause, 'pests')
})

function solve(s) {
  const cause = s.field.issue.cause
  if (!s.field.studied) s = step(s, 'field:read')
  if (cause === 'pests') {
    if (!s.field.issue.look) s = step(s, 'field:look')
  } else if (!s.field.issue.probe) s = step(s, 'field:probe')
  s = step(s, 'field:' + cause)
  return step(s, 'end')
}

test('verified field skill transfers on fresh seeds and shows mastery', () => {
  for (const seed of ['Lublin-18', 'Lublin-21']) {
    let s = solve(planted(seed))
    assert.deepEqual(s.field.verified, ['wilt'])
    assert.equal(s.field.transfers, 0)
    for (let i = 0; i < 2; i++) {
      s = step(s, 'end')
      assert.ok(s.field.issue)
      s = solve(s)
    }
    assert.equal(s.field.transfers, 2)
    assert.equal(wiltMastered(s), true)
    s = step(s, 'end')
    assert.ok(s.field.issue)
    s = solve(s)
    assert.equal(s.field.transfers, 3)
    assert.equal(s.field.verified.length, 1)
    assert.equal(s.field.mistakes, 0)
    assert.match(fieldReport(s).join(' '), /mastered/)
  }
})

test('a tired reader may postpone field reading and still take it later', () => {
  const s = planted()
  s.field.studied = false
  s.field.mistakes = 1
  s.fatigue = 2
  const calls = []
  tend(s, weather(s).rain, (id) => {
    calls.push(id)
    return false
  })
  assert.ok(!calls.includes('field:read'))
  s.fatigue = 0
  tend(s, weather(s).rain, (id) => {
    calls.push(id)
    return false
  })
  assert.ok(calls.includes('field:read'))
  assert.ok(actions(s).some((a) => a.id === 'field:read'))
})
test('soil texture and rain trace through irrigation, growth and harvest', () => {
  const crop = (rainChance, soil) =>
    run(
      begin('home', 'Lublin-18', {
        bedCount: 1,
        cropDays: 12,
        rainChance,
        soil,
        minutes: 300,
        tank: 300,
        water: 300,
        wellCase: 1,
        seasonChance: 0,
        microgreens: false,
        autoProjects: false,
        upkeep: false,
        smartGarden: false,
      }),
      ['clear', 'plant:potato', ...Array(12).fill('book:goalDay')],
    )
  const drySand = crop(0, 1)
  const dryClay = crop(0, 3)
  const wetSand = crop(100, 1)
  const wetClay = crop(100, 3)
  assert.equal(drySand.beds[0].ready, true)
  assert.equal(drySand.totals.harvest, dryClay.totals.harvest)
  assert.ok(drySand.totals.irrigated > dryClay.totals.irrigated)
  assert.ok(wetSand.totals.harvest > wetClay.totals.harvest)
  assert.equal(wetSand.totals.irrigated, 0)
  assert.ok(wetClay.beds[0].stress > wetSand.beds[0].stress)
  assert.ok(wetSand.totals.harvest > drySand.totals.harvest)
  assert.ok(drySand.totals.irrigated > wetSand.totals.irrigated)
})

test('a reader hauls water instead of waiting for a dry well to resolve wilting', () => {
  const ui = { seasonChance: 40, microgreens: true, autoProjects: true, upkeep: true }
  const s = begin('home', 'Lublin-18', {
    ...compactGarden(1),
    ...ui,
    gardenHours: 20,
    wellCase: 0,
    soilCare: true,
    smartGarden: false,
  })
  s.day = 100
  s.field.issue = {
    beds: [0, 1],
    cause: 'soak',
    minutes: 5,
    litres: 0,
    probe: true,
    look: false,
    age: 5,
    tried: null,
  }
  s.field.studied = true
  s.field.lastFix = 'pests'
  s.field.mistakes = 1
  s.water = 10
  s.home.result = 'metals'
  s.cash = 100
  s.pump = 25
  const next = step(s, 'book:goalDay')
  assert.ok(next.totals.delivered > s.totals.delivered)
  assert.equal(next.field.issue, null)
  assert.match(next.last, /soaked the dry roots/)
})
