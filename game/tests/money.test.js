import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { run, step } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { cashMonths, monthDetail, monthHeadline } from '../src/simulation/money.ts'
import { tripPlan } from '../src/simulation/away.ts'

function balance(m) {
  assert.equal(
    m.openingCash + m.earned - m.spent - m.paid,
    m.closingCash,
    m.key + ' cash does not reconcile',
  )
  assert.equal(
    m.openingArrears + m.billed - m.paid,
    m.closingArrears,
    m.key + ' arrears do not reconcile',
  )
  assert.equal(
    m.costs.unavoidable + m.costs.optional + m.costs.capital,
    m.spent + m.paid,
    m.key + ' cost split does not equal outflows',
  )
}

test('partial first month and February reconcile billed, paid and cash', () => {
  const s = begin('home', 'Lublin-18', { cash: 5000, bill: 65, groceries: 0 })
  const year = run(s, Array(400).fill('end'))
  for (const m of year.money.months) balance(m)
  const april = year.money.months.find((m) => m.key === '2026-04')
  assert.equal(april.days, 14)
  assert.equal(april.openingCash, 5000)
  assert.equal(april.billed, 65)
  assert.equal(april.paid, 65)
  assert.equal(april.closingCash, 4935)
  assert.equal(april.closingArrears, 0)
  const february = year.money.months.find((m) => m.key === '2027-02')
  assert.equal(february.days, 28)
  assert.equal(february.billed, 65)
  assert.equal(february.paid, 65)
  assert.equal(february.openingCash, 4350)
  assert.equal(february.closingCash, 4285)
})

test('an unpaid bill stays due and a later payment closes the arrears', () => {
  const s = begin('home', 'Lublin-18', {
    cash: 0,
    bill: 100,
    groceries: 0,
    pay: 300,
    jobMin: 60,
  })
  const april = run(s, Array(14).fill('end'))
  const first = april.money.months.at(-1)
  assert.equal(first.billed, 100)
  assert.equal(first.paid, 0)
  assert.equal(first.closingArrears, 100)
  balance(first)
  const may = run(april, ['work', 'end', ...Array(30).fill('end')])
  const second = may.money.months.at(-1)
  assert.equal(second.key, '2026-05')
  assert.equal(second.openingArrears, 100)
  assert.equal(second.billed, 100)
  assert.equal(second.paid, 200)
  assert.equal(second.closingArrears, 0)
  assert.equal(second.earned, 300)
  balance(second)
  const report = step(may, 'status:money').last
  assert.match(report, /Last closed month · Month closed · May 2026/)
  assert.match(report, /Billed 0 zł · still due 0 zł/)
})

test('orders, travel and other purchases land in the month and the split adds up', () => {
  const s = begin('home', 'Lublin-18', {
    cash: 3000,
    bill: 65,
    groceries: 0,
    microgreens: true,
    shop: true,
    signalLoss: 0,
    rainChance: 0,
  })
  const travel = tripPlan(s, 7).cost
  const w = run(s, [
    'work',
    'orderSpare',
    'tech:tray',
    'away:go:7',
    ...Array(31).fill('end'),
  ])
  const april = w.money.months.find((m) => m.key === '2026-04')
  assert.equal(april.earned, 95)
  assert.equal(april.jobs, 1)
  assert.equal(april.spent, 31 + 5 + travel)
  assert.equal(april.orders, 31)
  assert.equal(april.travel, travel)
  assert.equal(april.costs.unavoidable, 31 + travel + 65)
  assert.equal(april.costs.optional, 5)
  assert.equal(april.costs.capital, 0)
  balance(april)
  assert.equal(
    w.totals.spent,
    w.money.months.reduce((n, m) => n + m.spent, 0) + cashMonths(w).at(-1).spent,
  )
})

test('exchange and help stay visible without cash values and project savings stay cash', () => {
  const s = begin('home', 'Lublin-18', { cash: 500, bill: 65, groceries: 0 })
  const a = run(s, ['trade', 'end', 'trade', ...Array(13).fill('end')])
  const m = a.money.months.at(-1)
  assert.ok(m.help > 0)
  assert.ok(m.exchange > 0)
  const detail = monthDetail(a, m).join('\n')
  assert.match(detail, /min helping/)
  assert.match(detail, /kg exchanged/)
  assert.doesNotMatch(detail.split('\n').find((l) => l.includes('min helping')), /zł/)
  const cash = a.cash
  a.project.fund = 40
  const report = step(a, 'status:money').last
  assert.match(report, /40 zł still count as cash/)
  assert.equal(step(a, 'status:money').cash, cash)
  assert.equal(a.project.fund, 40)
})

test('project subtotals are shown as a memo and never counted twice', () => {
  const s = begin('home', 'Lublin-18', {
    cash: 5000,
    bill: 65,
    groceries: 0,
    shop: true,
    signalLoss: 0,
  })
  const bought = step(s, 'order')
  const boards = bought.money.spent
  assert.ok(boards > 0)
  bought.project.spent += boards // the same purchase was also a planned project
  const ended = run(bought, Array(31).fill('end'))
  const m = ended.money.months.at(-1)
  assert.equal(m.project, boards)
  assert.equal(m.costs.capital, boards)
  assert.equal(m.costs.unavoidable, 65)
  assert.equal(m.spent, boards)
  assert.match(monthDetail(ended, m).join('\n'), new RegExp('planned projects ' + boards + ' zł'))
  balance(m)
})

test('a month-end entry names the biggest change and keeps details expandable', () => {
  const config = {
    cash: 5000,
    bill: 65,
    groceries: 0,
    microgreens: true,
    shop: true,
    signalLoss: 0,
  }
  const s = run(begin('home', 'Lublin-18', config), Array(14).fill('end'))
  const may = run(s, ['work', 'orderSpare', 'tech:tray', ...Array(31).fill('end')])
  assert.equal(may.money.months.at(-1).key, '2026-05')
  const manual = step(may, 'end')
  const entry = manual.log.filter((e) => e.text.startsWith('Month closed')).at(-1)
  assert.ok(entry)
  assert.match(entry.text, /May 2026/)
  assert.match(entry.text, /biggest change/)
  assert.match(entry.text, /paid work rose 95 zł on April 2026 · 1 paid job/)
  assert.ok(entry.record.some((line) => line.startsWith('Cash · 4935 + 95 earned')))
  assert.ok(entry.record.some((line) => line.startsWith('Costs ·')))

  const save = fresh('home', 'Lublin-18', {})
  save.path = [...Array(226).fill('end'), 'book:page']
  const page = restore(save)
  const chapter = page.log.at(-1)
  assert.equal(chapter.kind, 'chapter')
  assert.match(chapter.text, /Month closed · November 2026/)
  assert.match(chapter.text, /biggest change/)
  assert.ok(chapter.record.some((line) => line.startsWith('Cash ·')))
  assert.ok(page.day > 227)
  assert.deepEqual(restore(JSON.parse(JSON.stringify(save))), page)
  assert.match(monthHeadline(page, page.money.months.at(-1)), /November 2026/)
})
