import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { compactGarden } from '../src/simulation/growingPlan.ts'
const start = (options = {}) =>
  begin('home', 'Lublin-18', { ...compactGarden(1), cash: 2000, rainChance: 100, ...options })
function season() {
  const s = step(start(), 'plot:sow:potato')
  return step(run(s, Array(105).fill('end')), 'plot:lift:potato')
}
test('repeated potatoes deplete the same ground and rotation takes planning time', () => {
  const s = season()
  assert.equal(s.plot.soil.cells.filter((x) => x.fertility < 100).length, 34)
  const next = run(s, Array(260).fill('end'))
  const repeat = step(next, 'plot:sow:potato')
  const plan = step(next, 'plot:rotate')
  assert.ok(plan.left < next.left)
  const shifted = step(plan, 'plot:sow:potato')
  assert.equal(repeat.plot.soil.repeated, 34)
  assert.equal(shifted.plot.soil.repeated, 0)
  assert.ok(shifted.plot.strips[0].quality > repeat.plot.strips[0].quality)
  assert.throws(() => step(repeat, 'plot:rotate'))
})
test('residues mature once and spreading spends finished compost', () => {
  const s = season()
  const pile = step(s, 'plot:pile')
  assert.throws(() => step(pile, 'plot:pile'))
  assert.equal(pile.compost, s.compost)
  const ripe = run(pile, Array(s.cfg.compostDays).fill('end'))
  assert.equal(ripe.compost, s.compost + 1)
  const fed = step(ripe, 'plot:feed')
  assert.equal(fed.compost, s.compost)
  assert.ok(fed.plot.soil.cells[0].fertility > s.plot.soil.cells[0].fertility)
  assert.throws(() => step(fed, 'plot:feed'))
})
test('partial kilograms count once across sections of the same crop and season', () => {
  const a = run(start({ rowBatch: 2 }), [
    'plot:sow:bean',
    'plot:sow:bean',
    ...Array(21).fill('end'),
    'plot:hoe:bean',
    'plot:hoe:bean',
    ...Array(79).fill('end'),
  ])
  const first = step(a, 'plot:lift:bean')
  assert.equal(first.plot.harvest.bean, 0)
  assert.equal(first.plot.grams.bean, 500)
  const second = step(first, 'plot:lift:bean')
  assert.equal(second.plot.harvest.bean, 1)
  assert.equal(second.plot.grams.bean, 0)
})
test('unharvested ground also depletes and cannot generate collected residues', () => {
  const s = run(start(), ['plot:sow:potato', ...Array(128).fill('end')])
  assert.equal(s.plot.soil.feedable, 34)
  assert.equal(s.plot.soil.residue, 0)
  assert.ok(s.plot.lost > 0)
})
