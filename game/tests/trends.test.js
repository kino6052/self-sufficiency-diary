import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { run, step } from '../src/simulation/engine.ts'
import { trends, trendNote } from '../src/simulation/trends.ts'
import { illustrate } from '../src/diary/illustrate.ts'

test('the diary plots only finished days, then compares equal weeks', () => {
  const s = begin()
  assert.deepEqual(trends(s), [])
  const a = run(s, Array(5).fill('book:day'))
  assert.equal(trends(a).length, 5)
  const b = run(a, Array(9).fill('book:day'))
  const points = trends(b)
  assert.equal(points.length, 2)
  assert.equal(
    points[1].minutes,
    b.field.minutes.slice(-7).reduce((a, b) => a + b),
  )
  assert.equal(points[0].cost + points[1].cost, b.totals.spent + b.totals.billed)
  assert.equal(points[1].stress, b.coverage.days.slice(-7).reduce((a, b) => a + b.stress, 0) / 7)
  assert.equal(points[1].food, 0)
})
test('a month-end page keeps the bill and chart even after the year moves on', () => {
  let s = begin('home', 'Lublin-17', { mentalLoad: false })
  while (s.day < 14) s = step(s, 'book:page')
  const page = s.log.find((e) => e.text.includes('Monthly bill'))
  assert.ok(page.chart.length)
  assert.equal(page.chart[0].stress, null)
  const future = run(s, Array(60).fill('book:day'))
  assert.deepEqual(future.log.find((e) => e.text.includes('Monthly bill')).chart, page.chart)
  assert.equal(trends(future).length, 8)
  assert.deepEqual(step(future, 'status:balance').log.at(-1).chart, trends(future))
})
test('one subject marker per diary line, leaving private notes alone', () => {
  const entry = {
    kind: 'chapter',
    text: 'I sowed potatoes.\nI built a shed.\nMonthly bill · 65 zł.',
  }
  assert.equal(
    illustrate(entry),
    '🌱 I sowed potatoes.\n🔨 I built a shed.\n🧾 Monthly bill · 65 zł.',
  )
  assert.equal(illustrate({ ...entry, kind: 'private' }), entry.text)
})
test('the observation follows the selected period without claiming a harvest paid for the work', () => {
  const a = { food: 0, minutes: 80, stress: null, from: '1 May', to: '7 May' }
  assert.equal(trendNote(a), '')
  assert.match(trendNote({ ...a, food: 0.4, minutes: 200 }, a), /on the table/)
  assert.match(trendNote({ ...a, minutes: 200 }, a), /2 h more in the garden than last week/)
  assert.match(
    trendNote({ ...a, food: 0.6 }, { ...a, food: 0.4, minutes: 120 }),
    /less garden time/,
  )
})

import { journal } from '../src/simulation/journal.ts'
test('the exported receipt preserves the dated chart reading', () => {
  const s = run(begin('home', 'Lublin-18', { people: 2 }), [
    ...Array(15).fill('book:goalDay'),
    'status:balance',
  ])
  const last = s.log.at(-1).chart.at(-1)
  const text = journal(s)
  assert.ok(
    text.includes(
      last.from +
        ' – ' +
        last.to +
        ' · Home food ' +
        Math.round(last.food * 1000) / 10 +
        '% · Garden ' +
        last.minutes +
        ' min',
    ),
  )
  assert.ok(text.includes('Costs ' + last.cost + ' zł including bills'))
  assert.match(text, /Household · 2 residents/)
})
