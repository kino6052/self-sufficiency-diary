import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, put } from '../src/simulation/state.ts'
import { actions, run, step, priority } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'

test('debug copies replay safely without changing their source or bypassing field limits', () => {
  const original = fresh('home', 'Lublin-18')
  original.path = ['think']
  const before = restore(original)
  assert.throws(() => step(before, 'debug:boards:8'))
  const copy = structuredClone(original)
  copy.path.push('debug:start', 'debug:boards:8', 'debug:left:60')
  const s = restore(copy)
  assert.ok(s.debug)
  assert.equal(s.boards, 8)
  assert.equal(s.left, 60)
  assert.deepEqual(restore(original), before)
  for (const id of [
    'debug:water:999999',
    'debug:cash:-2',
    'debug:__proto__:1',
    'debug:left:NaN',
    'debug:start',
  ])
    assert.throws(() => step(s, id))
  assert.deepEqual(restore(JSON.parse(JSON.stringify(copy))), s)
})

test('store survives a night and costs the same as one continuous build', () => {
  const save = fresh('home', 'Lublin-18', { boards: 4, grid: false, solar: 0 })
  save.path = ['borrow', 'store:frame', 'return', 'tomorrow:store:work', 'end']
  const s = restore(save)
  assert.equal(s.boards, 0)
  assert.equal(s.charge, s.cfg.charge - 50)
  assert.equal(s.drill, false)
  assert.equal(priority(s).id, 'store:work')
  assert.match(step(s, 'status:land').last, /70 min/)
  assert.throws(() => step(s, 'build'))
  put(s, 'potato', 3, 'home', 'early')
  const finished = run(s, ['store:work', 'store:work'])
  assert.ok(finished.shed)
  assert.equal(
    finished.totals.work,
    run(begin('home', save.seed, save.config), ['borrow', 'build', 'return']).totals.work,
  )
  assert.equal(finished.charge, s.charge)
  put(finished, 'potato', 3, 'home', 'late')
  const expiry = (s, id) => s.food.find((f) => f.lot === id).expires
  assert.equal(expiry(s, 'early'), expiry(finished, 'early'))
  assert.ok(expiry(finished, 'late') > expiry(s, 'early'))
  assert.ok(!actions(finished).some((a) => a.id.startsWith('store:')))
})
test('short days and power limits apply before a frame consumes anything', () => {
  const s = run(begin('home', 'Lublin-18', { boards: 4, minutes: 70, grid: false, charge: 49 }), [
    'borrow',
  ])
  assert.throws(() => step(s, 'store:frame'), /Wh/)
  s.charge = 50
  assert.throws(() => step(s, 'build'), /min short/)
  const framed = step(s, 'store:frame')
  assert.equal(framed.left, 5)
  assert.throws(() => step(framed, 'store:work'), /min short/)
})

test('a planned full build follows partial progress and uses custom project costs', () => {
  const state = begin('home', 'Lublin-18', {
    storeBoards: 2,
    storeWh: 10,
    storeFrameMin: 20,
    storeHandMin: 45,
    storeSession: 30,
  })
  const framed = run(state, ['borrow', 'tomorrow:build', 'store:frame', 'return', 'end'])
  assert.equal(priority(framed).id, 'store:work')
  assert.equal(framed.intent.min, 30)
  assert.equal(framed.intent.wh, 0)
  const next = step(framed, 'store:work')
  assert.equal(next.storeLeft, 15)
  assert.equal(next.intent, null)
  assert.equal(actions(next).find((a) => a.id === 'store:work').min, 15)
  assert.ok(step(next, 'store:work').shed)
})
