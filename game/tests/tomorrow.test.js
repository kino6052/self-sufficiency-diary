import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather } from '../src/simulation/state.ts'
import { run, step, priority, actions } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'

test('one choice for tomorrow costs no supplies and stays in the feed after completing it', () => {
  const save = fresh('home', 'Lublin-18')
  save.path.push('tomorrow:clear', 'end')
  const morning = restore(save)
  assert.equal(morning.left, morning.cfg.minutes)
  assert.equal(morning.intent.due, 1)
  assert.equal(priority(morning).id, 'clear')
  assert.equal(morning.beds[0].cleared, false)
  assert.match(morning.log.at(-1).text, /Clear bed/)
  const done = step(morning, 'clear')
  assert.equal(done.intent, null)
  assert.equal(done.beds[0].cleared, true)
  assert.ok(done.log.some((e) => e.kind === 'plan' && e.day === 0))
  assert.deepEqual(restore(JSON.parse(JSON.stringify(save))), morning)
})
test('an overnight planting deadline explains a blocked choice and supports changing course', () => {
  const late = run({ ...begin(), day: 43 }, ['clear', 'end', 'tomorrow:plant:potato', 'end'])
  assert.equal(late.beds[0].crop, null)
  assert.match(late.log.at(-1).text, /31 May/)
  assert.equal(priority(late).id, 'plant:potato')
  assert.throws(() => step(late, 'plant:potato'))
  const dropped = step(late, 'drop')
  assert.equal(dropped.intent, null)
  assert.throws(() => step(dropped, 'drop'))
})
test('a postponed job survives the weekly routine and does not advance past the next decision', () => {
  const s = run(begin(), ['tomorrow:read', 'until'])
  assert.equal(s.day, 1)
  const tomorrow = step(s, 'later')
  assert.equal(tomorrow.intent.due, 2)
  assert.equal(step(tomorrow, 'until').day, 2)
  const week = step(tomorrow, 'week')
  assert.deepEqual(week, run(tomorrow, Array(7).fill('end')))
  assert.equal(priority(week).id, 'read')
  assert.equal(step(week, 'read').intent, null)
})
test('preserving the reason when conditions change never assigns a replacement plot', () => {
  const s = run(begin(), ['tomorrow:clear', 'select:1', 'end'])
  assert.match(s.log.at(-1).text, /changed/)
  assert.notEqual(priority(s)?.id, 'clear')
  assert.throws(() => step(s, 'tomorrow:made-up'))
})
test('a forecast is an estimate made before closing. It never changes the weather.', () => {
  const s = begin('home', 'Lublin-18')
  const checked = step(s, 'forecast')
  assert.ok(checked.left < s.left)
  assert.throws(() => step(checked, 'forecast'))
  const a = step(checked, 'end'),
    b = step(s, 'end')
  assert.deepEqual(weather(a), weather(b))
  assert.ok(a.log.some((e) => e.day === 0 && e.text.includes('forecast')))
  assert.ok(a.log.some((e) => e.day === 1 && e.text.includes('°C')))
  assert.ok(
    !actions(begin('home', 'Lublin-18', { cell: false })).find(
      (a) => a.id === 'forecast' && !a.block,
    ),
  )
})
test('work ahead leaves a scheduled chore to the player', () => {
  const s = run(begin('home', 'Lublin-18', { water: 12 }), ['tomorrow:pump', 'until'])
  assert.equal(s.day, 1)
  assert.equal(s.totals.drawn, 0)
  assert.equal(s.intent.id, 'pump')
  assert.equal(step(s, 'pump').intent, null)
})
