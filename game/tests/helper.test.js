import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, stock, weather } from '../src/simulation/state.ts'
import { step, actions, review } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { helperState } from '../src/simulation/helper.ts'

const base = {
  upkeep: true,
  well: false,
  water: 120,
  tank: 200,
  groceries: 20,
  drinking: 30,
  fuel: 20,
  rainChance: 0,
  outage: 0,
  voltageChance: 0,
}

function home(people, extra = {}) {
  const s = begin('home', 'resident-baseline', { ...base, people, ...extra })
  s.day = 260
  s.home.heatLeft = 200
  s.home.toilet = true
  s.food = [{ crop: 'potato', kg: 20, expires: s.day + 100, source: 'opening', lot: 'baseline' }]
  s.helper = helperState(s.cfg, s.day)
  return s
}

test('residents share heat and the house but each eats, drinks and adds sanitation', () => {
  const one = step(home(1), 'end')
  const two = step(home(2), 'end')
  assert.equal(one.totals.meals, 1)
  assert.equal(two.totals.meals, 2)
  assert.equal(one.totals.water, 8)
  assert.equal(two.totals.water, 16)
  assert.equal(one.totals.heat, two.totals.heat)
  assert.equal(one.totals.cold, two.totals.cold)
  assert.equal(one.dirt, 1)
  assert.equal(two.dirt, 2)
  assert.equal(one.home.toiletUse, 1)
  assert.equal(two.home.toiletUse, 2)
  assert.equal(one.left, one.cfg.minutes)
  assert.equal(two.left, two.cfg.minutes)
})

test('a second resident with zero helper availability still eats and drinks but adds no free minutes', () => {
  const s = home(2, { helperDays: 0, helperMinutes: 90 })
  assert.equal(s.helper.available, false)
  assert.equal(s.helper.minutesLeft, 0)
  const next = step(s, 'end')
  assert.equal(next.totals.meals, 2)
  assert.equal(next.totals.water, 16)
  assert.equal(next.left, s.cfg.minutes)
  assert.equal(next.helper.minutesLeft, 0)
  assert.equal(stock(next), 18)
})

test('a lone resident has no helper even when helper settings are present', () => {
  const s = home(1, { helperDays: 7, helperMinutes: 90 })
  assert.equal(s.helper.available, false)
  assert.equal(s.helper.minutesLeft, 0)
  assert.equal(step(s, 'end').helper.available, false)
})

test('helper availability changes no production until the helper does work', () => {
  const none = home(2, { helperDays: 0, helperMinutes: 0 })
  const offered = home(2, { helperDays: 7, helperMinutes: 60 })
  assert.equal(offered.helper.available, true)
  assert.equal(offered.helper.minutesLeft, 60)
  const a = step(none, 'end')
  const b = step(offered, 'end')
  assert.deepEqual(a.totals, b.totals)
  assert.deepEqual(a.food, b.food)
  assert.equal(a.water, b.water)
  assert.equal(a.cash, b.cash)
  assert.equal(a.fuel, b.fuel)
  assert.equal(a.dirt, b.dirt)
  assert.equal(a.home.toiletUse, b.home.toiletUse)
  assert.equal(a.left, b.left)
})

test('the house entry names who is available today', () => {
  const offered = home(2, { helperDays: 7, helperMinutes: 60, helperName: 'Ola' })
  assert.match(
    step(offered, 'status:house').last,
    /Available today · Marta \(diarist, 300 min left\) · Ola \(helper, 60 min left\)/,
  )
  const none = home(2, { helperDays: 0, helperName: 'Ola' })
  assert.match(step(none, 'status:house').last, /Ola \(helper, unavailable\)/)
})

test('helper id and availability survive the weekly rollover and save replay', () => {
  const save = fresh('home', 'helper-rota', {
    ...base,
    people: 2,
    helperDays: 1,
    helperMinutes: 60,
    helperName: 'Ola',
  })
  save.path = Array(6).fill('end')
  const before = restore(save)
  assert.equal(before.day, 6)
  assert.equal(before.helper.id, 'helper-1')
  assert.equal(before.helper.name, 'Ola')
  assert.equal(before.helper.available, false)
  assert.equal(before.helper.minutesLeft, 0)
  save.path.push('end')
  const after = restore(save)
  assert.equal(after.day, 7)
  assert.equal(after.helper.available, true)
  assert.equal(after.helper.minutesLeft, 60)
  assert.deepEqual(after, step(before, 'end'))
})

