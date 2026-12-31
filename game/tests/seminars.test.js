import { largeGarden } from '../src/simulation/growingPlan.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { step, run } from '../src/simulation/engine.ts'
import { seminars } from '../src/simulation/seminars.ts'
const start = (cell = true) =>
  begin('home', 'Lublin-18', {
    minutes: 900,
    cell,
    signalLoss: 0,
    outage: 0,
    compost: 3,
    rainChance: 0,
  })
test('all fifteen cached cases can be learned offline and each skill is earned once', () => {
  assert.equal(seminars.length, 15)
  assert.throws(() => step(start(false), 'seminar:save'), /signal/)
  let s = step(start(), 'seminar:save')
  s.cfg.cell = false
  for (const x of seminars) {
    s = step(s, 'seminar:' + x.id)
    const bad = step(s, 'answer:' + x.id + ':' + (1 - x.correct))
    assert.equal(bad.course.skills.includes(x.id), false)
    s = step(bad, 'answer:' + x.id + ':' + x.correct)
    assert.throws(() => step(s, 'seminar:' + x.id))
  }
  assert.equal(s.course.skills.length, 15)
  assert.equal(s.totals.study, 15 + 15 * 30)
})
test('mulch takes material and time and protects a growing bed', () => {
  const s = run(start(), ['clear', 'plant:potato', 'seminar:save', 'seminar:3'])
  assert.throws(() => step(s, 'mulch:0'))
  const b = run(s, ['answer:3:' + seminars[2].correct, 'mulch:0'])
  assert.equal(b.compost, s.compost - 1)
  assert.ok(b.beds[0].weedDue > s.beds[0].weedDue)
  assert.throws(() => step(b, 'mulch:0'))
})
test('autopilot learns over spare evenings and saves replay without free skill credit', () => {
  // A protected evening may push a weekly lesson back.
  const s = run(start(), Array(150).fill('book:goalDay'))
  assert.equal(s.course.skills.length, 15)
  assert.equal(s.course.saved, true)
  assert.ok(s.totals.study >= 390)
  assert.equal(run(start(false), Array(12).fill('book:goalDay')).course.saved, false)
})

test('on Lublin-18 the same budget and seed produce more through field decisions', () => {
  function comparison(onlineGarden, rows = false) {
    const save = fresh('home', 'Lublin-18', {
      ...largeGarden,
      cash: 1900,
      smartGarden: true,
      onlineGarden,
      backyard: false,
    })
    save.path = [...(rows ? ['tech:rows'] : []), ...Array(1095).fill('book:goalDay')]
    return restore(save)
  }
  const before = comparison(false),
    learned = comparison(true),
    tools = comparison(true, true)
  assert.equal(before.course.skills.length, 0)
  assert.ok(learned.course.rotated > 0 && learned.course.mulched > 0)
  assert.ok(learned.totals.harvest > before.totals.harvest)
  assert.ok(tools.practice.errors > 0)
  assert.ok(tools.practice.saved > tools.practice.spent)
  assert.ok(Object.values(tools.practice.passes).some((n) => n === tools.cfg.practiceDays))
  assert.equal(before.practice.saved, 0)
  assert.ok(tools.tech.sown > 0 && tools.tech.hoed > 0)
  const hours = (s) => s.field.minutes.reduce((a, b) => a + b, 0) / 60
  assert.ok(hours(tools) < hours(learned))
  assert.equal(tools.totals.short + tools.totals.thirst, 0)
})

test('all seminar labels, questions and feedback use English text', () => {
  for (const lesson of seminars) {
    assert.doesNotMatch(JSON.stringify(lesson), /\p{Script=Cyrillic}/u, lesson.title)
  }
  assert.match(seminars[2].topic, /mulching/i)
})
