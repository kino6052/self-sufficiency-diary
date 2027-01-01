import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, weather } from '../src/simulation/state.ts'
import { actions, run, step } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { batteryDecision, heaterDecision } from '../src/simulation/household.ts'
import { capacity } from '../src/simulation/reserves.ts'
import { cashReserve } from '../src/simulation/variety.ts'
function startOptions(options = {}) {
  return {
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
  }
}
const start = (options = {}) => begin('home', 'Lublin-18', startOptions(options))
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

test('heater visits distinguish preventive service from a breakdown without a second charge', () => {
  const config = { ...startOptions(), heatService: 60, heatRepair: 220 }
  const cold = (heatLeft) => {
    const s = start(config)
    s.day = 260
    s.home.heatLeft = heatLeft
    return s
  }
  const preventive = step(cold(1), 'heat:repair')
  const breakdown = step(cold(0), 'heat:repair')
  for (const [visit, kind, cost] of [
    [preventive, 'preventive', config.heatService],
    [breakdown, 'breakdown', config.heatRepair],
  ]) {
    const before = cold(kind === 'preventive' ? 1 : 0)
    assert.equal(visit.cash, before.cash - cost)
    assert.equal(visit.home.spent, before.home.spent + cost)
    assert.equal(visit.totals.spent, before.totals.spent + cost)
    assert.equal(visit.totals.work, before.totals.work + 60)
    assert.equal(visit.home.heatLeft, visit.cfg.heatLife)
    assert.equal(visit.home.repairs, 1)
    assert.deepEqual(
      kind === 'preventive'
        ? [visit.home.heatPreventive, visit.home.heatBreakdowns]
        : [visit.home.heatPreventive, visit.home.heatBreakdowns],
      kind === 'preventive' ? [1, 0] : [0, 1],
    )
    assert.equal(
      kind === 'preventive' ? visit.home.heatPreventiveSpent : visit.home.heatBreakdownSpent,
      cost,
    )
    assert.equal(
      kind === 'preventive' ? visit.home.heatPreventiveMin : visit.home.heatBreakdownMin,
      60,
    )
    const line = step(visit, 'status:services').last
    assert.match(line, kind === 'preventive' ? /1 preventive visit/ : /1 breakdown/)
    assert.match(line, new RegExp(cost + ' zł'))
  }
})
test('only a completed heater visit is recorded and blocked calls change nothing', () => {
  const cases = [start({ signalLoss: 100 }), start({ cash: 0 })]
  for (const s of cases) {
    s.day = 260
    s.home.heatLeft = 0
    const before = structuredClone(s)
    assert.throws(() => step(s, 'heat:repair'))
    assert.deepEqual(s, before)
    assert.equal(s.home.heatPreventive + s.home.heatBreakdowns, 0)
  }
  const full = start()
  full.day = 260
  assert.equal(full.home.heatLeft, full.cfg.heatLife)
  assert.throws(() => step(full, 'heat:repair'))
  const backup = start()
  backup.day = 260
  backup.home.heatLeft = 0
  const heated = step(backup, 'heat:backup')
  assert.equal(heated.home.backup, true)
  assert.equal(heated.home.heatPreventive + heated.home.heatBreakdowns, 0)
  assert.equal(heated.home.repairs, 0)
})
test('a reachable cold night can be serviced and replayed from a saved diary', () => {
  const config = { ...startOptions(), heatLife: 2, signalLoss: 0 }
  let s = begin('home', 'Lublin-18', config)
  let days = 0
  while (s.home.heatLeft === s.cfg.heatLife && days < 365) {
    s = step(s, 'end')
    days++
  }
  assert.ok(days < 365)
  assert.equal(s.home.heatLeft, 1)
  const repaired = step(s, 'heat:repair')
  assert.equal(repaired.home.heatPreventive, 1)
  assert.match(step(repaired, 'status:services').last, /1 preventive visit · 60 min · 100 zł/)
  const save = fresh('home', 'Lublin-18', config)
  save.path = [...Array(days).fill('end'), 'heat:repair']
  assert.deepEqual(restore(save), repaired)
})

