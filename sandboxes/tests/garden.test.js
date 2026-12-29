import { test } from 'node:test'
import assert from 'node:assert/strict'
import { play, preset, validate, stages } from '../src/garden/model.ts'

test('a mixed report cannot distinguish two reversed plots', () => {
  const a = preset('lane'),
    b = preset('hill')
  assert.deepEqual(play(a, 'soil', ['mix']).log, play(b, 'soil', ['mix']).log)
  assert.notDeepEqual(play(a, 'soil', ['separate']).log, play(b, 'soil', ['separate']).log)
  assert.ok(play(a, 'soil', ['a']).yieldKg < play(a, 'soil', ['b']).yieldKg)
})
test('calendar accounts for clearing after the last picking, including exact fit', () => {
  const c = preset('lane')
  c.last = 11
  c.clear = 1
  c.deadline = 12
  const p = play(c, 'calendar', ['check', 'wait'])
  assert.equal(p.openWeek, 13)
  assert.equal(p.second, 0)
  c.deadline = 13
  assert.ok(play(c, 'calendar', ['wait']).second > 0)
  assert.ok(play(c, 'calendar', ['early']).yieldKg < play(c, 'calendar', ['wait']).yieldKg)
})
test('a linked season carries field losses, delays and costs forward', () => {
  const c = preset('lane')
  const path = ['separate', 'b', 'next', 'check', 'wait', 'next', 'count', 'trade']
  const p = play(c, 'soil', path)
  assert.equal(p.stage, 'failure')
  assert.equal(p.used + p.traded + p.bought, p.demand)
  assert.equal(p.used + p.surplus, p.harvest + c.stock)
  assert.equal(p.spent, c.testCost * 2 + p.bought * c.price)
  assert.deepEqual(play(JSON.parse(JSON.stringify(c)), 'soil', JSON.parse(JSON.stringify(path))), p)
  assert.throws(() => play(c, 'soil', ['next']))
})
test('counting stock prevents duplicate purchases, names and values are configurable', () => {
  const c = { ...preset('lane'), neighbor: 'Jo', stock: 4, price: 7, demand: 40, loss: 100 }
  const p = play(c, 'failure', ['count', 'shop'])
  assert.equal(p.bought, 36)
  assert.equal(p.spent, 252)
  assert.equal(play(c, 'failure', ['shop']).surplus, 4)
  assert.match(play(c, 'failure', []).actions.find((a) => a.id === 'trade').label, /Jo/)
})
test('a separate register survives a lost outer label and mixing cannot restore identity', () => {
  const c = { ...preset('hill'), labelLost: true }
  assert.equal(play(c, 'seeds', ['tag', 'sow']).traced, false)
  assert.equal(play(c, 'seeds', ['register', 'sow']).traced, true)
  assert.equal(play(c, 'seeds', ['mix', 'sow']).traced, false)
  assert.equal(play(c, 'seeds', ['mix', 'replace']).spent, c.seedPrice)
})
test('a missed second crop cannot produce a saved lot', () => {
  const c = { ...preset('lane'), deadline: 1 }
  const p = play(c, 'calendar', ['wait', 'next', 'shop', 'next'])
  assert.ok(!p.actions.some((a) => a.id === 'register'))
  assert.ok(p.actions.some((a) => a.id === 'replace'))
})
test('settings reject impossible inputs and every scenario is serializable', () => {
  for (const id of ['lane', 'hill', 'yard'])
    for (const stage of Object.keys(stages)) assert.ok(play(preset(id), stage, []).actions.length)
  for (const change of [
    { loss: 101 },
    { price: -1 },
    { neighbor: '' },
    { last: 1.2 },
    { labelLost: 'yes' },
  ])
    assert.throws(() => validate({ ...preset('lane'), ...change }))
})

test('calendar respects distinct growth windows and the season boundary', () => {
  const c = { ...preset('lane'), last: 8, clear: 1, deadline: 14, duration: 6, endWeek: 15 }
  const p = play(c, 'calendar', ['wait'])
  assert.equal(p.openWeek, 10)
  assert.equal(p.second, c.secondKg)
  const late = play({ ...c, endWeek: 14 }, 'calendar', ['wait'])
  assert.equal(late.second, 0)
  assert.match(late.summary.join(' '), /season ends/)
  assert.ok(play({ ...c, endWeek: 14 }, 'calendar', ['move']).second > 0)
})
test('no loss, fully stocked pantry and empty second lot remain truthful', () => {
  const c = { ...preset('lane'), loss: 0, secondKg: 0, stock: 50, demand: 1 }
  assert.doesNotMatch(play(c, 'failure', []).log[0], /short of/)
  assert.doesNotMatch(play(c, 'failure', ['shop']).summary.join(' '), /ordered/)
  assert.ok(!play(c, 'seeds', []).actions.some((a) => a.id === 'register'))
})

test('every linked choice path has a balanced ledger and terminates', () => {
  for (const site of ['lane', 'hill', 'yard']) {
    const c = preset(site)
    function visit(path) {
      const p = play(c, 'soil', path)
      assert.equal(
        p.minutes,
        p.history.reduce((sum, event) => sum + event.minutes, 0),
      )
      assert.equal(
        p.spent,
        p.history.reduce((sum, event) => sum + event.spent, 0),
      )
      if (!p.actions.length) {
        assert.ok(p.stage === 'seeds' && p.done)
        assert.equal(p.harvest + c.stock + p.traded + p.bought, p.demand + p.surplus)
        return
      }
      for (const choice of p.actions) visit([...path, choice.id])
    }
    visit([])
  }
})
