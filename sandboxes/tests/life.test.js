import { test } from 'node:test'
import assert from 'node:assert/strict'
import { project, pace, alone, review } from '../src/study/life.ts'

test('testing the cupboard before cutting preserves the refund', () => {
  const a = project('wide', ['test', 'reuse', 'return'])
  const b = project('wide', ['cut', 'test', 'reuse', 'keep'])
  assert.equal(a.stored, 4)
  assert.equal(a.spent, 0)
  assert.equal(b.spent, 90)
  assert.throws(() => project('wide', ['cut', 'return']))
  assert.deepEqual(project('wide', []).facts, project('narrow', []).facts)
})
test('when the shortcut fails, finishing or putting the job off is possible', () => {
  const p = project('narrow', ['reuse'])
  assert.equal(p.stored, 2)
  assert.equal(project('narrow', ['reuse', 'cut', 'finish']).stored, 4)
  assert.equal(project('narrow', ['reuse', 'return']).stored, 2)
  assert.equal(project('shared', ['ask', 'reuse', 'return']).stored, 4)
})
test('unseen errors make apparent progress differ from accepted work', () => {
  const p = pace('tired', ['rush'])
  assert.equal(p.marked, 3)
  assert.ok(!p.facts.join(' ').includes('wrong'))
  const q = pace('tired', ['rush', 'check'])
  assert.equal(q.marked, 1)
  assert.match(q.log.at(-1), /2/)
  assert.ok(q.fatigue < p.fatigue)
})
test('a night off can finish more than pushing through', () => {
  const a = pace('tired', ['rest', 'steady', 'steady', 'steady', 'steady'])
  const b = pace('tired', Array(5).fill('rush'))
  assert.equal(a.accepted, 8)
  assert.ok(a.accepted > b.accepted)
  assert.equal(a.actions.length, 0)
  assert.throws(() => pace('rested', Array(6).fill('rest')))
})
test('quiet and loneliness depend on the person and on recent contact', () => {
  const quiet = Array(3).fill('read')
  assert.ok(alone('new', quiet).lonely > alone('quiet', quiet).lonely)
  assert.equal(alone('new', [...quiet, 'call']).gap, 0)
  assert.throws(() => alone('new', ['club']))
})
test('an invitation can lead to a recurring activity or fall through', () => {
  const path = ['sketch', 'invite', 'read', 'sketch', 'club', 'read', 'film']
  const p = alone('new', path)
  assert.equal(p.contacts, 2)
  assert.equal(p.pages, 3)
  assert.equal(p.actions.length, 0)
  assert.throws(() => alone('away', path))
  assert.deepEqual(p, alone('new', JSON.parse(JSON.stringify(path))))
})
test('an original prediction survives a later correction and advice is dated', () => {
  const p = review('gift', ['ledger', 'store', 'rule'])
  assert.match(p.log[0], /40 kg/)
  assert.match(p.log.join(' '), /8 kg.*gift/)
  assert.match(p.log.join(' '), /December/)
  assert.throws(() => review('gift', ['rule']))
  assert.equal(review('gift', ['repeat', 'four']).short, 8)
  assert.equal(review('gift', ['ledger', 'store', 'rule', 'five']).short, 0)
})
test('a change in conditions can invalidate last year’s rule', () => {
  const path = ['ledger', 'store', 'rule']
  const p = review('loss', [...path, 'four'])
  assert.equal(p.surplus, 8)
  assert.equal(review('loss', [...path, 'three']).short, 4)
  assert.equal(review('same', [...path, 'four']).short, 0)
  assert.deepEqual(p.actions, [])
})

test('the spring check reflects what actually changed and keeps planting open', () => {
  for (const id of ['gift', 'loss', 'same']) {
    const p = review(id, ['ledger', 'store', 'rule', 'check'])
    assert.equal(p.left, 0)
    assert.equal(p.actions.length, 3)
    assert.match(p.status, /choose/i)
    assert.equal(p.log.at(-1).includes('new cellar'), id === 'loss')
  }
})
test('taking a different Friday plan cancels the drawing session', () => {
  const path = ['invite', 'read', 'read', 'read']
  assert.match(alone('new', path).facts.join(' '), /cancel/)
  const p = alone('new', [...path, 'call', 'read'])
  assert.ok(!p.actions.some((a) => a.id === 'again'))
  assert.ok(p.log.some((line) => line.includes('cancelled')))
})
