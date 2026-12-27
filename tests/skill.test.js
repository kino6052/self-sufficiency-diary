import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, act, run, options, measure, stage } from '../src/skill/model.ts'

test('reading reveals an action but awards no practical success', () => {
  const p = begin('home')
  assert.throws(() => act(p, 'cross'))
  const q = act(p, 'guide')
  assert.ok(options(q).includes('cross'))
  assert.equal(q.independent, 0)
  assert.equal(stage(q), stage(p))
  assert.equal(q.results.length, 0)
})
test('a failed check reveals a new question and leaves the pegs in place', () => {
  const p = begin('home')
  const q = act(p, 'check')
  assert.equal(q.failed, 1)
  assert.deepEqual(measure(q), measure(p))
  assert.ok(options(q).includes('cross'))
  assert.equal(q.round, 0)
})
test('demonstrated work does not qualify for independent routine', () => {
  const coached = run('home', ['coach', 'left5', 'left5', 'check'])
  assert.equal(coached.independent, 0)
  assert.equal(coached.round, 1)
  assert.ok(!options(coached).includes('routine'))
})
test('two independent layouts unlock routine only in familiar conditions', () => {
  const familiar = run('home', ['guide', 'left5', 'left5', 'check', 'right5', 'check'])
  assert.ok(options(familiar).includes('routine'))
  const changed = act(familiar, 'routine')
  assert.ok(!options(changed).includes('routine'))
  assert.equal(measure(changed).across, measure(changed).back)
  assert.notEqual(measure(changed).rear, measure(changed).front)
  assert.equal(act(changed, 'check').round, 3)
})

test('a confident mistake is recorded even after a successful correction', () => {
  const s = run('home', ['confident', 'check', 'left5', 'left5', 'check'])
  assert.equal(s.results[0].overconfident, true)
  assert.equal(s.results[0].failed, 1)
  assert.equal(s.confidence, undefined)
})
test('all three plots can be resolved from measurements without coaching', () => {
  for (const course of ['home', 'orchard', 'allotment']) {
    let p = act(begin(course), 'guide')
    for (let i = 0; i < 4; i++) {
      p = act(p, 'span')
      let m = measure(p)
      while (m.rear !== m.front) {
        const narrow = m.rear < m.front
        p = act(act(p, narrow ? 'aLeft' : 'aRight'), narrow ? 'bRight' : 'bLeft')
        m = measure(act(p, 'span'))
      }
      p = act(p, 'cross')
      while (measure(p).across !== measure(p).back) {
        p = act(p, measure(p).across > measure(p).back ? 'left5' : 'right5')
        p = act(p, 'cross')
      }
      p = act(p, 'check')
    }
    assert.equal(p.independent, 4)
    assert.equal(p.round, 4)
    assert.deepEqual(run(course, p.path), p)
    assert.deepEqual(options(p), ['again'])
  }
})

test('asking again after a move gives updated guidance and retains guided status', () => {
  const p = run('home', ['coach', 'left5'])
  const next = act(p, 'coach')
  assert.match(next.entries.at(-1).text, /by 5 cm/)
  assert.throws(() => act(next, 'coach'))
  assert.equal(run('home', [...next.path, 'left5', 'check']).results[0].mode, 'guided')
})
test('a second practice set retains knowledge and the record of the first', () => {
  const p = run('home', [
    'guide',
    'left5',
    'left5',
    'check',
    'right5',
    'check',
    'routine',
    'span',
    'aLeft',
    'bRight',
    'check',
    'again',
  ])
  assert.equal(p.round, 0)
  assert.equal(p.results.length, 4)
  assert.ok(options(p).includes('routine'))
  assert.ok(options(p).includes('cross'))
  assert.equal(p.overconfident, false)
})
