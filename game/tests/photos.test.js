import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fresh, restore } from '../src/simulation/saves.ts'
import { arrival } from '../src/simulation/arrival.ts'
import { run } from '../src/simulation/engine.ts'
const photos = (s) => s.log.flatMap((e) => e.photos ?? [])
test('each completed day survives reader compression and replay as one historical snapshot', () => {
  const save = fresh('home', 'Lublin-18', arrival)
  save.path = Array(25).fill('book:goal')
  const s = restore(save)
  const frames = photos(s)
  assert.deepEqual(
    frames.map((f) => f.day),
    Array.from({ length: s.day }, (_, i) => i),
  )
  assert.equal(frames[0].tray, 1)
  assert.ok(frames.some((f) => f.cut))
  assert.deepEqual(
    frames,
    photos(run(restore({ ...save, path: [] }), Array(s.day).fill('book:goalDay'))),
  )
  assert.deepEqual(frames, photos(restore(save)))
})
test('manual days capture the property before the calendar rolls over', () => {
  const save = fresh('home', 'hill', { well: false })
  const s = run(restore(save), ['end', 'end'])
  assert.deepEqual(
    photos(s).map((f) => [f.day, f.well]),
    [
      [0, false],
      [1, false],
    ],
  )
})

test('reader photographs the pantry project and indoor life as they happen', () => {
  const s = run(restore(fresh('home', 'Lublin-18', arrival)), Array(14).fill('book:goal'))
  const frames = photos(s)
  assert.deepEqual(
    frames.slice(4, 7).map((f) => f.subject),
    ['plan', 'boards', 'rack'],
  )
  assert.ok(frames.filter((f) => f.subject === 'land').length >= 4)
  assert.ok(frames[5].boards > 0)
  assert.ok(!frames[5].shed && frames[6].shed)
  assert.match(s.log.find((e) => e.photos?.[0].day === 6).text, /pantry rack/i)
  for (const subject of ['guard', 'study', 'laundry', 'read'])
    assert.ok(
      frames.some((f) => f.subject === subject),
      subject,
    )
})
test('hand-built racks show the actual progress and only become usable on completion', () => {
  const s = restore(fresh('home', 'Lublin-18', {}))
  s.drill = true
  s.boards = s.cfg.storeBoards
  const done = run(s, ['store:frame', 'end', 'store:work', 'end', 'store:work', 'end'])
  assert.deepEqual(
    photos(done).map((f) => [f.subject, f.progress]),
    [
      ['frame', 0],
      ['frame', 0.5],
      ['rack', 1],
    ],
  )
})
