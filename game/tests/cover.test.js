import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, stock } from '../src/simulation/state.ts'
import { step } from '../src/simulation/engine.ts'
import { helperState, weekCheck } from '../src/simulation/helper.ts'
import { tripPlan } from '../src/simulation/away.ts'
import { fresh, restore } from '../src/simulation/saves.ts'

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
  cash: 1500,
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

function harvestReady(s, old = false) {
  Object.assign(s.beds[0], {
    crop: 'potato',
    planted: s.day - (old ? 114 : 101),
    days: 100,
    growth: 100,
    ready: true,
    wet: 2,
  })
  Object.assign(s.beds[1], {
    crop: 'potato',
    planted: s.day - 50,
    days: 100,
    growth: 50,
    ready: false,
    wet: 0,
  })
  return s
}

test('one helper can cover one harvest and one water check per available day, with one owner', () => {
  const s = harvestReady(home(2, { helperDays: 7, helperMinutes: 60 }))
  const a = step(s, 'away:goAlone:3')
  assert.equal(a.totals.helperHarvests, 1)
  assert.ok(a.totals.helperWaterChecks > 0)
  assert.equal(
    a.totals.helperMinutes,
    a.workDays.helper.reduce((sum, min) => sum + min, 0),
  )
  assert.ok(a.workDays.helper.every((min) => min <= 60))
  assert.equal(a.totals.work, 0)
  assert.equal(
    a.workDays.diarist.reduce((sum, min) => sum + min, 0),
    0,
  )
  const record = a.log.at(-1).record
  const harvest = record.filter((line) => /Ala · \d+ kg stored/.test(line))
  const water = record.filter((line) => /Ala · \d+ L went to/.test(line))
  assert.equal(harvest.length, 1)
  assert.ok(water.length > 0)
  assert.ok(record.every((line) => !/^I (stored|lifted|watered|automatic)/.test(line)))
  assert.equal(a.beds[0].ready, false)
})

test('a helper one minute short cannot finish the harvest, and one that is absent cannot work', () => {
  const short = harvestReady(home(2, { helperDays: 7, helperMinutes: 44 }), true)
  const blocked = step(short, 'away:goAlone:3')
  assert.equal(blocked.totals.helperHarvests, 0)
  assert.ok(blocked.totals.helperWaterChecks > 0)
  assert.ok(blocked.workDays.helper.every((min) => min <= 44))
  assert.ok(blocked.totals.fieldLoss > 0)

  const absent = step(
    harvestReady(home(2, { helperDays: 7, helperMinutes: 60 }), true),
    'away:go:3',
  )
  assert.equal(absent.totals.helperMinutes, 0)
  assert.equal(absent.totals.helperHarvests, 0)
  assert.equal(absent.totals.helperWaterChecks, 0)
  assert.ok(absent.totals.fieldLoss > 0)
})

test('a water check respects the helper water reserve', () => {
  const s = harvestReady(home(2, { helperDays: 7, helperMinutes: 60 }))
  s.water = 5
  const a = step(s, 'away:goAlone:3')
  assert.equal(a.totals.helperHarvests, 1)
  assert.equal(a.totals.helperWaterChecks, 0)
})

test('the diarist leaving alone is not the same as everyone leaving', () => {
  const s = home(2, { helperDays: 0, helperMinutes: 0 })
  const before = { ...s.totals }
  const everyone = step(s, 'away:go:3')
  const alone = step(s, 'away:goAlone:3')
  assert.equal(everyone.totals.atHomeMeals, 0)
  assert.equal(everyone.totals.travelMeals, 6)
  assert.equal(everyone.totals.atHomeWater, 0)
  assert.equal(everyone.totals.atHomeHeat, 0)
  assert.equal(stock(everyone), stock(s))
  assert.equal(everyone.water, s.water)
  assert.equal(alone.totals.atHomeMeals, 3)
  assert.equal(alone.totals.travelMeals, 3)
  assert.equal(alone.totals.atHomeWater, 24)
  assert.equal(alone.totals.atHomeHeat, 9)
  assert.equal(stock(alone), stock(s) - 3)
  assert.ok(alone.water < s.water)
  assert.equal(alone.totals.meals, 6)
  assert.equal(everyone.totals.bought, before.bought + 6)
  assert.equal(alone.totals.bought, before.bought + 3)
  assert.equal(alone.totals.spent - before.spent, tripPlan(s, 3, true).cost)
  assert.equal(everyone.totals.spent - before.spent, tripPlan(s, 3).cost)
  assert.equal(alone.totals.travelSpent, tripPlan(s, 3, true).cost)
  assert.equal(everyone.totals.travelSpent, tripPlan(s, 3).cost)
})

