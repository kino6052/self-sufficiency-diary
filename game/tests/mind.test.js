import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { step, run, priority } from '../src/simulation/engine.ts'
import { outlook } from '../src/simulation/mind.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
function calm() {
  return begin('home', 'Lublin-18', {
    minutes: 600,
    tank: 500,
    water: 450,
    groceries: 30,
    fuel: 80,
    rainChance: 0,
  })
}
test('unfinished obligations can keep me awake after a physically easy day', () => {
  const s = calm()
  s.arrears = 50
  s.pump = 0
  const view = outlook(s)
  const next = step(s, 'end')
  assert.equal(view.tomorrow, next.mind.stress)
  assert.ok(next.mind.stress > 0)
  assert.equal(next.fatigue, 0)
  assert.equal(next.mind.evenings.at(-1), false)
  assert.match(step(next, 'status:mind').last, /pump/i)
})
test('one plan and a real break ease pressure without fixing the pump', () => {
  const s = calm()
  s.mind.stress = 3
  s.pump = 0
  s.promise = s.day + 1
  s.storeLeft = 80
  const rest = run(s, ['think', 'read', 'end'])
  assert.ok(rest.mind.stress < step(s, 'end').mind.stress)
  assert.equal(rest.pump, 0)
  assert.equal(rest.storeLeft, 80)
  assert.equal(rest.mind.evenings.at(-1), false)
})
test('quiet evenings restore attention and reporting is free', () => {
  const s = calm()
  s.mind.stress = 4
  const next = run(s, ['read', 'end', 'end', 'end'])
  assert.equal(next.mind.stress, 0)
  assert.ok(next.mind.evenings.includes(true))
  assert.deepEqual(step(next, 'status:mind').mind, next.mind)
})
test('one growing task counts once regardless of bed count', () => {
  const s = calm()
  s.beds[0].crop = 'bean'
  const a = outlook(s)
  s.beds = Array(93).fill(s.beds[0])
  assert.deepEqual(outlook(s), a)
})
test('new and legacy schedules replay deterministically', () => {
  const save = fresh('home', 'Lublin-18')
  save.path = Array(40).fill('book:goalDay')
  const s = restore(save)
  assert.equal(s.mind.evenings.length, 30)
  assert.deepEqual(restore(save), s)
  delete save.config.mentalLoad
  assert.equal(restore(save).mind.evenings.length, 0)
})
test('switching between responsibilities costs attention even when jobs are complete', () => {
  const s = calm()
  s.today = ['plant:bean', 'field:weed', 'irrigate', 'plant:bean']
  assert.equal(outlook(s).domains.length, 1)
  assert.equal(outlook(s).tomorrow, 0)
  s.today.push('pump', 'tech:tend', 'portion')
  assert.equal(outlook(s).tomorrow, 1)
  assert.equal(outlook(step(s, 'read')).tomorrow, 0)
})
test('overloaded reader protects a quiet evening and defers extra study', () => {
  const s = calm()
  s.mind.stress = 3
  const next = step(s, 'book:goalDay')
  assert.ok(next.totals.leisure > 0)
  assert.equal(next.read.length, 0)
  assert.ok(next.mind.stress < s.mind.stress)
})
test('even a tended rack stays on my mind without a break from daily checks', () => {
  const s = calm()
  s.tech.rack = true
  s.tech.tended = true
  s.mind.watchDays = s.cfg.strainDays - 1
  assert.ok(outlook(s).alwaysOn)
  assert.equal(outlook(s).quiet, false)
  const rest = step(s, 'read')
  assert.equal(outlook(rest).quiet, true)
  assert.equal(step(rest, 'end').mind.watchDays, 0)
})

test('manual suggestions put basic needs before switching off', () => {
  const s = step(calm(), 'end')
  s.mind.stress = 3
  assert.equal(priority(s).id, 'read')
  s.water = 0
  assert.equal(priority(s).id, 'pump')
})
