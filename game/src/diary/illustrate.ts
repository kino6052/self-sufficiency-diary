import type { Entry } from '../simulation/state.ts'
const subjects: [string, RegExp][] = [
  ['🧾', /\b(monthly bill|bills paid|overdue|receipts?)\b/i],
  [
    '🔨',
    /\b(built|building|shed|hammer|boards|roof|insulation|fence|construction|store is finished|worked on the store|building the store)\b/i,
  ],
  ['🔧', /\b(repaired|fixed|wrench|valve|connector|broke down|spare part)\b/i],
  ['🧺', /\b(picked|harvested|harvest|pantry|groceries|jars)\b/i],
  [
    '🌱',
    /\b(sowed|sown|sowing|planted|planting|leaves|sprouts|microgreens|seeds?|seedlings?|weeding|sprouting|shoots|potatoes|carrots?|beans?|tomatoes|food I grew|new growth|soil|mulch|compost|watering)\b/i,
  ],

  ['💧', /\b(water|from the well|well supplied|drinking supply|pump|tank)\b/i],
  ['📚', /\b(studied|gardening course|lesson|syllabus|chapter|backyard · p)\b/i],
  ['🔥', /\b(firewood|woodpile|stove|heater)\b/i],
  ['⚡', /\b(voltage|power cut|battery|grid)\b/i],
  ['🌙', /\b(sleep|bedtime|switched off|quiet evening|film|novel)\b/i],
]
export function illustrate(entry: Pick<Entry, 'kind' | 'text'>) {
  if (!['chapter', 'action', 'event', 'morning'].includes(entry.kind)) return entry.text
  return entry.text
    .split('\n')
    .map((line) => {
      const mark = subjects.find(([, pattern]) => pattern.test(line))?.[0]
      return mark ? mark + ' ' + line : line
    })
    .join('\n')
}
