import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, date } from '../src/simulation/state.ts'
import { review, run, step } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { journal } from '../src/simulation/journal.ts'

const sections = [
  'Balances · realized counters',
  'Land',
  'Seasonal tasks and dates',
  'Inputs and stores',
  'Equipment service and dated commitments',
  'Recurring bills and services · from settings',
  'Assumptions still unresolved',
  'Annual figures · realized',
  'Seasons · realized',
  'Sources and lesson references',
  'My settings and assumptions',
  'Diary · chronological, newest last',
]

test('a first-week export has the practical plan, clear private notes and no invented annual evidence', () => {
  const save = fresh('home', 'Lublin-18')
  save.path = ['note:My private line', 'think', 'end', 'end', 'end', 'end', 'end', 'end', 'end']
  const s = restore(save)
  assert.equal(s.years.length, 0)
  assert.equal(s.seasons.length, 0)
  const before = structuredClone(s)
  const md = journal(s, { notes: { '7': 'Unposted private line' } })
  assert.deepEqual(s, before)
  for (const heading of sections) assert.ok(md.includes('## ' + heading), heading)
  assert.match(md, /Annual evidence · none yet/)
  assert.match(md, /No annual figure yet/)
  assert.match(md, /Private notes · included below, marked “My note”/)
  assert.match(md, /My note · My private line/)
  assert.match(md, /My note · Unposted private line/)
  assert.match(md, /Readable diary · this Markdown is for reading and printing\. It does not reload\./)
  assert.match(md, /Cost of export · none\./)
  assert.match(md, /On hand · 7 kg food · 20 L water ·/)
  assert.match(md, /Planning estimate for a year · \d+ beds/)
  assert.match(md, /Monthly bill · 65 zł · charged on the last day of each month · next /)
  assert.match(md, /Known intervals · pump 25\/25 runs/)
  for (const line of review(s)) assert.ok(md.includes(line), line)
  assert.throws(() => JSON.parse(md), 'the readable diary is not a reloadable save')
  const omitted = journal(s, { privateNotes: false, notes: { '7': 'Unposted private line' } })
  assert.doesNotMatch(omitted, /My private line|Unposted private line/)
  assert.match(omitted, /Private notes · not included in this readable export \(2 omitted\)/)
  assert.match(omitted, /The separate playable save still contains them\./)
})

test('a multi-day chapter keeps its dates, units and underlying receipts in the export', () => {
  const opening = run(begin('home', 'Lublin-18'), Array(21).fill('book:day'))
  const page = step(opening, 'book:page')
  const chapter = page.log.at(-1)
  assert.equal(chapter.kind, 'chapter')
  assert.ok(chapter.record.length > 2)
  const md = journal(page, { privateNotes: false })
  assert.ok(md.includes('### ' + date(page, chapter.day)))
  for (const line of chapter.record) assert.ok(md.includes(line), line)
  assert.ok(chapter.record.some((line) => /· \d+ min/.test(line)))
  assert.ok(chapter.record.some((line) => /\d+ L/.test(line)))
})

test('a multi-year export reports the realized shortages and annual figures', () => {
  const s = run(begin('home', 'Lublin-18'), Array(1095).fill('end'))
  assert.ok(s.years.length >= 2)
  assert.ok(s.totals.short + s.totals.thirst + s.totals.cold > 0)
  const before = structuredClone(s)
  const md = journal(s, { privateNotes: false })
  assert.deepEqual(s, before)
  assert.match(md, new RegExp('Annual evidence · ' + s.years.length + ' years recorded'))
  assert.match(
    md,
    new RegExp(
      'Realized shortages so far · ' +
        s.totals.short +
        ' kg food · ' +
        s.totals.thirst +
        ' L water · ' +
        s.totals.cold +
        ' cold nights\\.',
    ),
  )
  for (const line of review(s)) assert.ok(md.includes(line), line)
  assert.match(md, /## Seasons · realized\n\nSpring/)
})

test('one decision keeps its observation, source, cost and outcome together', () => {
  const s = run(
    begin('home', 'Lublin-18', {
      well: true,
      upkeep: true,
      cash: 10000,
      signalLoss: 0,
      cell: true,
      minutes: 900,
    }),
    ['advice', 'learn:water', 'well:test'],
  )
  const before = structuredClone(s)
  const md = journal(s, { privateNotes: false })
  assert.deepEqual(s, before)
  const advice = s.log.find((entry) => entry.kind === 'ai')
  const decision = s.log.find((entry) => entry.text.includes('separate drinking supply'))
  assert.ok(advice && decision)
  assert.ok(md.includes(advice.text))
  assert.ok(md.includes(decision.text))
  assert.match(md, /Record · 30 min · cash -80 zł · 0 Wh/)
  assert.match(md, /Read · What do I know about my well\? · book pp\. 35, 39, 52/)
  assert.match(md, /https:\/\/extension\.psu\.edu\/best-management-practices-for-private-water-wells/)
  assert.match(md, /Guide assumption · water · Inspection, reading, lab wait and treatment costs are game estimates\./)
  assert.match(md, /Next check · Record the pump pressure before and after one draw/)
})
