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
