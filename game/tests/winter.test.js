import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather, date } from '../src/simulation/state.ts'
import { step } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'

test('winter rehearsal keeps today intact and two playable paths share the same winter', () => {
  const original = begin('home', 'Lublin-18')
  const comparison = step(original, 'winter:compare')
  assert.deepEqual({ ...comparison, log: original.log, last: original.last }, original)
  assert.match(comparison.last, /Winter 2027/)
  const plain = step(original, 'winter:basic'),
    prepared = step(original, 'winter:prepare')
  assert.equal(date(plain), '1 Mar 2027')
  for (const day of [0, 100, 200, 300, plain.day]) {
    const { heat: basicHeat, ...a } = weather({ ...plain, day })
    const { heat: sealedHeat, ...b } = weather({ ...prepared, day })
    assert.deepEqual(a, b)
    assert.ok(sealedHeat <= basicHeat)
  }
  assert.equal(plain.shed, false)
  assert.ok(prepared.shed && prepared.insulated)
  assert.ok(prepared.totals.heat < plain.totals.heat)
  for (const s of [plain, prepared]) {
    const winter = s.seasons.at(-1)
    assert.equal(winter.name, 'Winter 2027')
    assert.match(comparison.last, new RegExp(winter.stats.bought + ' kg bought'))
    assert.ok(step(s, 'end').day > s.day)
  }
})
test('a midwinter rehearsal only compares remaining days and respects blocked work', () => {
  const s = begin('home', 'Lublin-18', {
    boards: 0,
    cell: false,
    minutes: 40,
    shop: false,
    groceries: 0,
  })
  s.day = 315
  assert.equal(date(s), '26 Feb 2027')
  s.totals.spoiled = 999
  const comparison = step(s, 'winter:compare')
  assert.match(comparison.last, /26 Feb 2027/)
  assert.doesNotMatch(comparison.last, /999/)
  assert.match(comparison.last, /3 kg short/)
  const later = step(s, 'winter:prepare')
  assert.ok(!later.shed && !later.insulated)
  assert.equal(later.day, s.day + 3)
})
test('winter copy can reload from an exported save and rejects unsupported strategies', () => {
  const save = fresh('home', 'Lublin-18')
  save.path = ['think', 'winter:prepare']
  const replay = restore(JSON.parse(JSON.stringify(save)))
  assert.deepEqual(replay, restore(save))
  assert.throws(() => step(replay, 'winter:invalid'))
})
test('a store finished before a large late harvest can prevent real winter waste', () => {
  const s = begin('home', 'Lublin-18', {
    bedCount: 8,
    storage: 240,
    groceries: 0,
    cash: 2000,
    minutes: 600,
  })
  s.day = 198
  s.storeLeft = 20
  for (const bed of s.beds)
    Object.assign(bed, {
      crop: 'carrot',
      lot: 'late',
      days: 100,
      planted: s.day - 99,
      growth: 95,
      wet: 2,
    })
  const a = step(s, 'winter:basic').seasons.at(-1).stats
  const b = step(s, 'winter:prepare').seasons.at(-1).stats
  assert.ok(a.spoiled > b.spoiled)
  assert.ok(a.bought > b.bought)
})
