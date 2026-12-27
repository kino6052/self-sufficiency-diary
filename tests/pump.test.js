import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  begin,
  act,
  available,
  possible,
  cases,
  run,
  report,
  diagnoses,
  observe,
} from '../src/pump/model.ts'

test('the kitchen alone cannot distinguish any of the incidents', () => {
  const first = begin('A')
  for (const code of cases) {
    const state = begin(code)
    assert.deepEqual(observe(state), observe(first))
    assert.equal(possible(state).length, cases.length)
    assert.throws(() => act(state, 'pressure'))
  }
})
test('a dry second tap rules out only the kitchen, not the whole plumbing', () => {
  const state = run('B', ['bath'])
  assert.equal(possible(state).length, 4)
  assert.ok(!possible(state).includes('tap'))
  assert.equal(state.minutes, 5)
  assert.throws(() => act(state, 'bath'))
})
test('identical low pressure can hide different causes until telemetry is read', () => {
  const path = ['map', 'pressure']
  const a = run('C', path),
    b = run('D', path)
  assert.deepEqual(observe(a), observe(b))
  assert.ok(possible(a).length > 1)
  assert.notDeepEqual(observe(act(a, 'signal')), observe(act(b, 'signal')))
})
test('evidence narrows monotonically and resolves every incident', () => {
  for (const code of cases) {
    let s = begin(code)
    for (const id of ['bath', 'map', 'pressure', 'signal', 'level']) {
      const before = possible(s)
      s = act(s, id)
      assert.ok(possible(s).every((c) => before.includes(c)))
    }
    assert.equal(possible(s).length, 1)
    const end = act(s, possible(s)[0])
    assert.ok(report(end).matched)
    assert.deepEqual(available(end), [])
    assert.deepEqual(end, run(code, end.path))
  }
})
test('a correct guess is different from evidence and the wrong dispatch costs time', () => {
  const guess = act(begin('A'), 'tap'),
    wrong = act(begin('A'), 'pump')
  assert.equal(report(guess).supported, false)
  assert.ok(report(wrong).cost > report(guess).cost)
  assert.ok(report(wrong).restored > report(guess).restored)
  assert.ok(report(run('A', ['bath', 'tap'])).supported)
  assert.throws(() => act(wrong, 'bath'))
})

test('an early request for help preserves lunch even with a long repair', () => {
  const alone = report(run('E', ['map', 'level', 'well']))
  const helped = report(run('E', ['bridge', 'map', 'level', 'well']))
  assert.equal(alone.lunch, false)
  assert.equal(helped.lunch, true)
  assert.equal(helped.cost, alone.cost)
  assert.ok(assess(run('C', ['map', 'pressure']), 'pump').includes('possible'))
  assert.match(assess(run('C', ['map', 'signal']), 'pump'), /power present/)
})
import { assess } from '../src/pump/model.ts'
