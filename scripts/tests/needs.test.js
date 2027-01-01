import { test } from 'node:test'
import assert from 'node:assert/strict'
import { runNeeds } from '../needs.js'
import { existsSync } from 'node:fs'
import { needs } from '../../game/src/needs/catalog.ts'
import { settings } from '../../game/src/needs/settings.ts'
import { defaults, limits, labels } from '../../game/src/simulation/state.ts'
function query(...args) {
  const lines = []
  runNeeds(args, (...parts) => lines.push(parts.join(' ')))
  return lines.join('\n')
}
test('the checked-in simulation bindings match the needs catalog', () => {
  query('--check')
  const output = query('water', 'power')
  assert.match(output, /drinkUse/)
  assert.match(output, /voltageChance/)
  assert.doesNotMatch(output, /appleKg/)
})
test('every setting has one owner, a usable default and a label', () => {
  const keys = new Set()
  for (const [id, need] of Object.entries(needs)) {
    for (const dep of need.dependsOn) assert.ok(Object.hasOwn(needs, dep))
    for (const file of need.sources)
      assert.ok(existsSync('game/src/simulation/' + file + '.ts'), file)
    assert.ok(existsSync('game/tests/' + need.test + '.test.js'), id)
    for (const [key, [value, label, min, max]] of Object.entries(settings[id])) {
      assert.ok(!keys.has(key), key)
      keys.add(key)
      assert.equal(defaults[key], value)
      assert.equal(labels[key], label)
      if (typeof value === 'number') {
        assert.ok(Number.isInteger(value) && value >= min && value <= max, key)
        assert.deepEqual(limits(key), [min, max])
      }
    }
  }
  assert.deepEqual(keys, new Set(Object.keys(defaults)))
})