test('heater decisions use the warning threshold and protect food, water and bills', () => {
  const base = {
    ...startOptions(),
    heatLife: 40,
    heatWarning: 5,
    heatBuffer: 50,
    heatService: 100,
    heatRepair: 280,
    cash: 3000,
    groceries: 40,
    autoProjects: true,
    shop: true,
    cell: true,
    grid: true,
    charge: 2000,
    capacity: 2000,
  }
  const s = begin('home', 'Lublin-18', base)
  s.day = 260
  s.home.heatLeft = 5
  assert.equal(heaterDecision(s, weather(s)).kind, 'preventive')
  s.cfg.heatWarning = 4
  assert.equal(heaterDecision(s, weather(s)), null)
  s.cfg.heatWarning = 5
  const dear = structuredClone(s)
  dear.cash = cashReserve(dear) + dear.cfg.heatService + dear.cfg.heatBuffer - 1
  assert.equal(heaterDecision(dear, weather(dear)).kind, 'delay')
  const dry = structuredClone(s)
  dry.water = 0
  assert.equal(heaterDecision(dry, weather(dry)).kind, 'delay')
  const reader = step(s, 'book:day')
  assert.equal(reader.home.heatPreventive, 1)
  assert.ok(reader.log.at(-1).text.includes(reader.home.heatNotice))
})
test('a blocked heater call leaves the electric backup and records the actual outcome', () => {
  const base = {
    ...startOptions(),
    autoProjects: true,
    heatLife: 40,
    heatWarning: 5,
    heatBuffer: 50,
    cash: 3000,
    groceries: 40,
    grid: true,
    charge: 20000,
    capacity: 20000,
  }
  const s = begin('home', 'Lublin-18', { ...base, signalLoss: 100 })
  s.day = 260
  s.home.heatLeft = 0
  const backup = step(s, 'book:day')
  assert.equal(backup.home.heatPreventive + backup.home.heatBreakdowns, 0)
  assert.equal(backup.home.heatLeft, 0)
  assert.equal(backup.totals.backupNights, 1)
  assert.ok(backup.totals.backupWh > 0)
  assert.equal(backup.totals.cold, 0)
  assert.match(backup.home.heatNotice, /service call failed.*backup/)
  assert.match(backup.log.at(-1).text, /service call failed.*backup/)
})
test('a powerless backup does not invent a heater repair', () => {
  const s = begin('home', 'Lublin-18', {
    ...startOptions(),
    autoProjects: true,
    heatLife: 40,
    heatWarning: 5,
    heatBuffer: 50,
    cash: 3000,
    groceries: 40,
    grid: false,
    signalLoss: 100,
    charge: 0,
    capacity: 0,
  })
  s.day = 260
  s.home.heatLeft = 0
  const cold = step(s, 'book:day')
  assert.equal(cold.home.heatPreventive + cold.home.heatBreakdowns, 0)
  assert.equal(cold.totals.backupNights, 0)
  assert.equal(cold.totals.cold, 1)
  assert.match(cold.home.heatNotice, /backup needs power/)
  assert.match(cold.log.at(-1).text, /backup needs power/)
})
test('thirty days compare early service with temporary backup and cold nights', () => {
  const config = {
    ...startOptions(),
    heatLife: 40,
    heatWarning: 5,
    heatBuffer: 50,
    heatService: 100,
    heatRepair: 280,
    cash: 3000,
    groceries: 40,
    fuel: 200,
    autoProjects: true,
    shop: true,
    cell: true,
    grid: true,
    charge: 20000,
    capacity: 20000,
  }
  const start = begin('home', 'Lublin-18', config)
  start.day = 240
  start.home.heatLeft = 6
  const days = (early, backup) => {
    let s = structuredClone(start)
    for (let i = 0; i < 30; i++) {
      const w = weather(s)
      if (early) {
        const decision = heaterDecision(s, w)
        if (
          decision?.action === 'heat:repair' &&
          actions(s).some((a) => a.id === 'heat:repair' && !a.block)
        )
          s = step(s, 'heat:repair')
      }
      if (
        backup &&
        !s.home.heatLeft &&
        w.heat &&
        actions(s).some((a) => a.id === 'heat:backup' && !a.block)
      )
        s = step(s, 'heat:backup')
      s = step(s, 'end')
    }
    return s
  }
  const early = days(true, false)
  const backup = days(false, true)
  const cold = days(false, false)
  assert.equal(early.home.heatPreventive, 1)
  assert.equal(early.home.heatBreakdowns, 0)
  assert.equal(early.totals.backupNights, 0)
  assert.equal(early.totals.backupWh, 0)
  assert.equal(early.totals.cold, 0)
  assert.equal(backup.home.heatPreventive, 0)
  assert.equal(backup.home.heatBreakdowns, 0)
  assert.ok(backup.totals.backupNights > 0)
  assert.ok(backup.totals.backupWh > 0)
  assert.equal(backup.totals.cold, 0)
  assert.ok(cold.totals.cold > 0)
  assert.equal(early.totals.spent - backup.totals.spent, early.cfg.heatService)
  assert.equal(early.totals.work, 60)
  assert.equal(backup.totals.work, backup.totals.backupNights * 10)
  assert.ok(backup.totals.work > early.totals.work)
  assert.equal(cold.totals.work, 0)
})
test('an old mid-winter save restores the heater record and new settings defaults', () => {
  const config = {
    ...startOptions(),
    autoProjects: true,
    heatLife: 40,
    heatWarning: 5,
    heatBuffer: 50,
    cash: 3000,
    groceries: 40,
    shop: true,
    cell: true,
    grid: true,
  }
  const save = fresh('home', 'Lublin-18', config)
  save.path = Array(270).fill('book:day')
  const old = JSON.parse(JSON.stringify(save))
  delete old.config.heatWarning
  delete old.config.heatBuffer
  const restored = restore(old)
  assert.equal(restored.day, 270)
  assert.equal(restored.cfg.heatWarning, 5)
  assert.equal(restored.cfg.heatBuffer, 50)
  assert.equal(restored.home.heatPreventive + restored.home.heatBreakdowns, 0)
  assert.deepEqual(restore(JSON.parse(JSON.stringify(save))), restored)
})

