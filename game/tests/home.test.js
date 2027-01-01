import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather, date, stock } from '../src/simulation/state.ts'
import { step, actions, run, review } from '../src/simulation/engine.ts'
import { advice } from '../src/simulation/adviser.ts'
const act = (s, ...ids) => ids.reduce(step, s)
const offer = (s, id) => actions(s).find((a) => a.id === id && !a.block)
test('a seven-day break uses the same daily events and names never change weather', () => {
  const s = begin()
  assert.deepEqual(step(s, 'week'), run(s, Array(7).fill('end')))
  const renamed = begin('home', s.world.seed, { player: 'Ola' })
  assert.deepEqual(weather(s), weather(renamed))
  assert.equal(date(s), '17 Apr 2026')
})
test('my diary revises the estimate against actual gifts without changing the original note', () => {
  const s = act(begin(), 'gift', 'end', 'estimate')
  assert.equal(s.estimate.missing, 2)
  const revised = act(s, 'end', 'reconcile')
  assert.equal(revised.estimate.eaten, 1)
  assert.equal(revised.totals.meals, 2)
  assert.ok(revised.log.some((entry) => entry.text === s.last))
  assert.throws(() => step(revised, 'reconcile'))
})
test('the final diary and sandbox cannot import each other’s saves', () => {
  assert.throws(() => restore(fresh('bed', 'A'), 'game'))
  assert.throws(() => restore(fresh('home', 'A'), 'practice'))
  assert.throws(() => step(begin(), 'lab:pantry:0'))
})
test('field guide reading is separate from practical experience', () => {
  const p = act(begin(), 'learn:potato')
  assert.ok(p.read.includes('potato'))
  assert.equal(p.confidence, 0)
  assert.throws(() => step(p, 'learn:unknown'))
})
test('two seasons conserve food, water, cash and recorded time across save boundaries', () => {
  const config = { minutes: 400, cropDays: 10 }
  const s = begin('home', 'Cottage', config)
  const plan = [
    'clear',
    'plant:potato',
    ...Array(10).fill('routine'),
    'keep:0',
    ...Array(104).fill('routine7'),
  ]
  const p = run(s, plan)
  const t = p.totals
  assert.equal(p.years.length, 2)
  assert.equal(p.seeds.potato, 1)
  assert.equal(
    stock(s) + t.harvest + t.received + t.bought,
    stock(p) + t.meals + t.spoiled + t.seed + t.gifts,
  )
  assert.equal(s.water + t.rain + t.drawn + t.delivered, p.water + t.overflow + t.water)
  assert.equal(p.cash, s.cash + t.earned - t.spent - t.paid)
  const half = JSON.parse(JSON.stringify(run(s, plan.slice(0, 10))))
  assert.deepEqual(run(half, plan.slice(10)), p)
  assert.deepEqual(run(s, ['routine7']), run(s, Array(7).fill('routine')))
})
import { priority } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
test('setting a priority is optional and diagnosis suggests the next step', () => {
  assert.equal(priority(begin()).id, 'think')
  const { last } = act(begin(), 'think')
  assert.match(last, /May/)
})
test('turning off the grid does not change cellular reception', () => {
  for (let i = 0; i < 70; i++) {
    const a = begin('home', 'property' + i)
    const b = begin('home', 'property' + i, { grid: false })
    assert.equal(weather(a).signal, weather(b).signal)
  }
})
test('versioned slots survive notes and do not run invalid history', () => {
  const save = fresh('home', 'sample', { neighbour: 'Ada', player: 'Maja' })
  save.notes[0] = 'I might wait'
  save.path.push('clear', 'plant:bean', 'end')
  const a = restore(save)
  assert.deepEqual(a, restore(JSON.parse(JSON.stringify(save))))
  assert.throws(() => restore({ ...save, version: 2 }))
  assert.throws(() => restore({ ...save, path: ['lift:1'] }))
})

