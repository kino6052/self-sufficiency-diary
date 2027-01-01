import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parsePlan, showPlan, readPlan } from '../plan.js'

const first =
  '# 08 Equipment\n## 08.1 Heat\n- Test\n  - [x] Charge once\n  - [ ] Reload\nProof pending\n'
const second = '## 08.2 Power\n- Test\n  - [ ] Voltage\nProof pending\n'
test('show only the next slice and derive progress from nested checkboxes', () => {
  const plan = parsePlan('08.md', first + second)
  assert.match(showPlan(plan), /Reload/)
  assert.doesNotMatch(showPlan(plan), /Voltage/)
  assert.match(showPlan(plan, '08.2'), /Voltage/)
  assert.match(showPlan(plan, '--list'), /1\/2/)
  const complete = first.replace('[ ]', '[x]').replace('pending', 'heater test and reload passed')
  assert.match(showPlan(parsePlan('08.md', complete + second)), /Voltage/)
  assert.match(showPlan(parsePlan('08.md', complete)), /complete/i)
})
test('flag incomplete evidence, invalid markers and duplicate work IDs', () => {
  assert.throws(() => parsePlan('08.md', first.replace('[ ]', '[x]')), /Proof/)
  assert.throws(() => parsePlan('08.md', first.replace('[ ]', '[-]')), /checkbox/)
  assert.throws(() => parsePlan('08.md', first + second.replace('08.2', '08.1')), /uplicate/)
})
test('the live checklist is readable, with distinct IDs and nonempty steps', () => {
  const plan = readPlan()
  assert.ok(plan.length)
  assert.equal(new Set(plan.map((p) => p.id)).size, plan.length)
  assert.ok(plan.every((p) => p.total > 0))
})
