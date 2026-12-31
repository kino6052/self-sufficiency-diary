import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { run, step, actions } from '../src/simulation/engine.ts'
import { largeGarden } from '../src/simulation/growingPlan.ts'
import { independence } from '../src/simulation/independence.ts'

function ready() {
  const s = begin('home', 'Lublin-18', {
    cash: 2000,
    minutes: 900,
    bedCount: 3,
    skipChance: 100,
    rainChance: 0,
  })
  s.beds.forEach((b) => (b.cleared = true))
  s.seeds.bean = 3
  return step(s, 'tech:rows')
}
test('a missed strip costs time, recovered seed can be tested and resown', () => {
  const s = ready()
  const bad = step(s, 'tech:sow')
  assert.equal(bad.seeds.bean, 3)
  assert.equal(bad.beds[0].crop, null)
  assert.equal(bad.field.today - s.field.today, s.cfg.sowMin)
  assert.throws(() => step(bad, 'tech:sow'))
  const good = run(bad, ['tech:test', 'tech:sow'])
  assert.equal(good.seeds.bean, 2)
  assert.equal(good.beds[0].crop, 'bean')
  assert.equal(good.beds[0].row, true)
  assert.equal(good.tech.skips, 1)
  assert.equal(good.tech.checkedLot, good.seedLots.bean)
})
test('wheel hoe setup is paid once per day and hand-planted beds stay manual', () => {
  const s = run(ready(), ['tech:test', 'tech:sow', 'tech:sow', 'plant:bean'])
  for (const b of s.beds) b.weedDue = s.day
  const cost = (x) => actions(x).find((a) => a.id === 'tech:hoe')?.min
  assert.equal(cost(s), s.cfg.hoeSetup + 2 * s.cfg.hoeMin)
  const hoed = step(s, 'tech:hoe')
  assert.equal(hoed.beds[2].weedDue, s.day)
  assert.equal(cost(hoed), undefined)
  hoed.beds[0].weedDue = s.day
  assert.equal(cost(hoed), s.cfg.hoeMin)
  assert.equal(cost(step(hoed, 'end')), s.cfg.hoeSetup + s.cfg.hoeMin)
})

test('durable tools use opening cash, remain usable after historical rain and require no power', () => {
  const s = begin('home', 'Lublin-18', { ...largeGarden, cash: 1900, rainChance: 0 })
  const a = step(s, 'tech:rows')
  assert.equal(a.cash, s.cash - s.cfg.rowPrice)
  assert.equal(a.charge, s.charge)
  assert.throws(() => step(a, 'tech:rows'))
  a.beds[0].drained = 40
  a.beds[0].cleared = true
  const b = run(a, ['tech:test', 'tech:sow'])
  assert.equal(b.tech.sown, 1)
  assert.equal(b.charge, s.charge)
  assert.equal(independence(b).score, null)
})