test('two seeds keep their own observed ground and road through a year', () => {
  const options = { seasonChance: 40, microgreens: true, autoProjects: true, upkeep: true }
  const a = begin('home', 'Lublin-17', options)
  const b = begin('home', 'Lublin-18', options)
  assert.match(step(a, 'soil:0').last, /loam/)
  assert.match(step(b, 'soil:0').last, /clay/)
  assert.notEqual(weather(a).trip, weather(b).trip)
  const plan = ['clear', 'plant:potato', ...Array(366).fill('end')]
  const ay = run(a, plan)
  const by = run(b, plan)
  assert.equal(ay.years.length, 1)
  assert.equal(by.years.length, 1)
  assert.deepEqual(run(a, plan), ay)
  assert.notEqual(ay.totals.rain, by.totals.rain)
  assert.notEqual(ay.totals.cold, by.totals.cold)
  let differences = 0
  for (let day = 0; day <= 366; day++) {
    const wa = weather({ ...a, day })
    const wb = weather({ ...b, day })
    if (JSON.stringify(wa) !== JSON.stringify(wb)) differences++
  }
  assert.ok(differences > 300)
})

test('renaming, a report and a forecast leave weather draws and outcomes alone', () => {
  const options = {
    seasonChance: 40,
    microgreens: true,
    autoProjects: true,
    upkeep: true,
    signalLoss: 0,
  }
  const base = begin('home', 'Lublin-17', options)
  const renamed = begin('home', 'Lublin-17', { ...options, player: 'Ola', neighbour: 'Ada' })
  const plan = Array(20).fill('book:goalDay')
  const baseRun = run(base, plan)
  const renamedRun = run(renamed, plan)
  assert.deepEqual(baseRun.totals, renamedRun.totals)
  assert.equal(baseRun.cash, renamedRun.cash)
  assert.equal(baseRun.water, renamedRun.water)
  assert.deepEqual(weather(baseRun), weather(renamedRun))
  assert.match(step(renamed, 'status:world').last, /Ada/)
  const reported = step(base, 'status:world')
  assert.deepEqual(weather(reported), weather(base))
  assert.deepEqual(run(reported, plan).totals, baseRun.totals)
  const forecast = step(base, 'forecast')
  assert.deepEqual(weather(forecast), weather(base))
  for (let day = 0; day <= 30; day++)
    assert.deepEqual(weather({ ...forecast, day }), weather({ ...base, day }))
})

test('a rough road slows a purchase and holds a spare delivery after light rain', () => {
  const config = {
    rainChance: 100,
    signalLoss: 0,
    shop: true,
    spareDays: 1,
    shipping: 0,
    partPrice: 0,
    parts: 0,
    cash: 400,
    seasonChance: 0,
    outage: 0,
  }
  const light = (seed) => {
    const s = begin('home', seed, config)
    return new Set(
      Array.from({ length: 80 }, (_, day) => {
        const w = weather({ ...s, day })
        return w.rain > 0 && w.rain < 3 ? day : -1
      }).filter((day) => day >= 0),
    )
  }
  const a = light('Lublin-18')
  const b = light('Cottage')
  let day = -1
  for (let d = 0; d < 79; d++) if (a.has(d) && a.has(d + 1) && b.has(d) && b.has(d + 1)) day = d
  assert.ok(day >= 0)
  const at = (seed) => {
    const s = begin('home', seed, config)
    s.day = day
    return s
  }
  const good = at('Lublin-18')
  const rough = at('Cottage')
  assert.equal(actions(good).find((x) => x.id === 'part').min, 48)
  assert.equal(actions(rough).find((x) => x.id === 'part').min, 96)
  const arrived = step(step(good, 'orderSpare'), 'end')
  const held = step(step(rough, 'orderSpare'), 'end')
  assert.equal(arrived.parts, 1)
  assert.equal(held.parts, 0)
  assert.equal(held.totals.spareDelays, 1)
  assert.equal(held.spareDue, day + 1)
})

test('the world entry explains checked soil without exposing it first', () => {
  const s = begin('home', 'Lublin-17', { seasonChance: 40, upkeep: true })
  const report = step(s, 'status:world').last
  assert.match(report, /0 of 2 beds checked/)
  assert.doesNotMatch(report, /sand|loam|clay|fertility|holds \d/)
  const offered = actions(s)
    .map((a) => a.label + ' ' + a.block)
    .join('\n')
  assert.doesNotMatch(offered, /sand|loam|clay|fertility|holds \d/)
  assert.doesNotMatch(advice(s).text, /sand|loam|clay|fertility|holds \d/)
  const checked = step(s, 'soil:0')
  assert.match(checked.last, /loam|clay/)
  assert.match(step(checked, 'status:world').last, /Checked soil · bed 1: (sand|loam|clay)/)
})