test('warm weather makes a stopped heater wait for cash, not an emergency backup', () => {
  const s = begin('home', 'Lublin-18', {
    ...startOptions(),
    autoProjects: true,
    heatLife: 40,
    heatWarning: 5,
    heatBuffer: 50,
    cash: 0,
    groceries: 40,
    water: 120,
    grid: true,
    charge: 20000,
    capacity: 20000,
  })
  s.day = 30
  assert.equal(weather(s).heat, 0)
  s.home.heatLeft = 0
  const warm = step(s, 'book:day')
  assert.equal(warm.home.heatPreventive + warm.home.heatBreakdowns, 0)
  assert.equal(warm.totals.backupNights, 0)
  assert.equal(warm.totals.cold, 0)
  assert.match(warm.home.heatNotice, /food, water and the next bill/)
})

test('surges and calendar age are recorded separately and a guard uses its final event', () => {
  const s = start({ voltageChance: 100, guardLife: 1, grid: true })
  const guarded = run(s, ['power:guard'])
  assert.equal(guarded.home.guardFits.length, 1)
  assert.deepEqual(guarded.home.guardFits[0], { day: 0, min: 35, cost: s.cfg.guardCost })
  const first = step(guarded, 'end')
  assert.equal(first.home.health, 100)
  assert.equal(first.home.guard, 0)
  assert.equal(first.home.protectedSurges, 1)
  assert.equal(first.home.surgeLoss, 0)
  const second = step(first, 'end')
  assert.equal(second.home.health, 95)
  assert.equal(second.home.surgeLoss, 5)
  assert.equal(second.home.ageLoss, 0)
  assert.equal(capacity(second), Math.floor((second.cfg.capacity * 95) / 100))
  const services = step(first, 'status:services').last
  assert.match(services, /Voltage protection · 1 fitted · 35 min · 150 zł · last /)
  assert.match(services, /1 surges blocked · 0 uses left/)
  const offGrid = step(run(s, ['power:island']), 'end')
  assert.equal(offGrid.home.health, 100)
  assert.equal(offGrid.home.protectedSurges, 0)
  assert.equal(offGrid.home.surgeLoss, 0)
})
test('calendar ageing is separate from surge damage at the year boundary', () => {
  const s = start({ voltageChance: 0 })
  s.day = 364
  const next = step(s, 'end')
  assert.equal(next.day, 365)
  assert.equal(next.home.health, 98)
  assert.equal(next.home.surgeLoss, 0)
  assert.equal(next.home.ageLoss, 2)
  assert.equal(capacity(next), Math.floor((next.cfg.capacity * 98) / 100))
})
test('battery replacement records money, minutes, dates and installs an empty bank', () => {
  const s = start({ voltageChance: 0, cash: 10000, capacity: 2000, charge: 1500 })
  s.day = 55
  s.home.health = 40
  s.coverage.local.charge = 600
  const cost = Math.ceil((s.cfg.capacity * s.cfg.batteryPrice) / 1000)
  const beforeCash = s.cash
  const after = step(s, 'power:replace')
  assert.equal(after.home.health, 100)
  assert.equal(after.charge, 0)
  assert.equal(after.coverage.local.charge, 0)
  assert.equal(after.home.surgeLoss, 0)
  assert.equal(after.home.ageLoss, 0)
  assert.equal(after.home.replacements.length, 1)
  assert.deepEqual(after.home.replacements[0], {
    day: 55,
    min: 90,
    cost,
    healthBefore: 40,
    whBefore: 800,
    chargeBefore: 1500,
    localBefore: 600,
    whAfter: 2000,
    chargeAfter: 0,
    localAfter: 0,
  })
  assert.equal(after.cash, beforeCash - cost)
  assert.equal(after.totals.spent, s.totals.spent + cost)
  assert.throws(() => step(after, 'power:replace'))
  assert.equal(after.home.replacements.length, 1)
  const services = step(after, 'status:services').last
  assert.match(services, /Battery replacements · 1 · 90 min ·/)
  assert.match(
    services,
    /installed empty \(was 800 Wh capacity, 1500 Wh charge, 600 Wh local; now 2000 Wh usable\)/,
  )
})
test('battery replacement waits for the bill and a pump run compares now with saving first', () => {
  const base = {
    ...startOptions(),
    capacity: 2000,
    pumpWh: 800,
    bill: 300,
    shop: true,
    grid: false,
    solar: 1000,
    charge: 0,
    groceries: 40,
  }
  const s = begin('home', 'Lublin-18', base)
  s.home.health = 25
  s.home.result = 'clear'
  const cost = Math.ceil((s.cfg.capacity * s.cfg.batteryPrice) / 1000)
  const waiting = structuredClone(s)
  waiting.cash = cashReserve(waiting) + cost - 1
  const replacing = structuredClone(s)
  replacing.cash = cashReserve(replacing) + cost
  assert.equal(batteryDecision(waiting).kind, 'saving')
  assert.match(batteryDecision(waiting).why, /next bill and groceries/)
  assert.match(
    batteryDecision(waiting).why,
    /pump run needs 800 Wh; this bank holds 500 Wh and cannot cover it/,
  )
  assert.equal(batteryDecision(replacing).kind, 'replace')
  const savedDay = step(waiting, 'end')
  const waitingPump = actions(savedDay).find((a) => a.id === 'pump')
  assert.match(waitingPump.block, /Need 800 Wh/)
  const replacedDay = step(step(replacing, 'power:replace'), 'end')
  const workingPump = actions(replacedDay).find((a) => a.id === 'pump')
  assert.equal(workingPump.block, '')
  assert.ok(step(replacedDay, 'pump').pump < replacedDay.pump)
})
test('a reload before a surge replays the same guard and damage outcome', () => {
  const config = { ...startOptions(), voltageChance: 100 }
  const save = fresh('home', 'Lublin-18', config)
  save.path = Array(5).fill('end')
  const s = restore(save)
  assert.ok(weather(s).surge)
  const before = s.home.health
  const guarded = run(s, ['power:guard', 'end'])
  assert.equal(guarded.home.health, before)
  assert.equal(guarded.home.guardFits.length, 1)
  assert.equal(step(s, 'end').home.health, before - 5)
  assert.deepEqual(restore({ ...save, path: [...save.path, 'power:guard', 'end'] }), guarded)
  assert.deepEqual(restore({ ...save, path: [...save.path, 'end'] }), step(s, 'end'))
})
test('a panel neither removes an outage nor makes rainy charging free', () => {
  const s = start({
    grid: true,
    outage: 100,
    rainChance: 100,
    charge: 0,
    capacity: 2000,
    solar: 0,
    panelWh: 1000,
    panelPrice: 1,
    voltageChance: 0,
  })
  assert.equal(weather(s).grid, false)
  const after = run(s, ['solarKit', 'end'])
  assert.equal(after.panel, true)
  assert.equal(after.charge, 0)
  assert.equal(after.coverage.local.charge, 0)
  assert.equal(after.home.outages, 1)
})

