import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather } from '../src/simulation/state.ts'
import { actions, step, run } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { lessons } from '../../shared/guide/content.ts'
import { record } from '../../shared/learning/desk.ts'

const start = (options = {}) =>
  begin('home', 'Lublin-18', {
    minutes: 900,
    cell: true,
    signalLoss: 0,
    outage: 0,
    ...options,
  })
const chain = [
  'study:syllabus',
  'study:saveHeat',
  'study:saveStock',
  'study:watchHeat',
  'study:watchStock',
  'heatCheck',
  'count',
  'study:verify',
  'study:index',
  'study:download',
  'study:test',
  'study:backup',
]

test('syllabus, study, practice, index, backup and restore replay through maintenance', () => {
  const s = run(start(), chain)
  assert.deepEqual(s.desk.index, ['heat', 'stock'])
  assert.ok(s.desk.notes.every((n) => n.verified && n.day === 0))
  assert.match(step(s, 'ask').last, /50 bundles recorded/)
  const save = fresh('home', 'Lublin-18', {
    minutes: 900,
    cell: true,
    signalLoss: 0,
    outage: 0,
  })
  save.path = [...chain, ...Array(30).fill('end'), 'study:restore', 'ask']
  const r = restore(save)
  assert.equal(r.day, 30)
  assert.equal(r.desk.model, 'ready')
  assert.equal(r.desk.backup, true)
  assert.deepEqual(r.desk.index, ['heat', 'stock'])
  assert.deepEqual(r.desk.notes.map((n) => [n.topic, n.value, n.day]), [
    ['heat', 0, 0],
    ['stock', 50, 0],
  ])
  assert.match(r.last, /50 bundles recorded/)
})

test('stale notes and the monthly model check give a reason, not a silent answer', () => {
  const s = run(start(), chain)
  s.day = 31
  s.desk.model = 'ready'
  const stale = step(s, 'ask')
  assert.match(stale.last, /Unreliable · fuel count is 31 days old/)
  assert.match(step(stale, 'status:education').last, /stale · 31 d old/)
  assert.match(step(stale, 'status:education').last, /made 17 Apr 2026/)
  const due = structuredClone(s)
  due.day = 29
  due.desk.model = 'ready'
  due.desk.backup = true
  assert.match(step(due, 'ask').last, /monthly model check is due tonight/)
  const broke = step(due, 'end')
  assert.equal(broke.desk.model, 'maintenance')
  assert.ok(actions(broke).some((a) => a.id === 'study:restore'))
  assert.ok(actions(broke).some((a) => a.id === 'study:repair'))
})

test('connectivity and power fail independently; only a completed study charges time and energy', () => {
  const offline = run(start(), ['study:syllabus', 'study:saveHeat'])
  offline.cfg.cell = false
  offline.cfg.outage = 100
  offline.charge = 70
  const watch = actions(offline).find((a) => a.id === 'study:watchHeat')
  assert.ok(watch && !watch.block)
  const watched = step(offline, 'study:watchHeat')
  assert.equal(watched.left, offline.left - 45)
  assert.equal(watched.charge, offline.charge - 30)
  assert.ok(watched.desk.watched.includes('heat'))
  const dark = structuredClone(offline)
  dark.cfg.outage = 100
  dark.charge = 10
  const blocked = actions(dark).find((a) => a.id === 'study:watchHeat')
  assert.match(blocked.block, /Need 30 Wh/)
  const before = structuredClone(dark)
  assert.throws(() => step(dark, 'study:watchHeat'))
  assert.deepEqual(dark, before)
  const stored = structuredClone(offline)
  stored.cfg.outage = 100
  stored.charge = 40
  const usingBattery = step(stored, 'study:watchHeat')
  assert.equal(usingBattery.charge, 10)
  assert.ok(usingBattery.desk.watched.includes('heat'))
})

test('a damaged index leaves notes, reading and skills intact and rebuilds only verified notes', () => {
  const s = run(start(), [...chain, 'learn:evidence'])
  const damaged = structuredClone(s)
  damaged.desk.index = []
  assert.deepEqual(damaged.desk.notes, s.desk.notes)
  assert.deepEqual(damaged.read, s.read)
  assert.match(step(damaged, 'ask').last, /No verified stock/)
  const rebuilt = step(damaged, 'study:index')
  assert.deepEqual(rebuilt.desk.index, ['heat', 'stock'])
  assert.deepEqual(rebuilt.read, s.read)
  const stale = structuredClone(s)
  stale.desk = record(stale.desk, 'stock', 999, stale.day)
  stale.desk.index = []
  const after = step(stale, 'study:index')
  assert.deepEqual(after.desk.index, ['heat'])
  assert.equal(after.desk.notes.length, 2)
  assert.match(step(after, 'ask').last, /No verified stock/)
})

test('the reader can choose a book, a cached lesson or leisure', () => {
  const bookState = start()
  bookState.cfg.cell = false
  bookState.cfg.onlineGarden = false
  const book = step(bookState, 'book:day')
  assert.ok(book.read.length > 0)
  assert.equal(book.desk.watched.length, 0)

  const cached = start()
  cached.cfg.cell = false
  cached.cfg.onlineGarden = false
  cached.cfg.backyard = false
  cached.desk.syllabus = true
  cached.desk.saved = ['heat']
  const lesson = step(cached, 'book:day')
  assert.ok(lesson.desk.watched.includes('heat'))
  assert.equal(lesson.read.length, 0)

  const tired = start()
  tired.mind.stress = 3
  const leisure = step(tired, 'book:day')
  assert.ok(leisure.totals.leisure > 0)
  assert.equal(leisure.desk.watched.length, 0)
  assert.equal(leisure.read.length, 0)
})

test('a restored diary keeps its guide entry and works during an outage', () => {
  const save = fresh('home', 'Lublin-18', {
    minutes: 900,
    cell: false,
    outage: 100,
    charge: 100,
  })
  save.path = ['learn:evidence', 'end', 'learn:heat']
  const s = restore(save)
  assert.equal(weather(s).signal, false)
  assert.equal(weather(s).grid, false)
  assert.deepEqual(s.read, ['evidence', 'heat'])
  assert.equal(s.guide.entry, 'heat')
  assert.ok(lessons.some((l) => l.id === s.guide.entry))
  assert.match(step(s, 'status:education').last, /Study desk · Offline/)
  const later = step(s, 'end')
  assert.equal(later.guide.entry, 'heat')
})
