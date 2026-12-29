import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generate, configure } from '../../shared/world/generate.ts'
import { defaults, rota } from '../src/world/rota.ts'
import { bees, linked, training } from '../src/world/bees.ts'
const w = generate('spring 2')
const path = ['ask0', 'brief0', 'ask1', 'brief1', 'test', 'finish']
test('a finished rota advances the calendar and its favour is paid once', () => {
  const r = rota(w, path)
  const p = linked(w, [...path, 'apprentice'])
  assert.equal(p.week, 2)
  assert.equal(p.minutes, r.minutes + r.owed)
  assert.equal(p.left, defaults.weekMin - r.owed - p.garden)
  assert.equal(linked(w, [...path, 'apprentice', 'next']).week, 3)
  assert.throws(() => linked(w, ['apprentice']))
  assert.throws(() => linked(w, ['wait', 'apprentice']))
})
test('a video, AI advice and equipment cannot stand in for supervision', () => {
  const p = bees(w, ['video', 'ai', 'buy', 'wait'])
  assert.equal(p.sessions, 0)
  assert.equal(p.spent, training.kit)
  assert.ok(p.done)
  assert.throws(() => bees(w, ['ai', 'ai']))
  assert.throws(() => bees(w, ['wait', 'next']))
  assert.throws(() => bees(w, ['commit']))
})
test('weekly plans conserve time and travel even when a mentor cancels', () => {
  const results = new Set()
  for (let i = 0; i < 60; i++) {
    const world = generate('learn' + i)
    const rich = { ...defaults, weekMin: 900 }
    const p = bees(world, ['video'], rich)
    const a = bees(world, ['video', 'travel'], rich)
    const b = bees(world, ['video', 'confirm'], rich)
    assert.equal(a.sessions, Number(b.available))
    assert.equal(p.left - a.left, a.minutes - p.minutes)
    assert.equal(a.minutes - p.minutes, p.trip + a.sessions * training.lesson)
    assert.equal(
      b.actions.some((x) => x.id === 'travel'),
      b.available,
    )
    const renamed = configure(world, { grower: 'Ada', neighbour: 'Ola' })
    assert.equal(bees(renamed, ['video', 'travel'], rich).sessions, a.sessions)
    results.add(a.sessions)
  }
  assert.equal(results.size, 2)
})
test('study ends after six weeks and prompts a retrospective', () => {
  const p = bees(w, Array(6).fill('next'))
  assert.ok(p.done)
  assert.equal(p.sessions, 0)
  assert.throws(() => bees(w, Array(7).fill('next')))
})
test('confirmed learning and local questions can lead to more supervised study', () => {
  const world = generate('Lublin-17')
  const path = ['video', 'confirm', 'travel', 'consult']
  let p = bees(world, path)
  while (p.sessions < 2 && !p.done) {
    path.push('next')
    p = bees(world, path)
    if (p.done) break
    path.push('confirm')
    p = bees(world, path)
    if (p.actions.some((a) => a.id === 'travel')) path.push('travel')
    p = bees(world, path)
  }
  assert.equal(p.sessions, 2)
  const end = bees(world, [...path, 'commit'])
  assert.ok(end.done)
  assert.equal(
    end.minutes,
    end.history.reduce((n, a) => n + a.minutes, 0),
  )
})
