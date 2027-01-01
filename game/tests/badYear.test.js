import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fresh, restore } from '../src/simulation/saves.ts'
import { run, step } from '../src/simulation/engine.ts'

const setup = {
  upkeep: true,
  autoProjects: true,
  microgreens: true,
  minutes: 600,
  cash: 6000,
  wellCase: 1,
  signalLoss: 0,
  seasonChance: 20,
}
const days = (n) => Array(n).fill('book:goalDay')

test('a bad-year comparison stays out of the real diary and repeats unchanged', () => {
  const save = fresh('home', 'Lublin-18', setup)
  const s = restore(save)
  s.parts = 0
  const before = structuredClone(s)
  const one = run(s, ['resilience:compare'])
  assert.equal(one.day, before.day)
  assert.equal(one.left, before.left)
  assert.equal(one.cash, before.cash)
  assert.deepEqual(one.totals, before.totals)
  assert.deepEqual(one.money, before.money)
  assert.equal(one.log.length, before.log.length + 1)
  const text = one.log.at(-1).text
  assert.match(text, /Bad year · next 365 days/)
  for (const label of ['Delayed deliveries', 'Unavailable paid work', 'Broken pump'])
    assert.ok(text.includes(label))
  assert.match(text, /first need|beyond baseline/)
  assert.match(text, /reserve/)
  assert.match(text, /paid work/)
  assert.match(text, /Preventive decision · keep one spare for the pump or valve/)
  assert.match(text, /fits the cash above the household reserve/)
  assert.match(text, /Not priced this year · dental care, seasonal illness, mental health, coping, accidents and fires/)
  const two = run(one, ['resilience:compare'])
  assert.equal(two.day, one.day)
  assert.equal(two.cash, one.cash)
  assert.deepEqual(two.totals, one.totals)
  assert.equal(two.log.length, one.log.length + 1)
  assert.equal(two.log.at(-1).text, text)
})

test('an interrupted signal blocks paid work but the offline diary still advances and can be reviewed', () => {
  const s = restore(fresh('home', 'Lublin-18', setup))
  s.interruptions.push({ system: 'cell', from: s.day, until: s.day + 2 })
  assert.throws(() => step(s, 'work'), /No signal/)
  const next = run(s, ['book:goalDay'])
  assert.equal(next.day, s.day + 1)
  assert.equal(next.totals.earned, s.totals.earned)
  const reviewed = run(next, ['money:compare'])
  assert.equal(reviewed.day, next.day)
  assert.equal(reviewed.cash, next.cash)
  assert.match(reviewed.log.at(-1).text, /Purchase comparison/)
})

test('the annual report and release notes name the costs that are still missing', () => {
  const s = run(restore(fresh('home', 'Lublin-18', setup)), days(365))
  assert.ok(
    s.log.some(
      (entry) =>
        entry.text.includes('My beds supplied') &&
        entry.text.includes('Not priced this year · dental care, seasonal illness, mental health, coping, accidents and fires'),
    ),
  )
  const notes = readFileSync(new URL('../RELEASE-NOTES.md', import.meta.url), 'utf8')
  for (const cost of ['dental care', 'seasonal illness', 'mental health', 'coping', 'accidents', 'fires'])
    assert.match(notes, new RegExp(cost, 'i'))
})
