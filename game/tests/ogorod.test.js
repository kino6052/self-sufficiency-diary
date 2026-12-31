import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, stock } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { ogorodPlan, compactGarden } from '../src/simulation/growingPlan.ts'
import { land, tendRows } from '../src/simulation/ogorod.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { independence } from '../src/simulation/independence.ts'
const start = (cfg = {}) => begin('home', 'Lublin-18', { ...ogorodPlan, cash: 1900, ...cfg })
test('20 sotok reserves home and paths and cannot allocate missing land', () => {
  assert.equal(land(start()).remaining, 800)
  assert.equal(land(start({ people: 2 })).remaining, 0)
  assert.equal(land(start({ people: 3 })).remaining, 0)
  assert.equal(land(start({ people: 3 })).field, 1000)
  assert.throws(() => start({ propertyM2: 401 }))
})
test('open ground takes seed money and labour, no food before lifting', () => {
  const s = start()
  const a = step(s, 'plot:sow:potato')
  assert.ok(a.cash < s.cash && a.field.today > 0)
  assert.equal(stock(a), stock(s))
  assert.throws(() => step(a, 'plot:sow:potato'))
  assert.throws(() => step(a, 'plot:lift:potato'))
  const b = run(a, Array(110).fill('end'))
  const h = step(b, 'plot:lift:potato')
  assert.ok(h.totals.harvest > 0)
  assert.throws(() => step(h, 'plot:lift:potato'))
})
test('compact gardens feed one and two residents with a single worker on Lublin-18', () => {
  for (const people of [1, 2]) {
    const save = fresh('home', 'Lublin-18', compactGarden(people))
    save.path = ['status:growing', ...Array(1095).fill('book:goalDay'), 'status:balance']
    const s = restore(save)
    assert.equal(s.beds.length, 16 * people)
    assert.equal(land(s).remaining, 1600 - 670 * people)
    assert.ok(independence(s).shares.food >= 0.8)
    assert.equal(s.totals.short, 0)
    assert.equal(s.plot.lost, 0)
  }
})
test('rain, hoeing and the harvest deadline matter in open ground', () => {
  const planted = (rainChance) => step(start({ rainChance }), 'plot:sow:potato')
  const wait = (s, n) => run(s, Array(n).fill('end'))
  const wet = wait(planted(100), 21)
  const harvest = (s) => step(s, 'plot:lift:potato').plot.harvest.potato
  const ignored = wait(wet, 84)
  assert.ok(harvest(wait(step(wet, 'plot:hoe:potato'), 84)) > harvest(ignored))
  assert.ok(harvest(ignored) > harvest(wait(planted(0), 105)))
  const late = wait(ignored, 22)
  assert.equal(late.plot.lost, harvest(ignored))
  assert.throws(() => step(late, 'plot:lift:potato'))
})
test('paced rows protect the harvest while keeping peak gardening under 20 hours for one', () => {
  const save = fresh('home', 'Lublin-18', { ...compactGarden(1), gardenHours: 20 })
  save.path = ['status:growing', ...Array(1095).fill('book:goalDay'), 'status:balance']
  const s = restore(save)
  assert.ok(s.tech.runs >= 0 && !s.tech.rack)
  assert.ok(independence(s).shares.food >= 0.8)
  assert.equal(s.plot.lost, 0)
  assert.equal(s.totals.short, 0)
  const peak = Math.max(
    ...s.field.minutes.map((_, i) => s.field.minutes.slice(i, i + 7).reduce((n, m) => n + m, 0)),
  )
  assert.ok(peak <= 1200, String(peak))
})
test('a busy week defers lifting until the harvest is at risk', () => {
  const s = run(step(start({ gardenHours: 20 }), 'plot:sow:potato'), Array(105).fill('end'))
  const attempts = []
  const record = (id) => {
    attempts.push(id)
    return true
  }
  s.field.minutes.fill(200)
  tendRows(s, record)
  assert.deepEqual(attempts, [])
  const late = run(s, Array(19).fill('end'))
  late.field.minutes.fill(200)
  tendRows(late, record)
  assert.deepEqual(attempts, ['plot:lift:potato'])
})
