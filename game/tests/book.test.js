import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather } from '../src/simulation/state.ts'
import { run, step } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'

test('book mode plays actual days, keeps a readable record, and hands control back', () => {
  const save = fresh('home', 'Lublin-18')
  save.path = Array(7).fill('book:day')
  const s = restore(save)
  assert.equal(s.day, 7)
  assert.equal(s.log.filter((e) => e.kind === 'chapter').length, 7)
  assert.ok(s.log[1].record.length)
  assert.ok(s.totals.planted > 0)
  assert.ok(s.totals.study > 0)
  assert.equal(step(s, 'end').day, 8)
  assert.deepEqual(restore(JSON.parse(JSON.stringify(save))), s)
})
test('book mode can live a year without inventing free food, heat or cash', () => {
  const s = begin('home', 'Lublin-18')
  const year = run(s, Array(365).fill('book:day'))
  assert.equal(year.day, 365)
  assert.equal(year.seasons.length, 4)
  assert.ok(year.totals.home > 0)
  assert.equal(year.totals.received, 0)
  assert.ok(year.totals.bought > 0)
  assert.equal(year.totals.short, 0)
  assert.ok(year.totals.leisure > 0)
  assert.equal(year.cash, s.cash + year.totals.earned - year.totals.paid - year.totals.spent)
  assert.match(year.last, /365|year/i)
  assert.equal(year.totals.meals + year.totals.short, 365)
})
test('a day with no usable resources advances and records the shortage', () => {
  const s = begin('home', 'Lublin-18', {
    minutes: 1,
    well: false,
    shop: false,
    water: 0,
    groceries: 0,
    cash: 0,
    grid: false,
    cell: false,
  })
  const next = step(s, 'book:day')
  assert.equal(next.totals.short, 1)
  assert.match(next.last, /short|hungry|water/i)
})
test('lending depletes a second household, repayment repairs their pump and replay preserves it', () => {
  const save = fresh('home', 'Lublin-18', {
    neighbourParts: 1,
    neighbourWear: 1,
    parts: 0,
    neighbourDays: 2,
  })
  save.path = ['borrowPart', 'end']
  const s = restore(save)
  assert.equal(s.near.parts, 0)
  assert.equal(s.parts, 1)
  assert.equal(s.near.runs, 0)
  assert.equal(s.near.waited, 1)
  assert.throws(() => step(s, 'borrowPart'))
  const repaid = run(s, ['repayPart', 'end'])
  assert.equal(repaid.parts, 0)
  assert.equal(repaid.near.due, -1)
  assert.equal(repaid.near.runs, 1)
  assert.equal(repaid.near.waited, 1)
  const late = run(s, ['end', 'end'])
  assert.equal(late.trust, s.trust - 1)
  assert.equal(step(late, 'end').trust, late.trust)
  assert.deepEqual(repaid, restore({ ...save, path: [...save.path, 'repayPart', 'end'] }))
})
test('later chapters fold quiet days, preserve ordinary outcomes and stop at the annual review', () => {
  const opening = run(begin('home', 'Lublin-18'), Array(21).fill('book:day'))
  const page = step(opening, 'book:page')
  assert.ok(page.day > opening.day && page.day <= opening.day + 7)
  const daily = run(opening, Array(page.day - opening.day).fill('book:day'))
  assert.deepEqual({ ...page, log: [], last: '' }, { ...daily, log: [], last: '' })
  const year = run(begin('home', 'Lublin-18'), Array(364).fill('book:day'))
  const anniversary = step(year, 'book:page')
  assert.equal(anniversary.day, 365)
  assert.match(anniversary.last, /year/i)
})
test('after a harvest the reader invests labour in new ground and grows more food next year', () => {
  const first = run(begin('home', 'Lublin-18'), Array(365).fill('book:day'))
  assert.ok(first.beds.length > first.cfg.bedCount)
  const second = run(first, Array(365).fill('book:day'))
  assert.ok(second.totals.home - first.totals.home > first.totals.home)
})

test('only full days of homegrown meals count towards a food milestone', () => {
  const s = begin('home', 'Lublin-18', { groceries: 0, people: 2 })
  s.food = [
    { crop: 'potato', source: 'home', kg: 15, lot: 'garden', expires: 90 },
    { crop: 'bean', source: 'gift', kg: 4, lot: 'help', expires: 92 },
  ]
  const week = run(s, Array(7).fill('end'))
  assert.equal(week.homeDays, 7)
  const mixed = step(week, 'end')
  assert.equal(mixed.homeDays, 0)
  assert.equal(mixed.bestHomeDays, 7)
  assert.match(step(mixed, 'status:progress').last, /best 7/)
})
test('the year review distinguishes exchanges eaten from food received or given away', () => {
  const s = begin('home', 'Lublin-18', { groceries: 0 })
  s.food = [{ crop: 'bean', source: 'gift', kg: 4, lot: 'help', expires: 5 }]
  const first = run(s, ['gift', 'end'])
  assert.equal(first.totals.exchangeMeals, 1)
  const last = run(first, Array(364).fill('book:day'))
  const t = last.totals
  assert.equal(t.meals, t.home + t.exchangeMeals + t.shopMeals + t.openingMeals)
  assert.match(last.last, new RegExp(t.exchangeMeals + ' kg from exchanges'))
})

test('food runs low: buy first, earn before a trip if necessary, exchange only as fallback', () => {
  const home = (options = {}) =>
    begin('home', 'Lublin-18', { groceries: 0, signalLoss: 0, outage: 0, ...options })
  for (const cash of [0, 400]) {
    const next = step(home({ cash }), 'book:day')
    assert.ok(next.totals.bought > 0)
    assert.equal(next.totals.received, 0)
    if (!cash) assert.ok(next.totals.earned > 0)
  }
  for (const s of [home({ shop: false }), home({ cash: 0, cell: false })]) {
    const next = step(s, 'book:day')
    assert.ok(next.totals.received > 0)
    assert.equal(next.totals.bought, 0)
    assert.equal(next.totals.short, 0)
  }
  const spare = home({ groceries: 10, parts: 0 })
  spare.pump = 0
  const repaired = step(spare, 'book:day')
  assert.equal(repaired.near.due, -1)
  assert.equal(repaired.totals.spent, spare.cfg.partPrice)
})
