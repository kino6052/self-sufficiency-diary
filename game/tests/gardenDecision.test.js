import { fresh, restore } from '../src/simulation/saves.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, put, stock } from '../src/simulation/state.ts'
import { run, step } from '../src/simulation/engine.ts'
import { choices } from '../src/simulation/actions.ts'
import { compactGarden } from '../src/simulation/growingPlan.ts'
import { improvements, independence, pauseProjects } from '../src/simulation/independence.ts'
import { gardenAimInfo, gardenDecision } from '../src/simulation/gardenDecision.ts'
import { gardenLock, nextSeason } from '../src/simulation/returns.ts'
import { outlook } from '../src/simulation/mind.ts'
import { effort } from '../src/simulation/effort.ts'
import { advanceProject } from '../src/simulation/projects.ts'

test('the garden aim is 80% food and 20 beds per person, with limits and infeasibility named', () => {
  const one = begin('home', 'Lublin-18', { ...compactGarden(1), plotLimit: 20, enoughPercent: 80 })
  const two = begin('home', 'Lublin-18', { ...compactGarden(2), plotLimit: 40, enoughPercent: 80 })
  assert.equal(gardenAimInfo(one).desiredBeds, 20)
  assert.equal(gardenAimInfo(two).desiredBeds, 40)
  assert.equal(gardenAimInfo(one).fits, true)
  assert.equal(gardenAimInfo(two).fits, true)
  const limited = begin('home', 'Lublin-18', {
    ...compactGarden(1),
    plotLimit: 12,
    enoughPercent: 80,
  })
  const tight = gardenAimInfo(limited)
  assert.equal(tight.limited, true)
  assert.equal(tight.allowedBeds, 12)
  const small = begin('home', 'Lublin-18', {
    ...compactGarden(1),
    propertyM2: 420,
    enoughPercent: 80,
  })
  assert.equal(gardenAimInfo(small).fits, false)
  const text = step(limited, 'status:growing').last
  assert.match(text, /Garden scale · aim 80% homegrown food · 20 beds per person/)
  assert.match(text, /configured limit 12 beds/)
})
test('a hold stops automatic expansion, retires an empty bed at a lower limit, and waits for the season review', () => {
  const s = begin('home', 'Lublin-18', { ...compactGarden(1), plotLimit: 20, enoughPercent: 80 })
  s.beds.forEach((b) => {
    b.crop = 'carrot'
  })
  s.seeds.carrot = 1
  const base = step(s, 'end').coverage.days[0]
  s.coverage.days = [{ ...structuredClone(base), food: 0.1 }]
  assert.ok(improvements(s, true).some((a) => a.id === 'expand'))
  const held = step(s, 'plan:hold')
  assert.equal(held.garden.plan, 'hold')
  assert.equal(held.garden.review, nextSeason(s))
  assert.equal(gardenLock(held), 'hold')
  assert.equal(
    improvements(held, true).some((a) => a.id === 'expand'),
    false,
  )
  assert.match(held.last, /I’ll hold the garden at 2 beds until/)
  const due = structuredClone(held)
  due.day = due.garden.review
  assert.equal(gardenLock(due), '')
  const reviewed = step(due, 'plan:review')
  assert.equal(reviewed.garden.plan, '')
  assert.match(reviewed.last, /Garden recheck/)
  const empty = begin('home', 'Lublin-18', { ...compactGarden(1), plotLimit: 20 })
  const shrunk = step(empty, 'plan:shrink')
  assert.equal(shrunk.beds.length, empty.beds.length - 1)
  assert.equal(shrunk.cfg.plotLimit, empty.cfg.plotLimit)
  assert.equal(shrunk.garden.plan, 'shrink')
})
test('the decision asks to shrink above 20 beds per person and holds when stress or a short day pauses projects', () => {
  const s = begin('home', 'Lublin-18', {
    ...compactGarden(1),
    plotLimit: 21,
    enoughPercent: 80,
    groceries: 0,
    mentalLoad: true,
    restFirst: true,
  })
  const base = step(s, 'end').coverage.days[0]
  const full = Object.fromEntries(Object.keys(base.localNutrition).map((k) => [k, 100]))
  s.day = 365
  s.coverage.days = Array.from({ length: 365 }, () => ({
    ...structuredClone(base),
    localNutrition: full,
    totalNutrition: full,
    food: 1,
    eaten: Object.fromEntries(Object.keys(base.eaten).map((k) => [k, 1])),
  }))
  s.beds = Array.from({ length: 21 }, () => structuredClone(s.beds[0]))
  assert.equal(gardenDecision(s).action, 'shrink')
  assert.equal(gardenDecision(s).perPerson, 21)
  const stressed = begin('home', 'Lublin-18', {
    ...compactGarden(1),
    plotLimit: 20,
    mentalLoad: true,
    restFirst: true,
  })
  stressed.mind.stress = 3
  assert.ok(pauseProjects(stressed))
  assert.equal(gardenDecision(stressed).action, 'hold')
  stressed.left = 0
  assert.ok(pauseProjects(stressed))
})
test('one and two residents reach the design aim, and shared washing shows up in two-person work', () => {
  const one = run(
    begin('home', 'Lublin-18', { ...compactGarden(1), plotLimit: 20, enoughPercent: 80 }),
    Array(1095).fill('book:goalDay'),
  )
  const two = run(
    begin('home', 'Lublin-18', { ...compactGarden(2), plotLimit: 40, enoughPercent: 80 }),
    Array(1095).fill('book:goalDay'),
  )
  assert.ok(independence(one).shares.food >= 0.8)
  assert.ok(independence(two).shares.food >= 0.79)
  assert.equal(one.beds.length, 20)
  assert.equal(two.beds.length, 40)
  const without = run(
    begin('home', 'Lublin-18', { ...compactGarden(2), plotLimit: 40, helperDays: 0 }),
    Array(180).fill('book:goalDay'),
  )
  const withHelper = run(
    begin('home', 'Lublin-18', {
      ...compactGarden(2),
      plotLimit: 40,
      helperDays: 7,
      helperMinutes: 200,
    }),
    Array(180).fill('book:goalDay'),
  )
  assert.equal(without.totals.helperLoads, 0)
  assert.ok(withHelper.totals.helperLoads > 0)
  assert.ok(withHelper.totals.helperMinutes > 0)
  assert.ok(without.totals.helperMinutes === 0)
})
test('microgreens wait through a shortage, return after food and money recover, and the tray stays an obligation when the day is short', () => {
  let s = begin('home', 'Lublin-18', {
    microgreens: true,
    continuousGreens: true,
    cash: 0,
    groceries: 0,
    shop: true,
    pay: 0,
    autoProjects: false,
    minutes: 600,
  })
  s = run(s, Array(3).fill('book:goalDay'))
  assert.equal(s.tech.trays, 0)
  assert.ok(stock(s) < s.cfg.people * 2)
  put(s, 'potato', 10, 'home', 'recovery')
  s.cash = 3000
  s.left = 600
  s.fatigue = 0
  s.mind.stress = 0
  const resumed = step(s, 'book:goalDay')
  assert.equal(resumed.tech.trays, 1)
  resumed.tech.tray = 2
  resumed.left = 0
  assert.ok(outlook(resumed).open.includes('the windowsill greens'))
})
test('the rack records winter electricity, feed and water, and tolerance never erases mistakes or overdue bills', () => {
  let s = begin('home', 'Lublin-18', { smartGarden: true, minutes: 600, cash: 3000 })
  s.tech.rack = true
  s.tech.feed = 0
  s.tech.tended = false
  s = run(s, ['tech:tend', 'end', 'tech:tend', 'end', 'tech:tend', 'end'])
  assert.equal(s.tech.rackDaysRun, 3)
  assert.equal(s.tech.rackWhSpent, 3 * s.cfg.rackWh)
  assert.equal(s.tech.rackFeedSpent, s.cfg.feedPrice)
  assert.equal(s.tech.rackWaterSpent, 3 * s.cfg.rackL)
  const report = step(s, 'status:fieldwork').last
  assert.match(report, /Rack since build · 3 tendings · 2\.9 kWh · 20 zł feed · 6 L water/)
  const calm = begin('home', 'Lublin-18', {
    mentalLoad: true,
    effortStress: true,
    adaptiveStress: true,
    autoProjects: true,
  })
  calm.mind.houseMinutes = 0
  calm.mind.manualMinutes = 0
  calm.mind.outings = 0
  calm.mind.mistakes = 2
  calm.arrears = 50
  const untrained = structuredClone(calm)
  calm.mind.tolerance = 10
  assert.equal(effort(calm).load, effort(untrained).load)
  assert.equal(
    advanceProject(calm, () => true),
    false,
  )
})
test('the time trial compares one bed under four conditions without changing the diary', () => {
  const s = begin('home', 'Lublin-18', {
    ...compactGarden(1),
    plotLimit: 20,
    enoughPercent: 80,
    cash: 2000,
    groceries: 10,
    minutes: 300,
  })
  const compared = step(s, 'garden:time')
  assert.deepEqual({ ...compared, log: s.log, last: s.last }, s)
  const text = compared.log.at(-1).text
  for (const label of ['Abundant time', 'Short days', 'High stress', 'After a long break'])
    assert.ok(text.includes(label), label)
  assert.match(text, /never erase hunger, mistakes or overdue bills/)
})

