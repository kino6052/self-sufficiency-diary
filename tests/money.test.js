import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, act, options, run, forecast, scenarios, bill } from '../src/money/model.ts'

test('invoicing is not receiving cash and delayed payment changes the forecast', () => {
  const start = begin('slow')
  const sent = act(start, 'contract')
  assert.equal(start.cash, sent.cash)
  assert.equal(sent.hours, 4)
  assert.equal(sent.pending[0].week, 4)
  assert.equal(forecast(sent)[0].incoming, 0)
  assert.equal(forecast(sent)[3].incoming, 480)
  const paid = run('slow', ['contract', 'end', 'end', 'end'])
  assert.equal(paid.pending.length, 0)
  assert.equal(paid.cash, start.cash - 3 * 160 + 480)
})
test('an unknown repair stays out of estimates until the diary reveals it', () => {
  const s = begin('lean')
  const warned = act(s, 'inspect')
  assert.ok(!forecast(s).some((w) => w.repair))
  assert.ok(forecast(warned).some((w) => w.repair))
  assert.equal(warned.cash, s.cash)
  assert.ok(!options(s).includes('part'))
  assert.ok(options(warned).includes('part'))
})
test('a barter commitment takes time next week without spending cash', () => {
  const p = run('lean', ['inspect', 'swap'])
  assert.equal(p.cash, begin('lean').cash)
  assert.equal(p.owed, 6)
  const next = act(p, 'end')
  assert.equal(next.hours, 10)
  assert.ok(!options(next).includes('contract'))
  assert.equal(next.owed, 0)
})
test('shortfalls become outstanding bills and later work can clear them', () => {
  let p = run('lean', ['end', 'end', 'end', 'end'])
  assert.equal(p.cash, 0)
  assert.ok(p.debt > 0)
  const old = p.debt
  p = act(p, 'lesson')
  assert.equal(p.debt, Math.max(0, old - 180))
  assert.equal(p.cash, Math.max(0, 180 - old))
})

test('the store offsets exactly four weeks of food and overwork affects next week', () => {
  const s = run('steady', ['end', 'store', 'lesson'])
  assert.deepEqual(
    forecast(s)
      .slice(0, 5)
      .map((r) => r.food),
    [80, 80, 80, 80, 110],
  )
  assert.equal(act(s, 'end').hours, 14)
  const after = ['end', 'end', 'end', 'end'].reduce(act, s)
  assert.equal(after.saved, 120)
  assert.equal(bill(after).food, 110)
})
test('a late invoice remains outstanding beyond the closing date', () => {
  const p = run('slow', [...Array(11).fill('end'), 'contract', 'end'])
  assert.deepEqual(p.pending, [{ week: 15, amount: 480 }])
  assert.ok(p.finished)
  assert.deepEqual(options(p), [])
  assert.throws(() => act(p, 'end'))
})
test('known bills and receivables project exactly and all ledger lines reconcile', () => {
  for (const id of Object.keys(scenarios)) {
    let p = run(id, ['inspect', 'contract', 'end', 'store'])
    const expected = forecast(p).map((r) => r.net)
    while (!p.finished) p = act(p, 'end')
    assert.deepEqual(p.balances.slice(2), expected)
    assert.equal(
      p.cash - p.debt,
      p.ledger.reduce((v, l) => v + l.amount, scenarios[id].savings),
    )
    assert.deepEqual(run(id, p.path), p)
  }
})
test('all scenarios permit paying the bills on time while keeping time free', () => {
  for (const id of Object.keys(scenarios)) {
    let p = run(id, ['inspect', 'part', 'lesson', 'end'])
    while (!p.finished) {
      p = act(p, p.week === 3 ? 'contract' : 'lesson')
      if (p.week === 2 || p.week === 6) p = act(p, 'store')
      p = act(p, 'end')
    }
    assert.equal(p.arrearsWeeks, 0, id)
    assert.ok(p.freeHours > 40)
  }
})

import { accounts } from '../src/money/model.ts'
test('the retrospective separates household costs, collected earnings and promised payments', () => {
  const p = run('slow', ['contract', 'end', 'store', 'end'])
  assert.deepEqual(accounts(p), { spent: 290, collected: 0, unpaid: 480, draw: 290 })
  const paid = act(p, 'end')
  assert.deepEqual(accounts(paid), { spent: 420, collected: 480, unpaid: 0, draw: -60 })
})
