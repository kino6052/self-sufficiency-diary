import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { run, step, actions } from '../src/simulation/engine.ts'
import { outlook } from '../src/simulation/mind.ts'
const start = () =>
  begin('home', 'Lublin-18', { microgreens: true, minutes: 600, cash: 2000, water: 120, bill: 91 })
test('autopilot shows a small early harvest and monthly bills even on event days', () => {
  const s = run(start(), Array(62).fill('book:day'))
  const chapters = s.log.filter((e) => e.kind === 'chapter').map((e) => e.text)
  assert.match(chapters.slice(0, 12).join(' '), /cut my first microgreens/i)
  assert.equal(s.tech.cuts, 5)
  assert.equal(s.tech.trays, 6)
  assert.equal(chapters.filter((x) => x.includes('Monthly bill · 91 zł')).length, 2)
  assert.equal(s.totals.billed, 182)
})
test('tray costs time, seed and water, fails after neglect, never supplies staple meals', () => {
  const a = start(),
    b = step(a, 'tech:tray')
  assert.equal(a.cash - b.cash, a.cfg.trayCost)
  assert.equal(a.water - b.water, 1)
  assert.ok(b.left < a.left)
  assert.equal(
    actions(b).some((x) => x.id === 'tech:mist'),
    false,
  )
  const failed = run(b, ['end', 'end', 'end'])
  assert.equal(failed.tech.tray, 0)
  const ripe = run(b, [
    'end',
    ...Array(a.cfg.trayDays - 1)
      .fill(['tech:mist', 'end'])
      .flat(),
  ])
  const cut = step(ripe, 'tech:cut')
  assert.equal(cut.totals.harvest, 0)
  assert.equal(cut.tech.cuts, 1)
  assert.equal(cut.tech.tray, 0)
})
test('uncertainty adds pressure, a first cut gives relief', () => {
  const s = start()
  Object.assign(s.beds[0], { crop: 'potato', days: 105, planted: 0, wet: true, weedDue: 100 })
  s.mind.wait = s.cfg.waitDays - 1
  const worry = outlook(s)
  assert.match(worry.open.join(' '), /first harvest/)
  s.today.push('tech:cut')
  assert.ok(outlook(s).tomorrow < worry.tomorrow)
})
test('weekly checks distinguish stalled plants from new growth and update worry', () => {
  const s = start()
  Object.assign(s.beds[0], { crop: 'potato', days: 105, planted: 0, wet: true, weedDue: 100 })
  s.mind.wait = 13
  s.day = 14
  const stalled = step(s, 'end')
  assert.match(stalled.mind.progress, /No new growth/)
  s.beds[0].growth = 5
  const growing = step(s, 'end')
  assert.match(growing.mind.progress, /New growth/)
  assert.equal(growing.mind.stalled, false)
  assert.equal(stalled.mind.stalled, true)
})
