import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, act, run, options, retrospective, starts } from '../src/day/model.ts'

test('research takes real time and a missed return stays in the diary', () => {
  const late = run('rush', ['research', 'research', 'research', 'research'])
  assert.ok(late.time >= 13 * 60)
  assert.ok(late.missed)
  const returned = act(late, 'return')
  assert.ok(returned.returned)
  assert.ok(returned.missed)
  assert.deepEqual(returned.entries.slice(0, late.entries.length), late.entries)
})
test('a question reveals a smaller alternative and a priority can change', () => {
  const p = begin('rush')
  assert.throws(() => act(p, 'pickup'))
  const q = run('rush', ['focusGarden', 'ask', 'focusLoan', 'pickup'])
  assert.equal(q.focus, 'loan')
  assert.ok(q.returned)
  assert.ok(!q.missed)
  assert.ok(!p.returned)
})
test('early closure advances the world even when the player rests', () => {
  const rain = run('rain', ['close'])
  assert.ok(rain.spoiled)
  assert.equal(rain.day, 2)
  assert.ok(!run('rain', ['shelter', 'close']).spoiled)
  assert.ok(!run('quiet', ['close']).spoiled)
})
test('it is possible to decline the build, enjoy leisure and finish the weekend', () => {
  const path = ['walk', 'trial', 'novel', 'close', 'film', 'close', 'close']
  const p = run('quiet', path)
  assert.ok(p.finished)
  assert.ok(p.joy > 0)
  assert.ok(!p.built)
  assert.ok(p.trial)
  assert.deepEqual(options(p), [])
  assert.ok(retrospective(p).length)
  assert.deepEqual(
    p,
    path.slice(3).reduce(act, JSON.parse(JSON.stringify(run('quiet', path.slice(0, 3))))),
  )
})

test('focus saves preparation time and deliberation only uses discovered information', () => {
  const focus = run('quiet', ['focusLoan'])
  assert.ok(duration(focus, 'return') < duration(begin('quiet'), 'return'))
  const before = act(focus, 'question')
  assert.match(before.entries.at(-1).text, /don’t know/)
  assert.match(run('quiet', ['ask', 'focusLoan', 'question']).entries.at(-1).text, /next week/)
})
test('a missed deadline cannot be undone, and rest changes later work', () => {
  const tired = begin('rush')
  const refreshed = act(tired, 'novel')
  assert.ok(duration(refreshed, 'build') < duration(tired, 'build'))
  for (const id of Object.keys(starts)) {
    const p = run(id, ['close', 'close', 'close'])
    assert.equal(
      p.entries.every((e, i, a) => !i || e.day > a[i - 1].day || e.time >= a[i - 1].time),
      true,
    )
    assert.throws(() => act(p, 'close'))
  }
})
import { duration } from '../src/day/model.ts'

test('putting a project aside hides it for a day without freezing consequences', () => {
  const p = run('rain', ['focusBoxes', 'question', 'defer'])
  assert.ok(!options(p).includes('shelter'))
  assert.ok(!options(p).includes('focusBoxes'))
  const tomorrow = act(p, 'close')
  assert.ok(tomorrow.spoiled)
  assert.ok(options(tomorrow).includes('replace'))
  assert.ok(options(act(p, 'reopen')).includes('shelter'))
})

import { outlook, preview, available, primary } from '../src/day/model.ts'

test('only discovered deadlines affect previews and exact finishes count', () => {
  const morning = begin('rain')
  assert.deepEqual(outlook(morning), [])
  assert.equal(preview(morning, 'build'), '180 min')
  const checked = act(morning, 'forecast')
  assert.match(outlook(checked)[0], /Rain.*Friday 12:00/)
  assert.match(preview(checked, 'build'), /Rain/)
  assert.match(preview(checked, 'close'), /Rain/)
  assert.equal(preview({ ...checked, time: 700 }, 'shelter'), '20 min')
  assert.match(preview({ ...checked, time: 701 }, 'shelter'), /Rain/)
  assert.deepEqual(outlook(act(checked, 'shelter')), [])
})
test('missed events stay visible the next morning, even without a forecast or call', () => {
  assert.match(outlook(run('rain', ['close']))[0], /wet/)
  assert.match(outlook(run('rush', ['close']))[0], /Ania/)
  assert.match(outlook(run('rush', ['ask']))[0], /Friday 13:00/)
})
test('too little time explains a blocked choice without enabling it', () => {
  const p = { ...begin('quiet'), time: 1100 }
  assert.ok(available(p).includes('build'))
  assert.ok(!options(p).includes('build'))
  assert.match(preview(p, 'build'), /80 min short/)
  assert.throws(() => act(p, 'build'))
})
test('the chosen priority brings relevant actions forward without locking out alternatives', () => {
  const p = run('quiet', ['focusGarden', 'walk'])
  assert.ok(primary(p, 'trial'))
  assert.ok(!primary(p, 'return'))
  assert.ok(options(p).includes('return'))
  assert.ok(primary(act(p, 'trial'), 'focusLoan'))
})
