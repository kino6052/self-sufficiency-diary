import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, act, order, quote, sites, options, run, review } from '../src/ai/model.ts'

test('the first answer cannot see the property', () => {
  for (const id of Object.keys(sites)) {
    const p = begin(id)
    assert.deepEqual(p.answer, quote(8, 2))
    assert.equal(p.answer.buy, 4)
  }
})
test('checking, sharing and asking again are distinct', () => {
  const p = run('small', ['sources', 'pack'])
  assert.equal(p.notes.capacity, 6)
  assert.equal(p.answer.capacity, 8)
  const q = act(p, 'shareCapacity')
  assert.equal(q.answer.capacity, 8)
  assert.equal(act(q, 'ask').answer.buy, 6)
  assert.equal(act(p, 'ask').answer.buy, 4)
  assert.throws(() => act(begin('small'), 'shareCount'))
})
test('the same initial advice can cause shortage, waste or an accidental match', () => {
  assert.equal(order(begin('small'), 4).unpacked, 12)
  assert.equal(order(begin('spare'), 4).extra, 4)
  const lucky = order(begin('both'), 4)
  assert.equal(lucky.extra + lucky.unpacked, 0)
  assert.equal(lucky.errors.length, 2)
  assert.match(review(lucky).join(' '), /cancel/)
  assert.equal(order(begin('same'), 4).errors.length, 0)
})
test('a full audit fits, replay works and the player can override the answer', () => {
  for (const id of Object.keys(sites)) {
    const path = ['sources', 'count', 'pack', 'shareCount', 'shareCapacity', 'ask']
    const p = run(id, path)
    assert.equal(p.left, 0)
    assert.deepEqual(options(p), [])
    const result = order(p, p.answer.buy)
    assert.equal(result.extra + result.unpacked + result.errors.length, 0)
    assert.deepEqual(p, run(id, JSON.parse(JSON.stringify(path))))
  }
  assert.equal(order(begin('small'), 6).unpacked, 0)
  assert.throws(() => order(begin('same'), -1))
  assert.throws(() => order(begin('same'), 1.2))
})
test('repeated prompts consume time and cannot create evidence', () => {
  const p = run('small', Array(5).fill('ask'))
  assert.equal(p.answer.buy, 4)
  assert.equal(p.left, 15)
  assert.throws(() => act(p, 'pack'))
  assert.equal(order(p, 0).unpacked, 36)
  assert.equal(quote(7, 2).buy, 5)
})

test('correcting just one of two cancelling errors can make advice worse', () => {
  const p = run('both', ['count', 'shareCount', 'ask'])
  assert.equal(order(p, p.answer.buy).unpacked, 12)
  const q = run('both', [...p.path, 'pack', 'shareCapacity', 'ask'])
  assert.equal(order(q, q.answer.buy).unpacked, 0)
})