test('retirement expires at review and preserves land and time constraints', () => {
  const start = begin('home', 'Lublin-18')
  const shrunk = step(start, 'plan:shrink')
  const reviewed = run(shrunk, [...Array(shrunk.garden.review).fill('book:goalDay'), 'plan:review'])
  assert.equal(reviewed.cfg.plotLimit, start.cfg.plotLimit)
  const expanded = step(reviewed, 'expand')
  assert.equal(expanded.left, reviewed.left - start.cfg.markMin)
  assert.equal(expanded.beds.length, start.beds.length)
})

test('downsizing keeps the physical boundary and replays a later expansion', () => {
  const s = begin('home', 'Lublin-18', { propertyM2: 420 })
  const small = step(s, 'plan:shrink')
  const path = [
    'plan:shrink',
    ...Array(small.garden.review).fill('book:goalDay'),
    'plan:review',
    'expand',
  ]
  const back = run(s, path)
  assert.equal(back.beds.length, 2)
  assert.equal(back.cfg.plotLimit, s.cfg.plotLimit)
  assert.equal(s.cfg.plotLimit, 2)
  assert.throws(() => step(step(back, 'end'), 'expand'))
  assert.deepEqual(restore({ ...fresh('home', 'Lublin-18', { propertyM2: 420 }), path }), back)
})
