import { prompts, games, lessons, paths, type Lesson } from './content.ts'

export const facets = ['need', 'system', 'project'] as const
export type Facet = (typeof facets)[number]
export const facetNames = { need: 'Human needs', system: 'Systems', project: 'Projects' }
const normalize = (s: string) =>
  s
    .toLowerCase()
    .replaceAll('ł', 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
export function search(query: string, facet?: Facet, label?: string) {
  const words = normalize(query).trim().split(/\s+/)
  return lessons.filter((l) => {
    if (facet && label && l[facet] !== label) return false
    const text = normalize(
      [
        l.title,
        l.need,
        l.system,
        l.project,
        l.game,
        games[l.game],
        prompts[l.id],
        l.intro,
        ...l.steps,
        l.example,
        l.task,
        l.question,
        ...l.pages,
      ].join(' '),
    )
    return words.every((w) => text.includes(w))
  })
}
export function answered(l: Lesson, i: number) {
  return i === l.correct
}
export const tools = {
  usage: {
    fields: ['Opening kg', 'In kg', 'Left kg', 'Given kg', 'Waste kg'],
    defaults: [2, 8, 2, 1, 1],
    unit: 'kg eaten',
  },
  bed: {
    fields: ['Length cm', 'Width cm', 'Wall cm', 'Depth cm'],
    defaults: [120, 60, 2.5, 15],
    unit: 'litres',
  },
  yield: { fields: ['Target kg', 'Usable kg/m²'], defaults: [36, 2], unit: 'm² planted' },
  power: { fields: ['Average W', 'Hours'], defaults: [35, 3], unit: 'Wh used' },
  cash: {
    fields: ['Opening zł', 'Received zł', 'Due zł'],
    defaults: [320, 0, 410],
    unit: 'zł after bills',
  },
}
export type Tool = keyof typeof tools
export function calculate(id: Tool, values: number[]) {
  if (values.length !== tools[id].fields.length || values.some((v) => !Number.isFinite(v) || v < 0))
    return null
  const [a, b, c, d, e] = values
  switch (id) {
    case 'usage':
      return a + b >= c + d + e ? a + b - c - d - e : null
    case 'bed':
      return a > 2 * c && b > 2 * c && d > 0 ? ((a - 2 * c) * (b - 2 * c) * d) / 1000 : null
    case 'yield':
      return b ? a / b : null
    case 'power':
      return a * b
    case 'cash':
      return a + b - c
  }
}
export function lesson(id: string) {
  const result = lessons.find((l) => l.id === id)
  if (!result) throw Error('Missing lesson ' + id)
  return result
}
export function validate() {
  for (const topic of Object.values(topics)) topic.entries.forEach(lesson)
  for (const l of lessons) if (!routesFor(l.id).length) throw Error('Unplaced lesson ' + l.id)
  if (new Set(lessons.map((l) => l.id)).size !== lessons.length) throw Error('Duplicate lesson')
  const inPath = new Set(Object.values(paths).flat())
  for (const id of inPath) lesson(id)
  function visit(id: string, trail: string[]) {
    if (trail.includes(id)) throw Error('Prerequisite cycle ' + id)
    for (const next of lesson(id).requires) visit(next, [...trail, id])
  }
  for (const l of lessons) {
    visit(l.id, [])
    l.related.forEach(lesson)
    if (
      !prompts[l.id] ||
      !inPath.has(l.id) ||
      l.pages.some((p) => p < 1 || p > 266) ||
      !l.answers[l.correct]
    )
      throw Error('Invalid record ' + l.id)
  }
}

// Topic classification and entry placement are independent of study sequence and book order.
export const topics: Record<string, { name: string; parents: string[]; entries: string[] }> = {
  root: { name: 'Life on the land', parents: [], entries: [] },
  place: { name: 'Land and buildings', parents: ['root'], entries: [] },
  garden: { name: 'Garden and crops', parents: ['root'], entries: [] },
  household: { name: 'Household supplies', parents: ['root'], entries: [] },
  skills: { name: 'Knowledge and decisions', parents: ['root'], entries: [] },
  site: { name: 'Site assessment', parents: ['place', 'garden'], entries: ['survey', 'soil'] },
  structures: { name: 'Beds and layout', parents: ['place', 'garden'], entries: ['bed', 'square'] },
  plants: { name: 'Plant care', parents: ['garden'], entries: ['wilt', 'seed', 'potato'] },
  pantry: {
    name: 'Harvest and storage',
    parents: ['garden', 'household'],
    entries: ['usage', 'yield', 'storage', 'gap'],
  },
  utilities: {
    name: 'Water and energy',
    parents: ['place', 'household'],
    entries: ['water', 'power', 'heat'],
  },
  budget: {
    name: 'Time and money',
    parents: ['household', 'skills'],
    entries: ['priority', 'cash'],
  },
  study: {
    name: 'Self-directed study',
    parents: ['skills'],
    entries: ['question', 'evidence', 'power'],
  },
}
export function routesFor(entry: string) {
  function up(id: string, trail: string[]): string[][] {
    if (!topics[id] || trail.includes(id)) throw Error('Invalid topic ancestry ' + id)
    if (id === 'root') return [[id, ...trail]]
    return topics[id].parents.flatMap((p) => up(p, [id, ...trail]))
  }
  return Object.keys(topics)
    .filter((id) => topics[id].entries.includes(entry))
    .flatMap((id) => up(id, []))
}
