// Offline learning state. All files, lessons and consultations exist inside the simulation.
export const topics = ['heat', 'stock'] as const
export type Topic = (typeof topics)[number]
export const lessons = {
  heat: {
    title: 'Where did the heat go?',
    text: 'Two similar cottages used different amounts of fuel. The presenter lined up old heating records by weather, then compared use per cold period. I can repeat that comparison with the folder in the hall.',
  },
  stock: {
    title: 'Counting the back row',
    text: 'The camera went round the back of a neat stack. Empty space behind the front row made the count wrong. I can compare the inventory sheet with the usable bundles in my shed.',
  },
}
// A note older than this is shown as unreliable until the player records it again.
export const noteDays = 30
export type Note = { topic: Topic; value: number; verified: boolean; day: number }
export type Desk = {
  syllabus: boolean
  saved: Topic[]
  watched: Topic[]
  notes: Note[]
  index: Topic[]
  model: 'absent' | 'downloaded' | 'ready' | 'maintenance'
  backup: boolean
}
export function emptyDesk(): Desk {
  return {
    syllabus: false,
    saved: [],
    watched: [],
    notes: [],
    index: [],
    model: 'absent',
    backup: false,
  }
}
export type Access = { network: boolean; power: boolean }
export function maintenanceDue(day: number) {
  return day % 30 === 29
}
export function noteAge(note: Note, day: number) {
  return day - note.day
}
export function staleNote(note: Note, day: number) {
  return noteAge(note, day) > noteDays
}
export function deskReason(d: Desk, a: Access, day: number) {
  if (!a.power) return 'No laptop power for one study session.'
  if (d.model === 'maintenance') return 'The local model failed its monthly check.'
  if (d.model !== 'ready' && !a.network)
    return 'Offline with no tested local model. Cached lessons and the guide still open.'
  if (maintenanceDue(day) && d.model === 'ready')
    return d.backup
      ? 'The monthly model check is due tonight; a saved copy exists.'
      : 'The monthly model check is due tonight; no saved copy exists.'
  return ''
}
export const course = {
  syllabus: ['Download the winter syllabus', 20],
  saveHeat: ['Cache the heating video', 25],
  saveStock: ['Cache the inventory video', 25],
  watchHeat: ['Watch “Where did the heat go?”', 45],
  watchStock: ['Watch “Counting the back row”', 45],
  download: ['Download a local language model', 60],
  test: ['Test the model offline', 30],
  backup: ['Save a working model snapshot', 20],
  restore: ['Restore the model snapshot', 15],
  repair: ['Rebuild the local model files', 60],
  verify: ['Cross-check my field notes', 25],
  index: ['Rebuild the knowledge index', 20],
} as const
export type Study = keyof typeof course
export function studyChoices(d: Desk, a: Access): Study[] {
  if (!a.power) return []
  const ids: Study[] = []
  if (a.network && !d.syllabus) ids.push('syllabus')
  if (a.network && d.model === 'absent') ids.push('download')
  if (d.model === 'downloaded') ids.push('test')
  if (d.model === 'ready' && !d.backup) ids.push('backup')
  if (d.model === 'maintenance') {
    if (d.backup) ids.push('restore')
    ids.push('repair')
  }
  for (const topic of topics) {
    if (d.watched.includes(topic)) continue
    if (d.syllabus && a.network && !d.saved.includes(topic))
      ids.push(topic === 'heat' ? 'saveHeat' : 'saveStock')
    if (a.network || d.saved.includes(topic))
      ids.push(topic === 'heat' ? 'watchHeat' : 'watchStock')
  }
  if (d.notes.some((n) => !n.verified)) ids.push('verify')
  if (d.notes.some((n) => n.verified && !d.index.includes(n.topic))) ids.push('index')
  return ids
}
export function study(d: Desk, id: Study): [Desk, string] {
  switch (id) {
    case 'syllabus':
      return [
        { ...d, syllabus: true },
        'I saved the course outline. Watch a lesson, try its check at home, compare with the original record, then index the note. I can now save the videos for offline study.',
      ]
    case 'saveHeat':
    case 'saveStock': {
      const t = id === 'saveHeat' ? 'heat' : 'stock'
      return [
        { ...d, saved: [...d.saved, t] },
        'Saved “' + lessons[t].title + '” for a night without reception.',
      ]
    }
    case 'watchHeat':
    case 'watchStock': {
      const t = id === 'watchHeat' ? 'heat' : 'stock'
      return [{ ...d, watched: [...d.watched, t] }, lessons[t].text]
    }
    case 'download':
      return [
        { ...d, model: 'downloaded' },
        'The model files are here. I still need to try a question with the connection off.',
      ]
    case 'test':
      return [
        { ...d, model: 'ready' },
        'I disconnected the modem. The laptop answered my test question offline. It can search my indexed notes.',
      ]
    case 'backup':
      return [
        { ...d, backup: true },
        'I saved the working installation separately from the notebook.',
      ]
    case 'restore':
      return [{ ...d, model: 'ready' }, 'The saved version runs again. My notes were still there.']
    case 'repair':
      return [
        { ...d, model: 'ready' },
        'I rebuilt the runtime from the downloaded files and checked a sample answer. There went an hour.',
      ]
    case 'verify':
      return [
        { ...d, notes: d.notes.map((n) => ({ ...n, verified: true })) },
        'I compared my numbers with the source records. They agree. My assistant still needs a fresh index.',
      ]
    case 'index':
      return [
        { ...d, index: d.notes.filter((n) => n.verified).map((n) => n.topic) },
        'I rebuilt the search index with the verified notes. The next consultation can cite them.',
      ]
  }
}
export function record(d: Desk, topic: Topic, value: number, day = 0): Desk {
  return {
    ...d,
    notes: [...d.notes.filter((n) => n.topic !== topic), { topic, value, verified: false, day }],
    index: d.index.filter((t) => t !== topic),
  }
}
export function channel(d: Desk, a: Access) {
  if (!a.power) return 'unavailable'
  if (d.model === 'ready') return 'local'
  return a.network ? 'online' : 'unavailable'
}
