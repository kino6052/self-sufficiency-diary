import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather } from '../src/simulation/state.ts'
import { run, step } from '../src/simulation/engine.ts'
import { compactGarden } from '../src/simulation/growingPlan.ts'
const start = (cfg = {}) =>
  begin('home', 'Lublin-18', { ...compactGarden(1), seasonChance: 100, patchChance: 0, ...cfg })
function spell(s, name) {
  for (let day = 0; day < 180; day++) {
    const w = weather({ ...s, day })
    if (w.spell === name) return day
  }
  throw Error('Missing ' + name)
}
test('seeded spells persist, affect roads and preserve unrelated weather draws', () => {
  const s = start()
  const dry = spell(s, 'drought'),
    wet = spell(s, 'downpour')
  for (let day = dry; day < dry + 12; day++) assert.equal(weather({ ...s, day }).rain, 0)
  for (let day = wet; day < wet + 4; day++) {
    const w = weather({ ...s, day }),
      normal = weather({ ...start({ seasonChance: 0 }), day })
    assert.ok(w.muddy && w.rain >= 4)
    assert.equal(normal.spell, null)
    assert.equal(w.grid, normal.grid)
    assert.equal(w.signal, normal.signal)
  }
})
test('a late frost hits exposed crops and blossom but a covered bed escapes', () => {
  const s = start({ orchard: true })
  s.day = spell(s, 'frost')
  for (const b of s.beds)
    Object.assign(b, {
      crop: 'tomato',
      planted: s.day - 15,
      days: 90,
      wet: 3,
      growth: 12,
      weedDue: 100,
    })
  s.beds[1].covered = true
  s.fruit.apple.planted = 2023
  const next = step(s, 'end')
  assert.ok(next.beds[0].growth < next.beds[1].growth)
  assert.ok(next.fruit.apple.stress > 0)
  assert.equal(next.field.frostBeds, 1)
})
test('an outbreak creates a hidden problem and spreads unless treated', () => {
  const s = start({ bedCount: 10 })
  s.day = spell(s, 'outbreak')
  for (const b of s.beds)
    Object.assign(b, { crop: 'carrot', planted: s.day - 15, days: 100, wet: 3, weedDue: 200 })
  const a = step(s, 'end')
  assert.equal(a.field.issue.cause, 'pests')
  assert.doesNotMatch(a.field.news, /pests/i)
  assert.ok(run(a, ['end', 'end', 'end']).field.issue.beds.length > a.field.issue.beds.length)
  assert.equal(run(a, ['field:look', 'field:pests', 'end']).field.issue, null)
})
test('emergency row watering spends time and actual water, protects the household and needs someone home', () => {
  const s = step(start({ water: 600 }), 'plot:sow:potato')
  s.day = spell(s, 'drought')
  s.plot.strips[0].moisture = 0
  s.left = 600
  const a = step(s, 'plot:water')
  assert.equal(s.water - a.water, 34 * 5)
  assert.ok(a.left < s.left)
  assert.throws(() => step(a, 'plot:water'))
  const home = step(a, 'end')
  const away = step(s, 'away:go:7')
  assert.ok(home.plot.strips[0].growth > away.plot.strips[0].growth)
  s.water = 34 * 5
  assert.throws(() => step(s, 'plot:water'))
})
test('a reading page ends on the first warning before the frost hits', () => {
  const s = start()
  s.day = spell(s, 'frost') - 1
  const a = step(s, 'book:goal')
  assert.match(a.last, /Frost tonight/)
  assert.equal(a.field.frostNights, 0)
  assert.equal(step(a, 'end').field.frostNights, 1)
})
test('heavy rain damages ripe beans even with soil tracking switched off', () => {
  const s = step(start({ soilCycles: false }), 'plot:sow:bean')
  s.day = spell(s, 'downpour')
  s.plot.strips[0].day = s.day - 100
  s.plot.strips[0].growth = 100
  const timely = step(s, 'plot:lift:bean')
  const delayed = run(s, ['end', 'end', 'plot:lift:bean'])
  assert.ok(timely.plot.harvest.bean > delayed.plot.harvest.bean)
  assert.equal(delayed.field.damagedRows, 100)
})
