import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore } from '../src/simulation/saves.ts'
import { run } from '../src/simulation/engine.ts'
import { cashReserve, householdReserve, reserveParts } from '../src/simulation/variety.ts'
import { comparisonReport, paidWork, planLines, toiletSaving } from '../src/simulation/moneyPlan.ts'

const setup = {
  upkeep: true,
  autoProjects: true,
  microgreens: true,
  minutes: 600,
  cash: 6000,
  wellCase: 1,
  signalLoss: 0,
  seasonChance: 20,
}
const days = (n) => Array(n).fill('book:goalDay')

test('the household reserve counts known obligations once and names what it cannot know', () => {
  const s = restore(fresh('home', 'Lublin-18', setup))
  s.day = 240
  s.arrears = 65
  s.fuel = 0
  s.parts = 0
  s.spareDue = -1
  s.pump = 2
  s.valve = 0
  s.home.heatLeft = 1
  s.home.result = 'spent'
  s.home.toilet = true
  s.home.toiletUse = s.cfg.toiletLimit - s.cfg.people + 1
  s.project.fund = 999
  const parts = reserveParts(s)
  assert.equal(parts.filter((p) => p.label.startsWith('Spare')).length, 1)
  assert.equal(parts.filter((p) => p.label.startsWith('Filter')).length, 1)
  assert.equal(parts.filter((p) => p.label === 'Winter fuel top-up').length, 1)
  assert.ok(parts.some((p) => p.label === 'Heater service'))
  assert.ok(parts.some((p) => p.label === 'Toilet container service'))
  assert.equal(
    householdReserve(s),
    parts.reduce((n, p) => n + p.amount, 0),
  )
  assert.ok(householdReserve(s) > cashReserve(s))
  s.project.fund = 0
  assert.equal(householdReserve(s), parts.reduce((n, p) => n + p.amount, 0))
  const text = planLines(s).join('\n')
  assert.match(text, /No failure date|not predicted failure dates/)
  assert.match(text, /roof, tools, health, accidents and fires have no modelled life or price/)
  assert.match(text, /planned healthcare and emergency risks remain planning scope/)
})

test('paid work and purchase access stay finite at zero wage, no signal and no shop', () => {
  const s = restore(fresh('home', 'Lublin-18', setup))
  s.cfg.pay = 0
  const noWage = paidWork(s, 100)
  assert.equal(noWage.jobs, 0)
  assert.equal(noWage.possible, false)
  assert.match(noWage.text, /wage is 0 zł/)
  assert.ok(Number.isFinite(noWage.minutes))
  s.cfg.pay = 95
  s.cfg.cell = false
  s.cfg.shop = false
  const noCell = paidWork(s, 100)
  assert.equal(noCell.possible, false)
  assert.ok(Number.isFinite(noCell.jobs) && Number.isFinite(noCell.minutes))
  assert.match(noCell.text, /no cell coverage/)
  const text = planLines(s).join('\n')
  assert.match(text, /No shop nearby/)
  assert.match(text, /no cell coverage for orders either/)
  assert.doesNotMatch(text, /Infinity|NaN/)
  assert.match(text, /Reserve in paid work · .* no cell coverage/)
})

test('the toilet comparison pushes a purchase that saves little after maintenance', () => {
  const high = restore(fresh('home', 'Lublin-18', setup))
  assert.equal(toiletSaving(high).paysBack, true)
  const highText = comparisonReport(high)
  for (const option of ['Buy now ·', 'Save ·', 'Repair ·', 'Do without ·', 'Reader’s choice ·'])
    assert.ok(highText.includes(option))
  assert.match(highText, /Reader’s choice · buy now: after service the toilet saves/)
  const low = structuredClone(high)
  low.cfg.truckCost = 1
  assert.equal(toiletSaving(low).paysBack, false)
  const lowText = comparisonReport(low)
  assert.match(lowText, /Reader’s choice · postpone and keep the tank/)
  assert.match(lowText, /does not pay back in 24 months/)
  assert.match(planLines(low).join('\n'), /Purchase that saves little after maintenance/)
  const save = fresh('home', 'Lublin-18', setup)
  save.path = ['money:compare']
  const out = run(restore(save), ['money:compare'])
  const before = restore(save)
  assert.equal(out.cash, before.cash)
  assert.equal(out.day, before.day)
  assert.equal(out.totals.earned, before.totals.earned)
  assert.equal(out.left, before.left)
  assert.match(out.log.at(-1).text, /Purchase comparison/)
})

test('150 minutes can leave a genuine shortage; a project resumes when the constraint clears', () => {
  const tight = {
    ...setup,
    wellCase: 3,
    minutes: 150,
    cash: 0,
    seasonChance: 40,
    signalLoss: 6,
  }
  const save = fresh('home', 'Lublin-18', tight)
  save.path = days(365)
  let s = restore(save)
  assert.equal(s.project.shifts, 0)
  assert.ok(s.arrears + s.totals.short + s.totals.cold + s.totals.thirst > 0)
  const earned = s.totals.earned
  s = structuredClone(s)
  s.cfg.minutes = 600
  s = run(s, days(60))
  assert.equal(s.totals.earned > earned, true)
  assert.ok(s.project.shifts > 0)
  assert.ok(s.project.completed > 0)
})