test('legacy saves without helper settings have zero availability', () => {
  const save = fresh('home', 'legacy-helper', {
    ...base,
    people: 2,
    helperDays: 7,
    helperMinutes: 90,
  })
  delete save.config.helperDays
  delete save.config.helperMinutes
  const old = restore(save)
  assert.equal(old.helper.available, false)
  assert.equal(old.helper.minutesLeft, 0)
})

function washable(extra = {}) {
  const s = home(2, { helperDays: 7, helperMinutes: 60, ...extra })
  s.fatigue = 2
  s.dirt = 5
  s.water = 120
  return s
}

test('a helper with exactly enough time washes one load; one minute short changes nothing', () => {
  const enough = washable({ helperMinutes: 30 })
  const before = { water: enough.water, grey: enough.home.grey, work: enough.totals.work }
  const washed = step(enough, 'helper:wash')
  assert.equal(washed.helper.minutesLeft, 0)
  assert.equal(washed.totals.helperLoads, 1)
  assert.equal(washed.totals.helperMinutes, 30)
  assert.equal(washed.totals.helperHandoff, 5)
  assert.equal(washed.totals.cleaned, 1)
  assert.equal(washed.dirt, 0)
  assert.equal(before.water - washed.water, 12)
  assert.equal(washed.home.grey - before.grey, 12)
  assert.equal(washed.totals.work - before.work, 5)
  assert.equal(washed.left, enough.left - 5)
  assert.equal(washed.mind.houseMinutes, 5)
  assert.match(washed.last, /Ala washed one load with 12 L in 30 min\. I spent 5 min handing it over and kept 25 min for the rest of the day\./)
  assert.match(review(washed).join('\n'), /Helper · Ala washed 1 loads in 30 min; I spent 5 min handing over\./)
  assert.throws(() => step(washed, 'helper:wash'), /Nothing waiting/)
  const short = washable({ helperMinutes: 29 })
  const snapshot = structuredClone(short)
  assert.throws(() => step(short, 'helper:wash'), /Ala needs 1 min more/)
  assert.deepEqual(short, snapshot)
})

test('the helper handoff is offered only when the diarist is actually constrained', () => {
  const rested = washable()
  rested.fatigue = 0
  const options = actions(rested)
  assert.match(options.find((a) => a.id === 'helper:wash').block, /I have time and energy to wash/)
  rested.fatigue = 2
  rested.left = 20
  assert.equal(actions(rested).find((a) => a.id === 'helper:wash').block, '')
})

test('rain does not make washing free and a water shortage blocks the handoff', () => {
  const rainy = washable({ rainChance: 100, helperMinutes: 60 })
  assert.ok(weather(rainy).rain > 0)
  const before = rainy.water
  const after = step(rainy, 'helper:wash')
  assert.equal(before - after.water, 12)
  assert.equal(after.home.grey, 12)
  const dry = washable()
  dry.water = 11
  assert.throws(() => step(dry, 'helper:wash'), /Need 12 L/)
  const solo = home(1, { helperDays: 7, helperMinutes: 60 })
  solo.dirt = 5
  solo.water = 120
  assert.equal(actions(solo).some((a) => a.id === 'helper:wash'), false)
  const own = step(solo, 'wash')
  assert.equal(own.left, solo.left - 30)
  assert.equal(own.dirt, 0)
})

test('the reader hands washing over only for a tired diarist and keeps the freed time honest', () => {
  const tired = washable({ helperMinutes: 60 })
  const read = step(tired, 'book:day')
  assert.equal(read.totals.helperLoads, 1)
  const chapter = read.log.at(-1)
  assert.ok(chapter.record.some((line) => /Ala washed one load with 12 L in 30 min/.test(line)))
  assert.ok(chapter.record.some((line) => /kept 25 min for the rest of the day/.test(line)))
  const rested = washable({ helperMinutes: 60 })
  rested.fatigue = 0
  const own = step(rested, 'book:day')
  assert.equal(own.totals.helperLoads, 0)
  assert.ok(own.totals.cleaned > 0)
})

test('a saved diary replays the handoff exactly', () => {
  const save = fresh('home', 'helper-wash-replay', {
    ...base,
    people: 2,
    helperDays: 7,
    helperMinutes: 60,
    minutes: 20,
    water: 200,
    drinking: 50,
  })
  save.path = ['end']
  const before = restore(save)
  assert.equal(before.fatigue, 1)
  assert.equal(before.left, 5)
  assert.equal(before.dirt, 2)
  save.path.push('helper:wash')
  const after = restore(save)
  assert.deepEqual(after, step(before, 'helper:wash'))
  assert.equal(after.totals.helperLoads, 1)
})
