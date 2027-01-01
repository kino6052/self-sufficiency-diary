import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { restore } from '../src/simulation/saves.ts'
import { run } from '../src/simulation/engine.ts'

const load = (name) =>
  JSON.parse(readFileSync(new URL('./fixtures/' + name, import.meta.url), 'utf8'))

test('a synthetic pre-change save replays its planned action, bill, failure and adaptation', () => {
  const save = load('pre-change-save.json')
  const expected = load('pre-change-state.json')
  const s = restore(save)
  const continuous = run(restore({ ...save, path: [] }), save.path)
  assert.deepEqual(s, continuous)
  assert.equal(s.day, expected.day)
  assert.equal(s.cash, expected.cash)
  assert.equal(s.pump, expected.pump)
  assert.equal(s.totals.breakdowns, expected.breakdowns)
  assert.equal(s.totals.billed, expected.billed)
  assert.equal(s.totals.paid, expected.paid)
  assert.equal(s.cfg.adaptiveStress, expected.adaptive)
  assert.equal(s.cfg.fuelReserveDays, expected.reserve)
  assert.equal(s.intent?.id, expected.intent)
  assert.equal(s.cfg.helperDays, expected.helperDays)
  assert.equal(s.cfg.helperMinutes, expected.helperMinutes)
  assert.equal(s.helper.available, expected.helperAvailable)
  assert.equal(s.totals.meals, expected.meals)
  assert.equal(s.totals.short, expected.short)
  assert.equal(s.water, expected.water)
  assert.equal(
    s.food.reduce((sum, food) => sum + food.kg, 0),
    expected.food,
  )
})

test('invalid saves and interrupted copies leave the source state untouched', () => {
  const save = load('pre-change-save.json')
  const copy = structuredClone(save)
  const s = restore(save)
  const before = JSON.stringify(s)
  assert.throws(() => restore({ ...save, version: 2 }), /Unreadable diary/)
  assert.throws(() => restore({ ...save, path: 'end' }), /Unreadable diary/)
  assert.throws(() => restore({ ...save, notes: { day: 'note' } }), /Unreadable diary/)
  assert.throws(() => restore(save, 'practice'), /Wrong diary type/)
  assert.throws(() => JSON.parse('{"version":1'), SyntaxError)
  assert.equal(JSON.stringify(s), before)
  assert.deepEqual(save, copy)
})

test('historical reader pages retain the original choices before continuation', () => {
  for (const name of ['b0546d6', 'cfb74db']) {
    const { save, expected } = load(name + '.json')
    const s = restore(save)
    for (const [key, value] of Object.entries(expected)) assert.deepEqual(s[key], value)
    if (name === 'b0546d6') save.path.push('study:backup')
    const previous = restore(save)
    const continued = {
      ...save,
      rules: 3,
      history: save.path.length,
      path: [...save.path, 'book:goal'],
    }
    assert.deepEqual(restore(JSON.parse(JSON.stringify(continued))), run(previous, ['book:goal']))
    assert.equal(continued.notes[10], 'Check pump')
  }
})

test('mixed old settings require a complete replay preview before choosing a reader', () => {
  const { save } = load('cfb74db.json')
  delete save.config.helperDays
  assert.throws(() => restore(save), /Choose a historical reader/)
  assert.equal(restore({ ...save, legacy: 1 }).cash, 185)
  assert.equal(restore({ ...save, legacy: 2 }).cash, 280)
})
