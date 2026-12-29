import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { run, step } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'

test('the day is an ordered feed including decisions, AI, private writing and the next morning', () => {
  const save = fresh('home', 'Lublin-18')
  save.path = ['think', 'note:Was it worth it?', 'advice', 'end']
  const s = restore(save)
  assert.deepEqual(
    s.log.slice(0, 4).map((e) => e.kind),
    ['morning', 'action', 'private', 'ai'],
  )
  assert.equal(s.log[1].minutes, 15)
  assert.equal(s.log[2].text, 'Was it worth it?')
  assert.equal(s.log.at(-1).kind, 'morning')
  assert.equal(s.log.at(-1).day, 1)
  assert.deepEqual(restore(JSON.parse(JSON.stringify(save))).log, s.log)
  const plain = run(begin('home', 'Lublin-18'), ['think', 'advice', 'end'])
  assert.deepEqual(s.answers, plain.answers)
  assert.deepEqual(s.totals, plain.totals)
  assert.throws(() => step(s, 'note:  '))
})
test('an action appends to the log and previous dates stay intact', () => {
  const s = begin('home', 'Lublin-18')
  const out = run(s, ['work', 'end', 'note:one', 'note:two'])
  assert.deepEqual(out.log[0], s.log[0])
  assert.equal(out.log[1].cash, s.cfg.pay)
  assert.equal(out.log.at(-1).text, 'two')
  assert.equal(out.log.at(-2).text, 'one')
  assert.equal(s.log.length, 1)
})
test('seasonal entries compare periods using actual stock and cash flows', () => {
  const s = begin('home', 'Lublin-18')
  const a = run(s, Array(45).fill('end'))
  assert.equal(a.seasons.length, 1)
  assert.equal(a.seasons[0].name, 'Spring 2026')
  assert.equal(a.seasons[0].stats.meals, 14)
  assert.equal(a.seasons[0].stats.short, 31)
  assert.equal(a.log.filter((e) => e.kind === 'season').length, 1)
  const b = run(a, Array(92).fill('routine'))
  assert.equal(b.seasons[1].stats.short, b.totals.short - 31)
  assert.equal(b.seasons[1].stats.meals, b.totals.meals - 14)
  assert.equal(b.seasons[1].stats.spent, b.totals.spent)
})
test('a week off and a week of chores both leave entries on every date', () => {
  for (const op of ['week', 'routine7']) {
    const s = step(begin(), op)
    assert.deepEqual(
      s.log.filter((x) => x.kind === 'morning').map((x) => x.day),
      [0, 1, 2, 3, 4, 5, 6, 7],
    )
  }
})

test('status entries record the world at that moment without consuming time or altering plans', () => {
  const s = begin('home', 'Lake', { village: 'Alder', neighbour: 'Ola', grid: false, shop: false })
  const report = step(s, 'status:world')
  const entry = report.log.at(-1)
  assert.equal(entry.kind, 'status')
  for (const fact of ['Alder', 'Ola', 'Grid off', 'No nearby shop'])
    assert.ok(entry.text.includes(fact), entry.text)
  assert.deepEqual({ ...report, log: s.log, last: s.last }, s)
  const next = run(report, ['end', 'status:overview'])
  assert.deepEqual(next.log[1], entry)
  assert.match(next.log.at(-1).text, /water/i)
  assert.throws(() => step(s, 'status:unknown'))
})
test('all reports replay from a saved path without disclosing unchecked soil or private notes', () => {
  const save = fresh('home', 'Lake')
  save.path = [
    'note:my private words',
    'status:overview',
    'status:house',
    'status:land',
    'status:world',
    'status:progress',
  ]
  const s = restore(save)
  const reports = s.log.filter((x) => x.kind === 'status')
  assert.equal(reports.length, 5)
  for (const entry of reports) assert.doesNotMatch(entry.text, /my private words|clay|loam|sand/i)
  assert.deepEqual(restore(JSON.parse(JSON.stringify(save))), s)
})
