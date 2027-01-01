import { test } from 'node:test'
import assert from 'node:assert/strict'
import { begin } from '../src/simulation/state.ts'
import { step } from '../src/simulation/engine.ts'
import {
  audits,
  guideIssues,
  lessonById,
  nextObservation,
  searchGuide,
  sourceLink,
} from '../../shared/guide/audit.ts'
import { lessons } from '../../shared/guide/content.ts'

const start = (options = {}) =>
  begin('home', 'Lublin-18', {
    upkeep: true,
    well: true,
    minutes: 900,
    cash: 10000,
    rainChance: 0,
    signalLoss: 0,
    outage: 0,
    cell: true,
    wellCase: 1,
    testDays: 1,
    water: 120,
    ...options,
  })
const topics = ['soil', 'water', 'heat', 'storage', 'tools']

test('topic IDs are stable and audited, with no dangling references', () => {
  assert.equal(new Set(lessons.map((l) => l.id)).size, lessons.length)
  assert.deepEqual(guideIssues(), [])
  for (const id of topics) {
    const lesson = lessonById(id)
    const audit = audits[id]
    assert.ok(lesson && audit)
    assert.equal(lesson.id, id)
    assert.ok(lesson.pages.length)
    assert.ok(audit.observed && audit.regional && audit.assumption)
    assert.equal(nextObservation(id), audit.nextObservation)
    assert.match(audit.bookStatus, /outside the repository/)
    assert.match(audit.seminarStatus, /outside the repository/)
  }
})

test('empty search returns the guide, topic IDs find entries, and answers stay hidden', () => {
  assert.equal(searchGuide('', lessons).length, lessons.length)
  assert.ok(searchGuide('soil').some((l) => l.id === 'soil'))
  assert.ok(searchGuide('tools').some((l) => l.id === 'tools'))
  assert.deepEqual(searchGuide('nickname alone'), [])
  assert.deepEqual(searchGuide('A stable plot ID linked to the sampling record'), [])
  assert.equal(sourceLink('not-a-source'), null)
  const broken = [{ ...lessonById('soil'), refs: ['not-a-source'] }]
  assert.match(guideIssues(broken)[0], /missing reference not-a-source/)
})

test('search does not depend on the resident or crop names in the world', () => {
  const s = start()
  const before = searchGuide('water').map((l) => l.id)
  s.world.settings.neighbour = 'Renamed resident'
  s.world.settings.grower = 'Renamed grower'
  s.world.settings.crop = 'Renamed crop'
  assert.deepEqual(searchGuide('water').map((l) => l.id), before)
  assert.deepEqual(searchGuide('Renamed resident'), [])
  assert.deepEqual(searchGuide('Renamed crop'), [])
})

test('a daily entry traces to a reference, a changed action and a retrospective', () => {
  const asked = step(start(), 'advice')
  assert.equal(asked.reference, 'water')
  assert.equal(lessonById(asked.reference).id, 'water')
  assert.equal(audits.water.nextObservation, nextObservation('water'))
  const reading = step(asked, 'learn:water')
  assert.equal(reading.guide.entry, 'water')
  assert.ok(reading.read.includes('water'))
  const consultation = reading.consultations.at(-1)
  assert.equal(consultation.next, 'well:test')
  const tested = step(reading, 'well:test')
  const nextDay = step(tested, 'end')
  const later = step(nextDay, 'advice')
  assert.ok(later.consultations.at(-1).changed.length)
  assert.equal(later.reference, 'water')
  const retrospective = step(later, 'status:education').last
  assert.match(retrospective, /Last assistant answer/)
  assert.match(retrospective, /Changed since the earlier answer/)
})
