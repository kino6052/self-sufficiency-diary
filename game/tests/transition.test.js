import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { run, step } from '../src/simulation/engine.ts'
import { UI } from '../../scripts/calibrate.js'
import { nutrition } from '../src/simulation/nutrition.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
test('beginner finds affordable rows, with a manual route and an opt-out', () => {
  const start = begin('home', 'Lublin-18', UI)
  const checked = step(start, 'rows:survey')
  assert.ok(checked.left < start.left)
  const opened = step(checked, 'rows:start')
  assert.equal(opened.cfg.minutes, start.cfg.minutes)
  assert.equal(opened.cfg.storage, start.cfg.storage)
  const path = Array(365).fill('book:goalDay')
  const first = run(start, path)
  assert.ok(first.plot.harvest.potato > 0)
  assert.ok(first.log.some((entry) => entry.text.includes('My first 10 m² gave me 19 kg')))
  assert.ok(nutrition(first).home > 0.05)
  assert.deepEqual(first, restore({ ...fresh('home', 'Lublin-18', UI), path }))
  const held = run(step(start, 'plan:hold'), path.slice(0, 30))
  assert.equal(held.cfg.ogorod, false)
  assert.equal(
    run(begin('home', 'Lublin-18', { ...UI, minutes: 45 }), path.slice(0, 30)).cfg.ogorod,
    false,
  )
})

test('one weekly top-up pays for missing crops and credits only home-grown meals', () => {
  const s = run(begin('home', 'Lublin-18', { ...UI, groceries: 0 }), ['rows:survey', 'rows:start'])
  s.food = [{ crop: 'bean', kg: 7, expires: 100, source: 'home', lot: 'beans' }]
  const a = step(s, 'shop:missing')
  assert.equal(a.totals.bought, 5)
  assert.ok(a.cash < s.cash)
  const b = run(a, Array(7).fill('end'))
  assert.equal(b.totals.home, 2)
  assert.equal(b.totals.shopMeals, 5)
  assert.ok(nutrition(b).overall > 0.9)
})

test('a small plot and a standing crop constrain a reversible trial', () => {
  const small = step(begin('home', 'Lublin-18', { ...UI, propertyM2: 425 }), 'rows:survey')
  assert.throws(() => step(small, 'rows:start'))
  const s = run(begin('home', 'Lublin-18', UI), ['rows:survey', 'rows:start'])
  const closed = step(s, 'rows:stop')
  assert.equal(closed.cfg.ogorod, false)
  assert.equal(closed.cfg.exploreRows, false)
  assert.deepEqual(closed.beds, s.beds)
  const planted = step(s, 'plot:sow:potato')
  assert.ok(planted.cash < s.cash)
  assert.throws(() => step(planted, 'rows:stop'))
})

test('the reader earns winter storage and more rows without preset resources', () => {
  const start = begin('home', 'Lublin-18', UI)
  assert.equal(start.cfg.storage, 80)
  assert.throws(() => step(start, 'rows:extend'))
  const first = run(start, Array(210).fill('book:goalDay'))
  assert.ok(first.cfg.storage > start.cfg.storage)
  assert.ok(first.plot.trial > start.cfg.trialArea)
  assert.equal(first.cfg.minutes, 300)
  assert.equal(first.cfg.plotLimit, 12)
  assert.equal(first.cfg.grid, true)
  assert.equal(first.cfg.tank, start.cfg.tank)
  assert.throws(() => step(first, 'rows:extend'))
})

test('a paused reader keeps the trial, then uses the same paid upgrades as manual play', () => {
  const save = fresh('home', 'Lublin-18', UI)
  save.path = ['rows:survey', 'rows:start', 'rows:pause', ...Array(210).fill('book:goalDay')]
  const held = restore(save)
  assert.equal(held.plot.trial, 150)
  assert.equal(held.cfg.storage, 80)
  assert.throws(() => step(held, 'rows:extend'))
  const bins = step(held, 'rows:bins')
  assert.equal(bins.cash, held.cash - held.cfg.binPrice)
  assert.equal(bins.left, held.left - held.cfg.binMin)
  assert.equal(bins.cfg.storage, held.cfg.storage + held.cfg.binKg)
  assert.equal(bins.money.costs.capital - held.money.costs.capital, held.cfg.binPrice)
  const extended = step(bins, 'rows:extend')
  assert.equal(extended.plot.trial, 300)
  assert.deepEqual(extended.plot.soil.cells, held.plot.soil.cells)
  assert.throws(() => step(extended, 'rows:extend'))
  save.path.push('rows:resume', ...Array(80).fill('book:goalDay'))
  const resumed = restore(JSON.parse(JSON.stringify(save)))
  assert.equal(resumed.plot.trial, 300)
  assert.equal(resumed.cfg.storage, bins.cfg.storage)
})

test('ordinary reader pages reach the food aim without hunger, cold, debt or a preset', () => {
  let s = begin('home', 'Lublin-18', UI)
  let years = 0
  for (let i = 0; i < 30 && years < 6; i++) {
    s = run(s, Array(128).fill('book:goal'), (state) => {
      if (state.day % 365 !== 0) return
      years++
      assert.ok(nutrition(state).overall > 0.95)
      assert.equal(state.arrears, 0)
      assert.ok(state.years.at(-1).quiet > 300)
      if (years === 6) assert.ok(nutrition(state).home >= 0.76)
    })
  }
  assert.ok(years >= 6)
  assert.equal(s.totals.short + s.totals.thirst + s.totals.cold, 0)
  assert.equal(s.cfg.minutes, 300)
  assert.equal(s.cfg.storage, 380)
  assert.equal(s.beds.length, 12)
  assert.equal(s.plot.soil.cells.length, 600)
  assert.ok(s.log.some((e) => e.text.includes('I reached my 76%')))
})

test('the previous reader stays at the original trial until explicitly enabled', () => {
  const old = fresh('home', 'Lublin-18', UI)
  for (const key of ['growTrial', 'binKg', 'binMin', 'binPrice', 'trialHours', 'foodAim'])
    delete old.config[key]
  old.path = Array(365).fill('book:goalDay')
  const prior = restore(old)
  assert.equal(prior.cash, 202)
  assert.equal(prior.plot.trial, 150)
  assert.equal(prior.cfg.storage, 80)
  assert.equal(step(prior, 'rows:resume').cfg.growTrial, true)
  const limited = run(begin('home', 'Lublin-18', { ...UI, propertyM2: 670 }), old.path)
  assert.equal(limited.plot.trial, 150)
  assert.equal(limited.cfg.storage, 80)
  const enough = run(begin('home', 'Lublin-18', { ...UI, foodAim: 0 }), old.path)
  assert.equal(enough.plot.trial, 150)
  assert.equal(enough.cfg.storage, 80)
})

test('first reader page explains the quick crop with the actual tray budget', () => {
  const config = { ...UI, trayDays: 8, trayMin: 3, trayCost: 7 }
  const first = step(begin('home', 'Lublin-18', config), 'book:goal')
  assert.match(first.last, /microgreens.*7 zł.*3 min.*8 days/)
  const cut = run(first, Array(8).fill('book:goal'))
  assert.equal(cut.tech.cuts, 1)
  assert.match(cut.last, /first microgreens/)
  const off = step(begin('home', 'Lublin-18', { ...UI, microgreens: false }), 'book:goal')
  assert.doesNotMatch(off.last, /microgreens/)
})
