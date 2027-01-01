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

test('effort groups consecutive unfinished work without skipping prerequisites', () => {
  const task = (id, effort, done = false) =>
    '## 15.' +
    id +
    ' Task ' +
    id +
    ' [' +
    effort +
    ']\n  - [' +
    (done ? 'x' : ' ') +
    '] Verify\nProof ' +
    (done ? 'passed' : 'pending') +
    '\n'
  const stage = '# 15 Review\n'
  const plan = parsePlan(
    '15-review.md',
    stage +
      task(1, 'High', true) +
      task(2, 'Medium') +
      task(3, 'Medium') +
      task(4, 'Extra High') +
      task(5, 'Medium'),
  )
  assert.equal(
    showPlan(plan, '--effort'),
    [
      'Next · Medium',
      '  15.2 Task 2 · 0/1',
      '  15.3 Task 3 · 0/1',
      'Then · Extra High',
      '  15.4 Task 4 · 0/1',
      'Then · Medium',
      '  15.5 Task 5 · 0/1',
    ].join('\n'),
  )
  assert.match(showPlan(plan), /15.2 Task 2 \[Medium\]/)
  assert.match(showPlan(plan.slice(0, 1), '--effort'), /complete/i)
  assert.throws(() => parsePlan('15-review.md', stage + task(1, 'Huge')), /effort/)
  assert.match(showPlan(parsePlan('08.md', first), '--effort'), /08.1 Heat/)
})
