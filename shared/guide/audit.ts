import { lessons, sources, type Lesson } from './content.ts'

// What a learner can check. The supplied book and seminar files are outside the
// repository; page and file numbers are references, not independently checked text.
export type GuideAudit = {
  observed: string
  regional: string
  assumption: string
  nextObservation: string
  bookStatus: string
  seminarStatus: string
}
const bookStatus =
  'The supplied book is outside the repository; page numbers were not checked against the edition.'
const seminarStatus =
  'Seminar handouts are outside the repository; stable file numbers are recorded in simulation/seminars.ts.'
export const audits: Record<string, GuideAudit> = {
  soil: {
    observed: 'A laboratory result describes the material sampled at a stated depth and place.',
    regional:
      'In eastern Poland the Lublin agricultural chemistry station can advise on sample depth and packaging. Confirm current practice with the laboratory.',
    assumption: 'Soil classes, sample cost and the 20-minute reading time are game coefficients.',
    nextObservation:
      'Take two labelled sub-samples from the old vegetable patch and imported fill; record date, depth and place.',
    bookStatus,
    seminarStatus,
  },
  water: {
    observed: 'Flow and pressure do not establish that water is safe to drink; a laboratory result applies to the sample submitted.',
    regional:
      'The Lublin sanitary station tests water. Ask the laboratory which test and sampling container apply to the well.',
    assumption: 'Inspection, reading, lab wait and treatment costs are game estimates.',
    nextObservation:
      'Record the pump pressure before and after one draw and note whether the pressure tank refills while the pump is off.',
    bookStatus,
    seminarStatus,
  },
  heat: {
    observed: 'Fuel stock and heated space measure different things; compare records over the same cold period.',
    regional:
      'A local assessor is the right check for building heat loss and equipment sizing.',
    assumption: 'Heat demand per cold night and the fuel-bundle unit are game coefficients.',
    nextObservation:
      'Count usable fuel before a cold week, record the rooms heated, then count what remains.',
    bookStatus,
    seminarStatus,
  },
  storage: {
    observed: 'Incoming weight, usable stock and withdrawals are separate records; unexplained differences are losses.',
    regional:
      'Crop storage temperature and humidity requirements vary. Check local extension advice for the crop and space.',
    assumption: 'Shelf life, spoilage curves and pantry capacity are game coefficients.',
    nextObservation:
      'Weigh one stored lot, write its date and place, and weigh it again after a month alongside withdrawals.',
    bookStatus,
    seminarStatus,
  },
  tools: {
    observed: 'The cash paid and hours committed differ between borrowing, renting and owning a suitable tool.',
    regional:
      'Local rental, lending and qualified-help options must be checked for the particular tool and job.',
    assumption: 'Rental, purchase, transport and maintenance prices are game estimates.',
    nextObservation:
      'Compare one job using a borrowed tool with its cash cost and the hours spent collecting, returning and helping.',
    bookStatus,
    seminarStatus,
  },
}

export function lessonById(id: string, list: Lesson[] = lessons) {
  return list.find((l) => l.id === id)
}
export function sourceLink(key: string) {
  const source = sources[key as keyof typeof sources]
  return source ? source[1] : null
}
export function nextObservation(id: string) {
  return audits[id]?.nextObservation ?? ''
}
// Search shown content only. Correct answers and explanations are excluded.
export type SearchableLesson = {
  id: string
  title: string
  need: string
  system: string
  intro: string
  steps: string[]
  pages: number[]
  project?: string
  example?: string
  task?: string
}
export function searchGuide<T extends SearchableLesson>(
  query: string,
  list: readonly T[] = lessons as unknown as readonly T[],
  extra: Record<string, string> = {},
): T[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...list]
  return list.filter((l) =>
    [
      l.id,
      l.title,
      l.need,
      l.system,
      l.project,
      l.intro,
      l.steps.join(' '),
      l.example,
      l.task,
      l.pages.join(' '),
      extra[l.id] ?? '',
    ]
      .join(' ')
      .toLowerCase()
      .includes(q),
  )
}

export function guideIssues(list: Lesson[] = lessons) {
  const ids = new Set(list.map((l) => l.id))
  const issues: string[] = []
  const seen = new Set<string>()
  for (const l of list) {
    if (seen.has(l.id)) issues.push(l.id + ': duplicate topic id')
    seen.add(l.id)
    for (const key of l.refs)
      if (!Object.hasOwn(sources, key)) issues.push(l.id + ': missing reference ' + key)
    for (const key of [...l.related, ...l.requires])
      if (!ids.has(key)) issues.push(l.id + ': missing topic ' + key)
  }
  return issues
}
