import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { step } from '../src/simulation/engine.ts'
import { independence, improvements } from '../src/simulation/independence.ts'
import { largeGarden, balancedGarden } from '../src/simulation/growingPlan.ts'

test('optional projects wait when evenings disappear, with old diaries unchanged', () => {
  const s = begin('home', 'Lublin-18', { cash: 2000, solar: 0 })
  const b = step(s, 'end')
  b.mind.stress = 2
  assert.deepEqual(improvements(b, true), [])
  b.mind.stress = 0
  b.mind.evenings = Array(7).fill(false)
  assert.deepEqual(improvements(b, true), [])
  const old = fresh('home', 'Lublin-18')
  delete old.config.restFirst
  assert.equal(restore(old).cfg.restFirst, false)
})
test('same equipment and land, fewer hours and ample food with the lighter plan', () => {
  function compare(plan) {
    const save = fresh('home', 'Lublin-18', { ...plan, cash: 1900, smartGarden: true })
    save.path = ['tech:rows', ...Array(1095).fill('book:goalDay')]
    return restore(save)
  }
  const full = compare(largeGarden),
    light = compare(balancedGarden)
  assert.match(step(light, 'status:balance').last, /quiet evenings/)
  assert.ok(light.totals.leisure > full.totals.leisure)
  assert.equal(light.beds.length, 60)
  assert.equal(full.beds.length, 93)
  assert.equal(light.totals.short + light.totals.cold + light.totals.thirst, 0)
  assert.ok(independence(light).shares.food > 0.85)
  assert.ok(light.totals.work < full.totals.work)
  assert.ok(
    light.totals.unplanned + light.totals.leisure > full.totals.unplanned + full.totals.leisure,
  )
  assert.ok(light.mind.quietDays >= full.mind.quietDays)
})