test('backup billing counts direct mains only and carries rounding through month close', () => {
  const s = start({ solar: 0, backupGrosz: 100, cash: 0 })
  s.day = 260
  s.home.heatLeft = 0
  const heated = step(s, 'heat:backup')
  assert.equal(heated.totals.backupGridWh, heated.totals.backupWh)
  let closed = heated
  while (!weather(closed).bill) closed = step(closed, 'end')
  closed = step(closed, 'end')
  const extra = Math.round(heated.totals.backupWh / 1000)
  assert.equal(closed.arrears, s.cfg.bill + extra)
  assert.equal(closed.money.months.at(-1).billed, s.cfg.bill + extra)
  assert.equal(step(closed, 'end').totals.billed, closed.totals.billed)
  const battery = structuredClone(s)
  battery.cfg.grid = false
  battery.charge = 10000
  assert.equal(step(battery, 'heat:backup').totals.backupGridWh, 0)
  assert.equal(run(s, Array(closed.day - s.day).fill('end')).totals.billed, s.cfg.bill)
})

test('a lost signal interrupts the repair, then the reader returns to ordinary work', () => {
  for (const backupGrosz of [50, 175]) {
    const s = start({ autoProjects: true, backupGrosz, solar: 0, grid: true, outage: 0 })
    s.day = 260
    s.home.heatLeft = 0
    s.interruptions.push({ from: 260, until: 261, system: 'cell' })
    const waiting = step(s, 'tomorrow:clear')
    const first = step(waiting, 'book:goalDay')
    assert.equal(first.totals.backupNights, 1)
    assert.equal(first.totals.cold, 0)
    assert.equal(first.home.heatLeft, 0)
    assert.equal(first.intent.id, 'clear')
    const manual = step(first, 'heat:repair')
    assert.equal(first.cash - manual.cash, s.cfg.heatRepair)
    const second = step(first, 'book:goalDay')
    assert.equal(second.home.heatBreakdowns, 1)
    assert.ok(second.beds[0].cleared)
    assert.equal(second.totals.backupNights, 1)
    assert.equal(second.totals.cold, 0)
    let paid = second
    while (!paid.totals.billed) paid = step(paid, 'end')
    assert.equal(
      paid.totals.backupBilled,
      Math.round((first.totals.backupGridWh * backupGrosz) / 100000),
    )
  }
})
