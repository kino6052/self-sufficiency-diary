import { test } from 'node:test'
import assert from 'node:assert/strict'
import { month, homes } from '../src/season/month.ts'

test('a whole month without planting remains playable across all homes', () => {
  for (const home of Object.keys(homes)) {
    const path = Array(30).fill('next')
    const p = month(home, path)
    assert.equal(p.rest, 30)
    assert.equal(p.day, 31)
    assert.equal(p.emergencies, 4)
    assert.equal(p.planted, false)
    assert.deepEqual(p.actions, [])
    assert.throws(() => month(home, [...path, 'next']))
  }
})
test('compressing quiet days preserves every dated consequence and stops at a decision', () => {
  const p = month('plain', ['pause'])
  assert.equal(p.day, 6)
  assert.equal(p.rest, 5)
  assert.equal(p.cash, month('plain', Array(5).fill('next')).cash)
  assert.throws(() => month('plain', ['pause', 'pause']))
  assert.equal(month('plain', ['pause', 'next']).day, 7)
})
test('a payment after the bill cannot erase an earlier shortfall', () => {
  const late = month('tight', [...Array(9).fill('next'), 'work', ...Array(6).fill('next')])
  const early = month('tight', ['work', ...Array(15).fill('next')])
  assert.equal(late.cash, early.cash)
  assert.ok(late.low < early.low)
  assert.match(late.log.join(' '), /shortfall/)
})
test('observing drainage changes the choice without forcing a garden', () => {
  assert.throws(() => month('wet', ['ridge']))
  const path = [...Array(5).fill('next'), 'look', ...Array(8).fill('next')]
  assert.equal(month('wet', path).planted, false)
  const p = month('wet', [...path, 'ridge'])
  assert.ok(p.planted)
  assert.equal(p.rework, false)
  assert.equal(month('wet', [...path, 'plant']).rework, true)
})
test('shopping covers one week and resets after the weekly check', () => {
  const p = month('plain', ['shop', ...Array(6).fill('next')])
  assert.equal(p.emergencies, 0)
  assert.equal(p.cash, 200)
  assert.throws(() => month('plain', ['shop', 'shop']))
  assert.deepEqual(
    p,
    month('plain', JSON.parse(JSON.stringify(['shop', ...Array(6).fill('next')]))),
  )
})
