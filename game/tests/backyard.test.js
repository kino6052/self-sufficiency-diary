import { test } from 'node:test'
import assert from 'node:assert/strict'
import { step, run } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { bookLessons as lessons } from '../src/simulation/backyard.ts'
import { notes, readingChoice } from '../src/simulation/backyard.ts'
const start = () =>
  fresh('home', 'Lublin-18', {
    minutes: 600,
    onlineGarden: false,
    cell: false,
    compost: 4,
    rainChance: 0,
  })
test('offline book study reaches practical work without downloading the seminars', () => {
  const save = start()
  save.path = Array(100).fill('book:goalDay')
  const s = restore(save)
  assert.ok(s.read.length >= 12)
  assert.ok(s.applied.length)
  assert.ok(s.log.some((e) => e.text.includes('Backyard · p.')))
  assert.equal(s.course.saved, false)
  assert.equal(s.course.skills.length, 0)
  assert.deepEqual(restore(save), s)
})
test('reading starts no free work and the source follows the first job', () => {
  const s = restore(start())
  const read = step(s, 'learn:compost')
  assert.equal(read.left, s.left - 20)
  assert.equal(read.charge, s.charge)
  assert.equal(read.practice.active, null)
  read.scraps = 7
  const b = step(read, 'compost')
  assert.equal(b.practice.active.id, 2)
  assert.equal(b.scraps, 0)
  assert.match(b.last, /Backyard · p. 254/)
  assert.ok(b.applied.includes('compost'))
  assert.deepEqual(b.course.skills, [])
})
test('recommendations respond to a failed pump, and old diaries keep their schedule', () => {
  const save = start()
  const s = restore(save)
  s.pump = 0
  assert.equal(readingChoice(s)?.id, 'water')
  delete save.config.backyard
  save.path = Array(60).fill('book:day')
  assert.deepEqual(restore(save).read, [])
})
test('every book connection has a guide entry and each skill has a book route', () => {
  const ids = Object.keys(notes)
  assert.ok(ids.every((id) => lessons.some((l) => l.id === id)))
  assert.deepEqual(
    [...new Set(Object.values(notes).flatMap((n) => n.skills))].sort((a, b) => a - b),
    Array.from({ length: 15 }, (_, i) => i + 1),
  )
})

test('rain catchment can defer pumping only if tonight’s needs are covered', () => {
  const file = start()
  Object.assign(file.config, { rainChance: 100, water: 21 })
  const s = restore(file)
  const wait = step(step(s, 'learn:barrel'), 'book:day')
  assert.equal(wait.totals.drawn, 0)
  assert.ok(wait.applied.includes('barrel'))
  assert.ok(step(s, 'book:day').totals.drawn > 0)
  file.config.water = 2
  assert.ok(run(restore(file), ['learn:barrel', 'book:day']).totals.drawn > 0)
})
