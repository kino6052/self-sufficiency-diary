import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather } from '../src/simulation/state.ts'
import { step } from '../src/simulation/engine.ts'
import { condition } from '../src/simulation/condition.ts'

test('a shortage is a warning until night, then affects health until recovery', () => {
  const s = begin()
  s.food = []
  s.water = 0
  s.fuel = 20
  assert.equal(s.health, 5)
  assert.match(condition(s).trouble.join(' '), /water/i)
  const next = step(s, 'end')
  assert.equal(next.health, 3)
  assert.deepEqual(next.missed, ['food', 'water'])
  next.food = begin().food
  next.water = next.cfg.tank
  assert.equal(step(next, 'end').health, 4)
  assert.equal(step(s, 'week').health, 0)
})
test('fatigue reports lost time and the same next morning value as day close', () => {
  const s = begin()
  s.fatigue = 3
  s.left = 15
  s.dirt = 4
  s.lonely = 8
  s.interruptions.push({ system: 'road', from: 0, until: 1 })
  const view = condition(s)
  assert.equal(view.lost, 45)
  assert.equal(view.tomorrow, step(s, 'end').fatigue)
  assert.match(view.trouble.join(' '), /30 min/)
  assert.match(view.trouble.join(' '), /8 days/)
  assert.ok(view.weather.includes(weather(s).temp + ' °C'))
})