test('a weekend with cover differs from one without, and a missed harvest remains possible', () => {
  const covered = harvestReady(home(2, { helperDays: 7, helperMinutes: 60 }), true)
  const bare = harvestReady(home(2, { helperDays: 0, helperMinutes: 0 }), true)
  const withCover = step(covered, 'away:goAlone:3')
  const withoutCover = step(bare, 'away:goAlone:3')
  assert.ok(withCover.totals.helperMinutes > 0)
  assert.equal(withoutCover.totals.helperMinutes, 0)
  assert.equal(withCover.totals.fieldLoss, 0)
  assert.ok(withoutCover.totals.fieldLoss > 0)
  assert.equal(withCover.totals.atHomeMeals, withoutCover.totals.atHomeMeals)
  assert.equal(withCover.totals.atHomeWater, withoutCover.totals.atHomeWater)
  assert.equal(withCover.cash, withoutCover.cash)
  assert.equal(withCover.beds[0].ready, false)
  assert.equal(withoutCover.beds[0].ready, false)
})

test('a helper cannot erase a debt to the neighbour', () => {
  const s = harvestReady(home(2, { helperDays: 7, helperMinutes: 60 }))
  s.near.due = s.day + 1
  s.near.parts = 0
  s.near.runs = 0
  s.trust = 3
  s.world.settings.neighbour = 'Basia'
  const a = step(s, 'away:goAlone:3')
  assert.equal(a.near.due, s.near.due)
  assert.ok(a.totals.missed >= 1)
  assert.ok(a.trust < s.trust)
})

test('seven-day checks separate both workers, cooperation and the household bill', () => {
  const s = harvestReady(home(2, { helperDays: 7, helperMinutes: 60 }), true)
  const before = { ...s.totals }
  const a = step(s, 'away:goAlone:7')
  const week = weekCheck(a, before, 7)
  assert.equal(week.diarist, 0)
  assert.ok(week.helper > 0)
  assert.equal(week.combined, week.helper)
  assert.equal(week.restDiarist, 7 * s.cfg.minutes)
  assert.equal(week.restHelper, 7 * 60 - week.helper)
  assert.equal(week.foodPerPerson, 1)
  assert.equal(week.cash, a.cash)
  assert.match(a.last, /Week check/)
  assert.match(a.last, /Cooperation · Ala freed \d+ min by covering \d+ tasks?\./)
  const bare = harvestReady(home(2, { helperDays: 0, helperMinutes: 0 }), true)
  const b = step(bare, 'away:goAlone:7')
  assert.match(b.last, /Cooperation · no work was covered; the jobs stayed waiting\./)
  assert.match(b.last, /Week check/)
})

test('an alone trip previews the helper stay and replays deterministically', () => {
  const s = begin('home', 'a', { people: 1 })
  const blocked = step(s, 'away:checkAlone:3')
  assert.match(blocked.last, /No one stays home/)
  const two = begin('home', 'a', { people: 2, helperDays: 7, helperMinutes: 60 })
  const preview = step(two, 'away:checkAlone:3')
  assert.match(preview.last, /At home · Ala stays/)
  assert.match(preview.last, /one harvest and one water check/i)
  const save = fresh('home', 'a', {
    people: 2,
    helperDays: 7,
    helperMinutes: 60,
    cash: 1500,
    rainChance: 0,
  })
  save.path = ['away:goAlone:7']
  const a = restore(save)
  assert.equal(a.day, 7)
  assert.equal(a.totals.travelMeals, 7)
  assert.equal(a.totals.atHomeMeals, 7)
  assert.equal(a.totals.helperMinutes, 0)
  assert.deepEqual(a, restore(JSON.parse(JSON.stringify(save))))
})

test('solo travel charges only the traveller and protects everyone at home', () => {
  for (const people of [2, 3, 4])
    for (const extra of [-1, 0]) {
      const s = home(people, {
        helperDays: 7,
        helperMinutes: 60,
        water: (people - 1) * 5 + 10 + extra,
      })
      Object.assign(s.beds[0], {
        crop: 'potato',
        planted: s.day - 20,
        days: 100,
        growth: 20,
        wet: 0,
      })
      const a = step(s, 'away:goAlone:3')
      assert.equal(a.totals.bought - s.totals.bought, 3)
      assert.equal(a.totals.atHomeMeals, 3 * (people - 1))
      assert.equal(a.workDays.helper[0], extra === 0 ? s.cfg.handWaterMin : 0)
      assert.equal(a.totals.irrigated, extra === 0 ? 10 : 0)
      assert.equal(a.totals.travelSpent, tripPlan(s, 3, true).cost)
    }
})

test('the first solo night keeps ten utility litres for two, even when later nights run short', () => {
  const s = begin('home', 'Lublin-18', {
    ...base,
    people: 3,
    helperDays: 7,
    helperMinutes: 60,
    water: 15,
  })
  Object.assign(s.beds[0], { crop: 'potato', planted: -20, days: 100, growth: 20, wet: 0 })
  const a = step(s, 'away:goAlone:3')
  assert.equal(a.workDays.helper[0], 0)
  assert.equal(a.totals.irrigated, 0)
  assert.equal(a.totals.thirst, 15)
  assert.ok(
    !a.log.at(-1).record.some((line) => line.startsWith('17 Apr') && line.includes('L short')),
  )
  assert.equal(s.cash - a.cash, tripPlan(s, 3, true).cost)
  assert.equal(a.totals.travelMeals, 3)
  assert.equal(a.totals.atHomeMeals, 6)
  assert.match(a.last, /2 residents ate 6 kg/)
})
