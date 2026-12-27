import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, act, run, options, consult, conditions, seasons } from '../src/winter/model.ts'

test('a saved syllabus is not a watched lesson or a field observation', () => {
  const p = run('valley', ['syllabus', 'saveHeat'])
  assert.equal(p.desk.watched.length, 0)
  assert.ok(!options(p).includes('audit'))
  const learned = act(p, 'watchHeat')
  assert.ok(options(learned).includes('audit'))
  assert.equal(learned.desk.notes.length, 0)
  assert.equal(learned.free, 90)
})
test('new observations need review and indexing before an AI answer uses them', () => {
  const start = run('valley', ['watchHeat', 'audit'])
  const before = consult(start)
  assert.ok(before.sources.length === 0)
  const checked = act(start, 'verify')
  assert.deepEqual(consult(checked), before)
  const after = act(checked, 'index')
  assert.ok(consult(after).sources.includes('heat'))
  assert.notEqual(consult(after).estimate, before.estimate)
  assert.deepEqual(start.desk.index, [])
})
test('a local model must be downloaded and tested before offline use', () => {
  const saved = run('ridge', ['download', 'syllabus', 'saveHeat', 'end', 'end', 'end'])
  assert.equal(conditions(saved).network, false)
  assert.ok(!options(saved).includes('ask'))
  assert.ok(options(saved).includes('watchHeat'))
  const ready = act(saved, 'test')
  assert.equal(consult(ready).channel, 'local')
  assert.ok(options(ready).includes('ask'))
  assert.throws(() => act(ready, 'syllabus'))
})

test('maintaining the model and preparing power preserve offline access', () => {
  const ready = ['download', 'test', 'backup', 'battery', 'end', 'end', 'end', 'end']
  const broken = run('ridge', ready)
  assert.equal(consult(broken).channel, 'unavailable')
  const restored = act(broken, 'restore')
  assert.equal(restored.free, 165)
  assert.equal(consult(act(restored, 'end')).channel, 'local')
  const dark = run('ridge', ready.filter((id) => id !== 'battery').concat(['restore', 'end']))
  assert.equal(conditions(dark).power, false)
  assert.ok(!options(dark).includes('ask'))
  assert.ok(options(dark).includes('read'))
})
test('a personalised cold scenario exposes a shortfall hidden by generic advice', () => {
  const p = run('ridge', ['watchHeat', 'audit', 'end', 'watchStock', 'count', 'verify', 'index'])
  assert.equal(consult(begin('ridge')).margin, 10)
  assert.equal(consult(p, true).margin, -52)
  assert.ok(p.desk.notes.every((note) => note.verified))
})
test('winter closes on balanced fuel accounts and preparation prevents emergency orders', () => {
  for (const key of Object.keys(seasons)) {
    const unprepared = run(key, Array(8).fill('end'))
    assert.ok(unprepared.finished)
    assert.deepEqual(options(unprepared), [])
    assert.equal(unprepared.cash, 600 - unprepared.emergency * 22)
    const path = ['order', 'end', 'order', 'end', 'order', ...Array(6).fill('end')]
    const prepared = run(key, path)
    assert.equal(prepared.emergency, 0)
    assert.equal(prepared.cash, 240)
    assert.deepEqual(
      prepared,
      path.slice(4).reduce(act, JSON.parse(JSON.stringify(run(key, path.slice(0, 4))))),
    )
  }
})

test('an AI-prepared paper worksheet keeps both source records usable without power', () => {
  assert.ok(!options(begin('ridge')).includes('worksheet'))
  const p = run('ridge', [
    'watchHeat',
    'audit',
    'end',
    'watchStock',
    'count',
    'verify',
    'index',
    'worksheet',
    'end',
    'end',
    'end',
    'end',
  ])
  assert.equal(conditions(p).power, false)
  assert.ok(options(p).includes('paper'))
  const calculated = act(p, 'paper')
  assert.match(calculated.entries.at(-1).text, /units/)
  assert.ok(!options(calculated).includes('ask'))
})

import { review } from '../src/winter/model.ts'
test('spring compares the original forecast with demand over the same period', () => {
  const p = run('ridge', ['end', 'end', 'end', 'end', 'end', 'end', 'end', 'end'])
  assert.equal(review(p), undefined)
  const first = run('ridge', ['ask', 'insulate', ...Array(8).fill('end')])
  assert.deepEqual(review(first), {
    estimated: 60,
    actual: 90,
    difference: 30,
    sources: [],
    month: 0,
    changed: true,
  })
  const late = run('valley', ['end', 'end', 'end', 'ask', ...Array(5).fill('end')])
  assert.equal(review(late).actual, 80)
})
