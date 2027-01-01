import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { run, step } from '../src/simulation/engine.ts'
import { outlook } from '../src/simulation/mind.ts'
import { seminars } from '../src/simulation/seminars.ts'
const home = (edits = {}) =>
  begin('home', 'Lublin-18', {
    upkeep: true,
    minutes: 600,
    tank: 500,
    water: 350,
    groceries: 25,
    signalLoss: 0,
    outage: 0,
    ...edits,
  })
test('ordinary housework leaves a little stress, laundry and cleaning add more', () => {
  const s = home()
  const day = step(s, 'end')
  assert.ok(day.mind.stress > 0 && day.mind.stress < 1)
  assert.equal(run(home(), ['read', 'end']).mind.stress, 0)
  assert.equal(step(home({ houseworkMin: 0 }), 'end').mind.stress, 0)
  s.dirt = 2
  s.home.grime = 5
  const washed = step(s, 'wash'),
    clean = step(washed, 'home:clean')
  assert.ok(outlook(washed).tomorrow > outlook(s).tomorrow)
  assert.ok(outlook(clean).tomorrow > outlook(washed).tomorrow)
  assert.match(step(clean, 'status:mind').last, /dishes/)
  assert.equal(step(clean, 'end').mind.stress, outlook(clean).tomorrow)
})
test('outdoor tasks share an outing until I go back inside', () => {
  const a = run(home(), ['wood', 'clear'])
  assert.equal(a.mind.outings, 1)
  const b = run(home(), ['wood', 'read', 'clear'])
  assert.equal(b.mind.outings, 2)
  assert.ok(outlook(a).tomorrow > outlook(home()).tomorrow)
  assert.equal(step(b, 'end').mind.outings, 0)
  assert.deepEqual(step(b, 'status:balance').mind, b.mind)
})
test('a mistaken answer adds strain even when corrected', () => {
  const x = seminars[0]
  const s = run(home(), ['seminar:save', 'seminar:' + x.id])
  const wrong = step(s, 'answer:' + x.id + ':' + (1 - x.correct))
  const correct = 'answer:' + x.id + ':' + x.correct
  assert.ok(run(wrong, [correct, 'end']).mind.stress > run(s, [correct, 'end']).mind.stress)
  assert.equal(wrong.mind.mistakes, 1)
})
test('a break helps after a long day and switching off mental load still works', () => {
  const s = home()
  s.mind.stress = 2
  const after = step(s, 'wood')
  assert.ok(outlook(step(after, 'film')).tomorrow < outlook(after).tomorrow)
  assert.equal(run(home({ mentalLoad: false }), ['wood', 'end']).mind.stress, 0)
})
test('a second pump trip counts when the first draw fills only drinking water', () => {
  const s = home({ water: 0, pumpL: 50, drinkTank: 60, drinking: 20, grid: true })
  s.home.result = 'clear'
  const a = step(s, 'book:goalDay')
  assert.equal(a.totals.thirst, 0)
  assert.equal(a.totals.drawn, 100)
})
test('a lost tray is a setback on the day it fails', () => {
  const s = run(home({ microgreens: true }), ['tech:tray', 'end', 'end'])
  const lost = step(s, 'end')
  assert.ok(lost.mind.stress > run(s, ['tech:mist', 'end']).mind.stress)
  assert.equal(lost.tech.tray, 0)
})
