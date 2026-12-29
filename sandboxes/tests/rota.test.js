import { test } from 'node:test'
import assert from 'node:assert/strict'
import { generate, configure } from '../../shared/world/generate.ts'
import { rota, defaults, calendar } from '../src/world/rota.ts'
const ready = ['ask0', 'brief0', 'ask1', 'brief1']
test('promises need handovers. A rehearsal needs a final check before commitment', () => {
  const w = generate('Weekend')
  assert.equal(rota(w, ['ask0', 'ask1']).gaps, 4)
  assert.throws(() => rota(w, [...ready, 'finish']))
  assert.throws(() => rota(w, ['brief0']))
  assert.throws(() => rota(w, ['ask0', 'ask0']))
  assert.equal(rota(w, ['ask1', 'wait']).minutes, defaults.call)
  assert.equal(rota(w, ['test', 'home5', 'home6', 'finish']).minutes, 14 * defaults.visit)
  assert.throws(() => rota(w, ['test', 'home5', 'home6', 'finish', 'wait']))
})
test('across villages, plans respect availability, travel, cancellations and daily budgets', () => {
  const outcomes = new Set()
  for (let i = 0; i < 100; i++) {
    const w = generate('spring ' + i)
    const before = rota(w, ready)
    const start = [...ready, 'test']
    const p = rota(w, start)
    assert.deepEqual(p, rota(JSON.parse(JSON.stringify(w)), start))
    outcomes.add(before.gaps + '-' + p.gaps)
    assert.ok(p.gaps >= before.gaps)
    if (p.gaps) assert.throws(() => rota(w, [...start, 'finish']))
    const slots = calendar(w, defaults, true)
    for (const person of slots) {
      for (const day of [5, 6]) {
        const visits = p.assignments.flatMap((id, k) =>
          id === person.id && Math.floor(k / 2) === day ? [k] : [],
        )
        assert.ok(visits.every((k) => person.free[k]))
        assert.ok(visits.length * person.cost[day] <= person.budget[day])
      }
    }
    const path = [...start]
    for (const day of [5, 6])
      if (p.assignments.slice(day * 2, day * 2 + 2).includes(-1)) path.push('home' + day)
    const end = rota(w, [...path, 'finish'])
    assert.equal(end.gaps, 0)
    assert.equal(
      end.minutes,
      2 * (defaults.call + defaults.brief) +
        defaults.visit * end.assignments.filter((id) => id === 2).length,
    )
    assert.equal(
      end.owed,
      w.settings.helpMin * new Set(end.assignments.filter((id) => id !== 2)).size,
    )
  }
  assert.ok(outcomes.size > 4)
})
test('names preserve mechanics. Bridge damage only adds travel across the river', () => {
  const w = generate('map')
  const changed = configure(w, { neighbour: 'Ada', grower: 'Ola' })
  assert.deepEqual(rota(w, ready).assignments, rota(changed, ready).assignments)
  const base = calendar(w, defaults, false)
  const damage = calendar({ ...w, rough: w.rough + 1 }, defaults, false)
  assert.equal(base[0].cost[5], damage[0].cost[5])
  assert.ok(base[1].cost[5] < damage[1].cost[5])
  assert.throws(() => rota(w, [], { ...defaults, visit: -1 }))
})
test('a second week carries actual obligations, changes calendars and respects discretionary time', () => {
  const w = generate('spring 2')
  const path = [...ready, 'test', 'finish']
  const first = rota(w, path)
  assert.equal(first.owed, 120)
  const second = rota(w, [...path, 'next'])
  assert.equal(second.debt, first.owed)
  assert.equal(second.minutes, first.minutes + first.owed)
  assert.equal(second.gaps, 4)
  assert.notDeepEqual(calendar(w, defaults, true, 1), calendar(w, defaults, true, 2))
  const tight = { ...defaults, weekMin: 285 }
  const busy = [...path, 'next', 'test', 'home5', 'home6']
  assert.throws(() => rota(w, [...busy, 'finish'], tight))
  const stop = rota(w, [...busy, 'wait'], tight)
  assert.equal(stop.minutes, first.minutes + first.owed)
  assert.ok(stop.summary.join(' ').includes('120'))
})
