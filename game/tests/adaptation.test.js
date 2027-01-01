import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { effort } from '../src/simulation/effort.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
const home = (startingFitness = 40) =>
  begin('home', 'Lublin-18', {
    startingFitness,
    minutes: 600,
    groceries: 60,
    tank: 600,
    water: 550,
  })
const active = (n) => Array(n).fill(['wood', 'read', 'end']).flat()
test('tolerance builds slowly and makes the same job easier', () => {
  const s = home(),
    a = run(s, active(1)),
    b = run(a, active(27))
  assert.ok(a.mind.tolerance > 0 && a.mind.tolerance < 5)
  assert.ok(b.mind.tolerance > a.mind.tolerance && b.mind.tolerance < 100)
  assert.ok(b.mind.fitness > s.mind.fitness)
  assert.ok(effort(step(b, 'wood')).load < effort(step(s, 'wood')).load)
  assert.match(step(b, 'status:mind').last, /Fitness .*tolerance/i)
})
test('a normal break preserves adaptation, inactivity slowly unwinds it', () => {
  const trained = run(home(), active(20))
  const rested = run(trained, Array(trained.cfg.restGraceDays).fill('end'))
  assert.equal(rested.mind.tolerance, trained.mind.tolerance)
  assert.equal(rested.mind.fitness, trained.mind.fitness)
  const idle = step(rested, 'end')
  assert.ok(
    idle.mind.tolerance < rested.mind.tolerance &&
      idle.mind.tolerance > rested.mind.tolerance * 0.9,
  )
  assert.ok(idle.mind.fitness < rested.mind.fitness)
  assert.equal(run(idle, Array(200).fill('end')).mind.tolerance, 0)
})
test('fitness affects adaptation but makes no difference to mistakes or shortages', () => {
  const fit = run(home(90), active(10)),
    less = run(home(10), active(10))
  assert.ok(fit.mind.tolerance > less.mind.tolerance)
  for (const s of [fit, less]) {
    s.mind.mistakes = 1
    assert.equal(effort(s).load, 0.8)
  }
})
test('routine housework alone cannot maintain full conditioning and exhaustion earns no bonus', () => {
  const s = home()
  s.cfg.upkeep = true
  s.mind.tolerance = 50
  assert.ok(run(s, Array(14).fill('end')).mind.tolerance < 50)
  s.fatigue = 4
  assert.equal(run(s, active(1)).mind.tolerance, 50)
})
test('old saves keep past days intact and start adapting after the transition', () => {
  const save = fresh('home', 'Lublin-18', { minutes: 600 })
  delete save.config.adaptiveStress
  save.path = active(5)
  const before = restore(save)
  assert.equal(before.mind.tolerance, 0)
  save.path.push('book:adapt', ...active(3))
  const after = restore(save)
  assert.ok(after.mind.tolerance > 0)
  assert.deepEqual(after.log.slice(0, before.log.length), before.log)
  assert.deepEqual(restore(save), after)
})
test('one burst per week cannot build as much conditioning as regular activity', () => {
  const sparse = run(
    home(),
    Array(6)
      .fill([...active(1), ...Array(6).fill('end')])
      .flat(),
  )
  const steady = run(home(), active(6))
  assert.ok(sparse.mind.tolerance < steady.mind.tolerance / 2)
  assert.ok(sparse.mind.fitness < steady.mind.fitness)
})

test('the same stressed worker can drop fieldwork and recover, but still needs water', () => {
  const s = run(home(), active(10))
  s.mind.stress = 4
  const rest = run(s, ['read', 'end'])
  const busy = run(s, ['wood', 'clear', 'end'])
  assert.ok(rest.mind.stress < busy.mind.stress)
  assert.equal(rest.mind.tolerance, s.mind.tolerance)
  assert.ok(run(rest, Array(14).fill('end')).mind.tolerance < rest.mind.tolerance)
  s.water = 0
  const unmet = run(s, ['read', 'end'])
  assert.ok(unmet.mind.stress > rest.mind.stress)
  assert.ok(unmet.totals.thirst > 0)
})
