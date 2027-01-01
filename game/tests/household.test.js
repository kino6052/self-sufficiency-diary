import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather } from '../src/simulation/state.ts'
import { run, step } from '../src/simulation/engine.ts'
const start = (options = {}) =>
  begin('home', 'Lublin-18', {
    upkeep: true,
    minutes: 900,
    cash: 10000,
    rainChance: 0,
    signalLoss: 0,
    outage: 0,
    voltageChance: 0,
    water: 120,
    wellCase: 1,
    testDays: 1,
    ...options,
  })
test('rain and utility water do not count as drinking water, distilled water costs $10 for 20 L', () => {
  const s = start({ drinking: 0 })
  assert.throws(() => step(s, 'pump'))
  assert.equal(step(s, 'end').totals.thirst, 3)
  const a = step(s, 'well:buy')
  assert.equal(a.cash, s.cash - 40)
  assert.equal(a.home.bought, 20)
  assert.equal(step(a, 'end').home.bought, 17)
})
test('failed treatment stays blocked until a successful bore and fresh test', () => {
  const s = run(start({ wellCase: 3, boreDays: 1, boreChance: 100 }), [
    'well:test',
    'end',
    'well:filter',
    'well:test',
    'end',
  ])
  assert.equal(s.home.result, 'failed')
  assert.throws(() => step(s, 'pump'))
  const a = run(s, ['well:bore', 'end'])
  assert.throws(() => step(a, 'pump'))
  const b = run(a, ['well:test', 'end', 'pump'])
  assert.equal(b.home.result, 'clear')
  assert.ok(b.home.local > 0)
})
test('filter exhaustion stops pumping and a new cartridge needs verification', () => {
  const s = run(start({ wellCase: 2, filterLife: 20 }), [
    'well:test',
    'end',
    'well:filter',
    'well:test',
    'end',
    'pump',
  ])
  assert.equal(s.home.result, 'spent')
  assert.throws(() => step(s, 'pump'))
  assert.throws(() => run(s, ['well:replace', 'pump']))
})
test('a pump-out truck waits for road access, and dry toilet still leaves wash water', () => {
  const s = start({ truckDays: 1 })
  s.home.waste = 100
  s.interruptions.push({ system: 'road', from: 0, until: 1 })
  const a = run(s, ['waste:book', 'end'])
  assert.ok(a.home.waste > 100)
  assert.equal(a.home.visits, 0)
  const b = step(a, 'end')
  assert.equal(b.home.visits, 1)
  assert.equal(b.home.waste, 0)
  const dry = run(start(), ['waste:toilet', 'end'])
  assert.equal(dry.home.waste, 0)
})
test('live mains wear connected equipment, outages and island operation do not', () => {
  const s = start({ voltageChance: 100, solar: 120 })
  const a = step(s, 'end')
  assert.ok(a.pump < s.pump && a.home.health < 100)
  assert.equal(step(start({ voltageChance: 100, outage: 100 }), 'end').home.health, 100)
  assert.equal(run(s, ['power:island', 'end']).home.health, 100)
  assert.equal(run(s, ['power:guard', 'end']).home.health, 100)
})
test('cold nights need a working heater or backup', () => {
  const s = start()
  s.day = 260
  assert.ok(weather(s).heat > 0)
  s.home.heatLeft = 0
  assert.equal(step(s, 'end').totals.cold, 1)
  assert.equal(run(s, ['heat:backup', 'end']).totals.cold, 0)
  assert.equal(run(s, ['heat:repair', 'end']).totals.cold, 0)
})
test('greywater stays off the truck route even with a composting toilet', () => {
  const a = start()
  a.dirt = 4
  a.home.grime = 5
  const b = run(a, ['wash', 'home:clean'])
  assert.equal(b.home.grey, a.cfg.wash + 5)
  assert.equal(b.home.waste, 0)
  const c = run(b, ['waste:toilet', 'end'])
  assert.equal(c.home.waste, 0)
  assert.equal(c.home.grey, b.home.grey + a.cfg.use - a.cfg.drinkUse)
  assert.match(run(c, ['status:services']).log.at(-1).text, /greywater area/)
})
test('a fence prevents trespass but leaves pantry risks', () => {
  const a = start({ intrusionRisk: 1000, pestRisk: 1000 })
  assert.equal(step(a, 'end').home.visitsOutside, 1)
  const b = run(a, ['home:fence', 'end'])
  assert.equal(b.home.visitsOutside, 0)
  assert.ok(b.home.pest)
})
test('planning counts full days with both kinds of water', () => {
  const plan = (options) => step(start(options), 'think').log.at(-1).text
  assert.match(plan({ drinking: 0 }), /water for 0 before washing/)
  assert.match(plan({ water: 10 }), /water for 2 before washing/)
  assert.match(plan({ water: 0, use: 3, drinking: 9 }), /water for 3 before washing/)
})
