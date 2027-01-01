import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin, put, stock } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { independence } from '../src/simulation/independence.ts'
import { nutrition, nutritionGap, nutritionLines } from '../src/simulation/nutrition.ts'
const home = (edits = {}) => begin('home', 'Lublin-18', { groceries: 0, ...edits })
const week = Array(7).fill('end')
test('a local potato and bean diet cannot cover fat and vegetables', () => {
  const s = home()
  put(s, 'potato', 6, 'home', 'p')
  put(s, 'bean', 1, 'home', 'b')
  const end = run(s, week)
  const report = nutrition(end)
  assert.equal(end.totals.home, 7)
  assert.equal(report.local.vegetables, 0)
  assert.ok(report.local.fat < 0.1)
  assert.ok(independence(end).shares.food < 0.5)
  assert.match(step(end, 'status:meals').last, /Fat/)
})
test('a weekly crop mix can meet the four targets and buying it earns no local credit', () => {
  const s = home()
  const bought = run(s, ['basket', ...week])
  assert.equal(nutrition(bought).overall, 1)
  assert.equal(independence(bought).shares.food, 0)
  for (const [crop, kg] of Object.entries({
    potato: 1,
    bean: 2,
    sunflower: 1,
    carrot: 2,
    tomato: 1,
  }))
    put(s, crop, kg, 'home', crop)
  const local = run(s, week)
  assert.equal(independence(local).shares.food, 1)
  const later = run(local, week)
  assert.equal(independence(later).shares.food, 0.5)
})
test('sources stay separate even when two people share a meal and excess cannot carry into another week', () => {
  const s = home({ people: 2 })
  put(s, 'bean', 1, 'home', 'b')
  put(s, 'sunflower', 1, 'shop', 's')
  const meal = nutrition(step(s, 'end'))
  assert.ok(meal.local.fat < 0.1)
  assert.equal(meal.all.fat, 1)
  const mono = home()
  put(mono, 'sunflower', 7, 'home', 's')
  const first = run(mono, week)
  put(first, 'carrot', 7, 'home', 'c')
  const both = nutrition(run(first, week))
  assert.equal(both.local.vegetables, 0.5)
  assert.ok(both.local.fat < 0.55)
})
test('adjustable targets, missed meals and expiry of the rolling year', () => {
  const s = home({ dailyKcal: 4000 })
  put(s, 'bean', 1, 'home', 'b')
  const day = step(s, 'end')
  assert.equal(nutrition(day).local.energy, 3300 / 4000)
  assert.equal(nutrition(run(day, Array(365).fill('end'))).home, 0)
  assert.throws(() => home({ dailyFat: 0 }))
})
test('sunflower kernels can be grown from purchased stock and count only after eating', () => {
  const s = home({ soil: 2, cropDays: 30, rainChance: 100, fieldRisks: false })
  const ready = run(s, ['clear', 'seed:sunflower', 'plant:sunflower', ...Array(50).fill('end')])
  const lifted = step(ready, 'lift:0')
  assert.ok(lifted.totals.harvest > 0)
  assert.equal(nutrition(lifted).local.fat, 0)
  assert.ok(nutrition(step(lifted, 'end')).local.fat > 0)
})
test('a concentrated six day supply cannot conceal an entirely missed meal', () => {
  const s = home()
  for (const [crop, kg] of Object.entries({ sunflower: 2, bean: 1, carrot: 3 }))
    put(s, crop, kg, 'home', crop)
  const end = run(s, week)
  assert.equal(end.totals.short, 1)
  assert.equal(independence(end).shares.food, 6 / 7)
})
test('one batch stays balanced from seed through storage and meals, and credit waits for eating', () => {
  const s = begin('home', 'Lublin-18', {
    groceries: 0,
    people: 1,
    soil: 2,
    cropDays: 30,
    rainChance: 100,
    fieldRisks: false,
  })
  const ready = run(s, ['clear', 'plant:potato', ...Array(35).fill('end')])
  const picked = step(ready, 'lift:0')
  assert.ok(picked.totals.harvest > 0)
  assert.equal(picked.totals.seed, ready.totals.seed)
  assert.equal(nutrition(picked).local.energy, 0)
  // Nothing is eaten until a night closes; the stored kg then becomes meals.
  const eaten = step(picked, 'end')
  const t = eaten.totals
  assert.equal(
    t.harvest + t.bought + t.received + eaten.cfg.groceries,
    t.meals + t.gifts + t.seed + t.spoiled + stock(eaten),
  )
  assert.ok(t.home > 0)
  assert.ok(nutrition(eaten).local.energy > 0)
})
test('opening stock, an exchange, seed held back and a microgreen cut earn no homegrown credit', () => {
  const s = home({ groceries: 2 })
  const opening = step(s, 'end')
  assert.equal(opening.totals.openingMeals, 1)
  assert.equal(opening.totals.home, 0)
  assert.equal(nutrition(opening).home, 0)
  assert.ok(nutrition(opening).all.energy > 0)
  const traded = run(home(), ['trade', 'end'])
  assert.equal(traded.totals.exchangeMeals, 1)
  assert.equal(traded.totals.home, 0)
  assert.ok(nutrition(traded).all.energy > 0)
  const green = home({ microgreens: true, minutes: 600 })
  const cut = run(
    green,
    ['tech:tray', 'end', ...Array(green.cfg.trayDays - 1).fill(['tech:mist', 'end']).flat(), 'tech:cut'],
  )
  assert.equal(cut.tech.cuts, 1)
  assert.equal(cut.totals.harvest, 0)
  assert.equal(nutrition(cut).home, 0)
  assert.equal(cut.totals.home, 0)
  // A reserve for seed removes kg from the pantry without feeding anyone.
  const seeded = begin('home', 'Lublin-18', {
    soil: 2,
    cropDays: 30,
    rainChance: 100,
    fieldRisks: false,
  })
  const ripe = run(seeded, ['clear', 'plant:potato', ...Array(35).fill('end')])
  const t = ripe.totals
  const kept = step(ripe, 'keep:0')
  assert.equal(kept.totals.seed, t.seed + 1)
  assert.ok(kept.totals.harvest > t.harvest)
  assert.ok(stock(kept) <= kept.totals.harvest - kept.totals.seed)
  assert.equal(nutrition(kept).home, 0)
})
test('a partial year, missing days and the weakest target stay explicit', () => {
  const s = begin('home', 'Lublin-18', { groceries: 0 })
  const none = nutritionGap(s)
  assert.equal(none.days, 0)
  assert.equal(none.weakest, null)
  assert.match(nutritionLines(s).join('\n'), /no completed day yet/)
  const one = step(s, 'end')
  const gap = nutritionGap(one)
  assert.equal(gap.days, 1)
  assert.equal(gap.partial, true)
  assert.match(nutritionLines(one).join('\n'), /Partial year · 1 of 365 days/)
  one.day = 10
  assert.equal(nutritionGap(one).missingDays, 9)
  assert.match(nutritionLines(one).join('\n'), /9 missing/)
  assert.match(nutritionLines(one).join('\n'), /Unmodelled dietary needs · vitamins/)
})
test('the weakest target and the greatest seasonal gap use the recorded seasons', () => {
  const s = begin('home', 'Lublin-18', { groceries: 0 })
  const base = step(s, 'end').coverage.days[0]
  const full = {
    energy: s.cfg.dailyKcal,
    protein: s.cfg.dailyProtein,
    fat: s.cfg.dailyFat,
    vegetables: s.cfg.dailyVeg,
  }
  s.day = 365
  s.coverage.days = Array.from({ length: 365 }, (_, i) => ({
    ...base,
    eaten: { potato: 1, bean: 0, carrot: 0, tomato: 0, sunflower: 0 },
    food: 1,
    localNutrition: i >= 45 && i < 137 ? { ...full, fat: 0, vegetables: 0 } : { ...full },
    totalNutrition: { ...full },
  }))
  const gap = nutritionGap(s)
  assert.equal(gap.partial, false)
  assert.equal(gap.weakest.key, 'fat')
  assert.equal(gap.worst.name, 'Summer 2026')
  assert.ok(gap.worst.home < 1)
  assert.equal(gap.worst.overall, 1)
  assert.ok(gap.worst.purchases > 0)
  assert.match(nutritionLines(s).join('\n'), /Greatest seasonal gap · Summer 2026/)
})
test('a completed annual entry keeps its wording after the next harvest', () => {
  const s = begin('home', 'Lublin-18', {
    groceries: 30,
    cash: 2000,
    restFirst: false,
    mentalLoad: false,
    effortStress: false,
    fieldRisks: false,
    backyard: false,
    onlineGarden: false,
    autoProjects: false,
  })
  const year = run(s, Array(365).fill('book:day'))
  const at = year.log.findIndex((e) => e.text.includes('Year 1 · My beds supplied'))
  assert.ok(at >= 0)
  const old = year.log[at]
  put(year, 'potato', 5, 'home', 'after-the-review')
  const next = run(year, ['end'])
  assert.deepEqual(next.log[at], old)
  assert.equal(next.log[at].text, old.text)
})
