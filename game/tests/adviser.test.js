import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { actions, step, run } from '../src/simulation/engine.ts'
import { advice, consult } from '../src/simulation/adviser.ts'
import { fresh, restore } from '../src/simulation/saves.ts'

const startOptions = {
  upkeep: true,
  well: true,
  minutes: 900,
  cash: 10000,
  rainChance: 0,
  signalLoss: 0,
  outage: 0,
  cell: true,
  wellCase: 1,
  testDays: 1,
  water: 120,
}
const start = (options = {}) => begin('home', 'Lublin-18', { ...startOptions, ...options })
const view = (s) => consult(s, actions(s))

test('two wells with the same observations and different hidden sources give one consultation', () => {
  const shared = start()
  const hidden = structuredClone(shared)
  hidden.home.source = 2
  assert.deepEqual(actions(shared), actions(hidden))
  assert.deepEqual(advice(shared), advice(hidden))
  const a = view(shared),
    b = view(hidden)
  assert.deepEqual(a, b)
  assert.equal(a.question, b.question)
  assert.equal(a.next.id, 'well:test')
  assert.ok(a.known.length)
  assert.ok(a.unknown.length)
})

test('the evidence boundary excludes private diary text and debug fields', () => {
  const clean = start()
  const dirty = structuredClone(clean)
  dirty.debug = true
  dirty.home.source = 2
  dirty.reference = 'private guess'
  dirty.answers.push('a private assistant answer')
  dirty.log.push({ day: 0, text: 'my private worry about the well', kind: 'private' })
  assert.deepEqual(view(dirty), view(clean))
  assert.doesNotMatch(JSON.stringify(view(dirty)), /private worry|private guess/)
})

test('only dated observations, saved references and known equipment enter the answer', () => {
  const read = step(start(), 'learn:water')
  const c = view(read)
  for (const item of c.known) {
    assert.ok(item.when, item.label)
    assert.ok(['observation', 'reference', 'equipment'].includes(item.kind), item.kind)
  }
  assert.ok(c.known.some((x) => x.kind === 'reference' && /well/i.test(x.value)))
  assert.ok(c.known.some((x) => x.kind === 'equipment' && /Pump/i.test(x.label)))
  assert.ok(c.known.some((x) => x.kind === 'observation' && /Water reserve/.test(x.label)))
  assert.ok(c.unknown.some((x) => /No lab test/.test(x)))
  assert.match(c.answer, /no lab report has cleared it/i)
})

test('one available next check reuses lab, treatment, retest, bore and bought supply actions', () => {
  const options = actions(start())
  const c = consult(start(), options)
  const lab = options.find((x) => x.id === c.next.id)
  assert.equal(c.next.id, 'well:test')
  assert.equal(c.next.cost, lab.cost)
  assert.equal(c.next.min, lab.min)
  assert.ok(c.next.preview)
  const cases = {
    untested: 'well:test',
    metals: 'well:filter',
    verify: 'well:test',
    spent: 'well:replace',
    failed: 'well:bore',
  }
  for (const [result, id] of Object.entries(cases)) {
    const s = start()
    s.home.result = result
    const pick = view(s).next
    assert.equal(pick?.id, id, result)
    const action = actions(s).find((x) => x.id === id)
    assert.ok(action && !action.block, result)
  }
  const poor = start({ cash: 50 })
  assert.equal(view(poor).next.id, 'well:buy')
})

test('a suggestion alone cannot certify the water, and the lab result is preserved with changes', () => {
  const s = start()
  const answered = step(s, 'advice')
  assert.equal(answered.home.result, 'untested')
  assert.match(answered.last, /Next check: Send a water sample to the lab/i)
  const oldAnswer = answered.consultations[0].answer
  assert.ok(answered.log.some((entry) => entry.text.includes(oldAnswer)))
  const report = run(answered, ['well:test', 'end'])
  assert.equal(report.home.result, 'clear')
  const later = step(report, 'advice')
  assert.equal(later.consultations.length, 2)
  assert.deepEqual(later.consultations[0], answered.consultations[0])
  assert.notEqual(later.consultations[1].answer, oldAnswer)
  assert.ok(later.consultations[1].changed.some((line) => /Situation now: Lab passed/.test(line)))
  assert.match(later.consultations[1].answer, /lab passed/i)
  assert.ok(later.log.some((entry) => entry.text.includes(oldAnswer)))
  assert.ok(later.log.some((entry) => entry.text.includes('Next check')))
})

test('stale, missing and contradictory evidence are marked, and retest becomes available', () => {
  const stale = start()
  stale.home.result = 'clear'
  stale.day = 200
  stale.home.reportDay = 0
  const old = view(stale)
  assert.equal(old.stale, true)
  assert.match(old.answer, /older than 180 days/i)
  assert.ok(old.known.some((x) => x.label === 'Water report' && x.stale))
  assert.equal(old.next.id, 'well:test')
  const missing = start()
  missing.home.result = 'clear'
  missing.home.reportDay = -1
  assert.ok(view(missing).conflicts.some((line) => /without the date/.test(line)))
  const contradictory = start()
  contradictory.home.result = 'treated'
  contradictory.home.life = 0
  assert.ok(view(contradictory).conflicts.some((line) => /no capacity/.test(line)))
})

test('no connection, no power and a tested local model are distinct', () => {
  const offline = start({ cell: false })
  assert.ok(actions(offline).find((x) => x.id === 'advice').block)
  assert.equal(view(offline).next.id, 'well:buy')
  const local = start({ cell: false })
  local.desk.model = 'ready'
  assert.equal(actions(local).find((x) => x.id === 'advice').block, '')
  const dark = start({ outage: 100 })
  dark.charge = 5
  dark.desk.model = 'ready'
  assert.match(actions(dark).find((x) => x.id === 'advice').block, /No laptop power/)
  assert.equal(view(dark).known.some((x) => /grid off/i.test(x.value)), true)
})

test('the advice and its preserved history replay from a save', () => {
  const save = fresh('home', 'Lublin-18', startOptions)
  save.path = ['advice', 'well:test', 'end', 'advice']
  const s = restore(save)
  assert.equal(s.consultations.length, 2)
  assert.deepEqual(restore(save), s)
})
