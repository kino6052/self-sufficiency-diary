import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  decision,
  available,
  begin,
  act,
  options,
  run,
  report,
  starts,
} from '../src/community/model.ts'

test('a request is not an extension until Ania agrees', () => {
  const a = run('open', ['borrow', 'extend'])
  const b = run('busy', ['borrow', 'extend'])
  assert.equal(a.due, 4)
  assert.equal(b.due, 3)
  assert.throws(() => act(b, 'extend'))
})
test('a late return and an apology preserve the missed handover', () => {
  const late = run('busy', ['borrow', 'end', 'end', 'end'])
  assert.ok(late.late)
  assert.throws(() => act(late, 'apologise'))
  const fixed = act(act(late, 'return'), 'apologise')
  assert.ok(fixed.late && fixed.apologised)
  assert.deepEqual(fixed.entries.slice(0, late.entries.length), late.entries)
})
test('two promises collide on Wednesday unless rearranged', () => {
  const p = run('open', ['borrow', 'promise', 'end', 'end'])
  assert.ok(options(p).includes('teach'))
  assert.ok(!options(act(p, 'teach')).includes('return'))
  const good = run('open', ['borrow', 'promise', 'extend', 'end', 'end', 'teach', 'end', 'return'])
  assert.ok(good.taught && !good.late)
})
test('friendship can relieve isolation without clearing a debt', () => {
  const p = run('open', ['borrow', 'end', 'end', 'end'])
  const q = act(p, 'tea')
  assert.ok(q.late && q.alone < p.alone)
})

test('doing it for someone and teaching them have different later consequences', () => {
  const path = ['promise', 'end', 'end']
  const helped = run('away', [...path, 'setup', 'end', 'end', 'help'])
  assert.equal(helped.delivery, undefined)
  const learned = run('away', [...path, 'teach', 'end', 'end', 'help'])
  assert.equal(learned.delivery, 'neighbor')
})
test('preparation, borrowing and teaching can coexist in a week with no purchases', () => {
  const path = [
    'borrow',
    'promise',
    'prepare',
    'end',
    'fix',
    'end',
    'teach',
    'return',
    'end',
    'end',
    'help',
    'end',
    'end',
    'end',
  ]
  for (const id of Object.keys(starts)) {
    const p = run(id, path)
    assert.ok(p.done && p.taught && p.rack && !p.late)
    assert.equal(p.spent, 0)
    assert.deepEqual(options(p), [])
    assert.deepEqual(
      p,
      path.slice(5).reduce(act, JSON.parse(JSON.stringify(run(id, path.slice(0, 5))))),
    )
    assert.ok(report(p)[0].includes('repaired'))
  }
})
test('a missed handover affects later lending, but availability matters too', () => {
  const path = ['borrow', 'end', 'end', 'end', 'return', 'end']
  assert.equal(run('busy', [...path, 'request']).delivery, undefined)
  assert.equal(run('busy', [...path, 'apologise', 'request']).delivery, 'cart')
  assert.equal(run('away', [...path, 'apologise', 'request']).delivery, undefined)
})
test('a first loan cannot start after the agreed Wednesday deadline', () => {
  const p = run('open', ['end', 'end', 'end'])
  assert.ok(!options(p).includes('borrow'))
  assert.ok(options(p).includes('rent'))
})
test('the calendar explains the time conflict and updates after preparation', () => {
  const p = run('open', ['borrow', 'promise'])
  assert.match(decision(p), /Wednesday.*105 min.*15 min short/)
  assert.match(decision(act(p, 'prepare')), /Wednesday.*90 min.*no time to spare/)
  assert.match(decision(act(p, 'move')), /rack/i)
})
test('a blocked return stays explainable when the lesson runs long', () => {
  const p = run('open', ['borrow', 'promise', 'end', 'end', 'teach'])
  assert.match(decision(p), /drill.*35 min.*20 min/i)
  assert.ok(!options(p).includes('return'))
  assert.ok(available(p).includes('return'))
})
test('the diary stops suggesting visits when there is no time left', () => {
  const p = run('open', ['borrow', 'promise', 'prepare', 'end', 'fix', 'end', 'teach', 'return'])
  assert.equal(p.time, 0)
  assert.match(decision(p), /No time left/)
})
