import { test } from 'node:test'
import assert from 'node:assert/strict'
import { actions, run, step } from '../src/simulation/engine.ts'
import { fresh, restore } from '../src/simulation/saves.ts'
import { seminars } from '../src/simulation/seminars.ts'
import { drills, skillFor } from '../src/simulation/practicalSkills.ts'

const save = () =>
  fresh('home', 'Lublin-18', {
    minutes: 900,
    bedCount: 4,
    signalLoss: 0,
    outage: 0,
    onlineGarden: false,
  })
const study = ['seminar:save', 'seminar:4', 'answer:4:' + seminars[3].correct]
const min = (s, id) => actions(s).find((a) => a.id === id)?.min
test('each lesson has a distinct practical application', () => {
  const s = restore(save())
  s.beds[0].crop = 'carrot'
  const ids = [
    'amend:0',
    'compost',
    'mulch:0',
    'clear',
    'irrigate',
    'plant:bean',
    'expand',
    'tech:tend',
    'frame:0',
    'plant:tomato',
    'dry',
    'field:weed',
    'plant:potato',
    'lift:0',
    'soil:0',
  ]
  assert.deepEqual(
    ids.map((id) => skillFor(s, id)),
    seminars.map((x) => x.id),
  )
  assert.equal(Object.keys(drills).length, 15)
})
test('theory alone saves no time and only separate days of observed work count', () => {
  const file = save()
  file.path = study.slice()
  const s = restore(file)
  assert.equal(min(s, 'clear'), s.cfg.clearMin)
  assert.equal(min(s, 'try:inspect'), undefined)
  let b = run(s, ['clear', 'clear', 'end'])
  assert.equal(b.practice.active.id, 4)
  const answer = b.practice.active.answer
  const bad = step(b, 'try:4:' + (1 - answer))
  assert.equal(bad.practice.errors, 1)
  assert.equal(bad.practice.passes[4] ?? 0, 0)
  assert.equal(b.left - bad.left, b.cfg.reviewMin)
  const a = step(b, 'try:inspect')
  assert.throws(() => step(a, 'try:inspect'))
  const first = step(bad, 'try:4:' + answer)
  assert.equal(first.practice.passes[4], 1)
  assert.equal(min(first, 'clear'), s.cfg.clearMin)
  const again = run(first, ['clear', 'end'])
  const path = [
    ...study,
    'clear',
    'clear',
    'end',
    'try:4:' + (1 - answer),
    'try:4:' + answer,
    'clear',
    'end',
    'try:4:' + again.practice.active.answer,
  ]
  const master = restore({ ...file, path })
  assert.equal(master.practice.passes[4], 2)
  assert.ok(min(master, 'clear') < s.cfg.clearMin)
  const done = step(master, 'clear')
  assert.equal(done.practice.saved, s.cfg.clearMin - min(master, 'clear'))
  assert.equal(done.field.today, min(master, 'clear') + s.cfg.reviewMin)
  assert.deepEqual(restore({ ...file, path: [...path, 'clear'] }), done)
})
test('older saves do not acquire practice changes on replay', () => {
  const file = save()
  delete file.config.practicalSkills
  file.path = [...study, 'clear', 'end']
  assert.equal(restore(file).practice.active, null)
})

test('a field review remembers the actual soil and never discloses the answer in advance', () => {
  const prompts = []
  for (const soil of [1, 3]) {
    const file = save()
    file.config.soil = soil
    file.path = ['seminar:save', 'seminar:15', 'answer:15:' + seminars[14].correct, 'soil:0', 'end']
    const s = restore(file)
    prompts.push(actions(s).filter((a) => a.id.startsWith('try:')))
    const checked = step(s, 'try:inspect')
    assert.equal(checked.last, drills[15].clues[soil === 1 ? 0 : 1])
    assert.equal(s.left - checked.left, s.cfg.inspectMin)
    assert.equal(step(checked, 'try:15:' + (soil === 1 ? 0 : 1)).practice.passes[15], 1)
  }
  assert.deepEqual(prompts[0], prompts[1])
})
