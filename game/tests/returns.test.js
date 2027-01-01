import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { run, step } from '../src/simulation/engine.ts'
import { nutrition } from '../src/simulation/nutrition.ts'
import { returnNote } from '../src/simulation/returns.ts'

const year = (points, hours, quiet = 200) => ({
  foodShare: points / 100,
  gardenMinutes: hours * 60,
  quiet,
})
test('extra effort is compared with the previous cost per point, not a 75% target', () => {
  const note = returnNote([year(75, 150), year(77, 190, 181)])
  assert.match(note, /diminishing returns/i)
  assert.match(note, /40 more garden hours/)
  assert.match(note, /20 h per point/)
  assert.match(note, /19 fewer quiet evenings/)
  assert.doesNotMatch(returnNote([year(75, 150), year(85, 160)]), /diminishing returns/i)
  assert.match(returnNote([year(30, 60), year(32, 100)]), /diminishing returns/i)
})
test('stalls, reversals, lighter years and missing baselines do not invent a marginal rate', () => {
  for (const pair of [
    [year(0, 0), year(5, 10)],
    [year(55, 100), year(55, 150)],
    [year(55, 100), year(50, 150)],
    [year(55, 100), year(60, 90)],
  ]) {
    const note = returnNote(pair)
    assert.doesNotMatch(note, /NaN|Infinity|h per point/)
  }
  assert.match(returnNote([year(55, 100), year(55, 150)]), /no gain/i)
  assert.match(returnNote([year(55, 100), year(60, 90)]), /10 fewer garden hours/)
})
test('year entries and the balance compare completed years only and respect mental load settings', () => {
  const s = begin('home', 'Lublin-18', { mentalLoad: false })
  assert.match(step(s, 'status:balance').last, /diminishing returns/i)
  const a = run(s, Array(365).fill('book:day'))
  assert.equal(a.years[0].foodShare, nutrition(a).home)
  assert.equal(
    a.years[0].gardenMinutes,
    a.field.minutes.reduce((n, m) => n + m, 0),
  )
  assert.equal(a.years[0].quiet, null)
  const b = run(a, Array(365).fill('book:day'))
  const note = returnNote(b.years)
  assert.ok(note.length > 0 && b.last.includes(note))
  assert.doesNotMatch(note, /quiet evenings/)
  assert.ok(step(step(b, 'end'), 'status:balance').last.includes(note))
})
