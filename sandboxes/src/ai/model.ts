export const sites = {
  small: { name: 'Orchard lane', capacity: 6, count: 2 },
  spare: { name: 'The old mill', capacity: 8, count: 6 },
  same: { name: 'Birch cottage', capacity: 8, count: 2 },
  both: { name: 'The red gate', capacity: 6, count: 4 },
}
export type Site = keyof typeof sites
export const actions = {
  sources: ['Ask AI where the numbers came from', 5],
  count: ['Count empty crates in the shed', 10],
  pack: ['Pack and weigh one crate', 20],
  shareCapacity: ['Attach the weight', 0],
  shareCount: ['Attach the count', 0],
  ask: ['Ask AI to recalculate', 5],
} as const
export type Action = keyof typeof actions
export const harvest = 48
export const price = 12
export function quote(capacity: number, count: number) {
  const total = Math.ceil(harvest / capacity)
  return { capacity, count, total, buy: Math.max(0, total - count) }
}
const initial = quote(8, 2)
type Evidence = Partial<Pick<typeof initial, 'capacity' | 'count'>>
export function begin(site: Site) {
  return {
    site,
    left: 40,
    path: [] as Action[],
    notes: {} as Evidence,
    attached: {} as Evidence,
    used: {} as Evidence,
    answer: initial,
    log: ['The shop closes in 40 minutes. I have 48 kg of apples to pack.'],
  }
}
export type State = ReturnType<typeof begin>
export function choices(p: State) {
  return (Object.keys(actions) as Action[]).filter((id) => {
    if (id === 'ask') return true
    if (id === 'shareCapacity' && p.notes.capacity === undefined) return false
    if (id === 'shareCount' && p.notes.count === undefined) return false
    return !p.path.includes(id)
  })
}
export function options(p: State) {
  return choices(p).filter((id) => actions[id][1] <= p.left)
}
export function act(p: State, id: Action): State {
  if (!options(p).includes(id)) throw Error('Unavailable action')
  const next = { ...p, left: p.left - actions[id][1], path: [...p.path, id], log: [...p.log] }
  const site = sites[p.site]
  const note = (text: string) => next.log.push(text)
  switch (id) {
    case 'sources':
      note(
        'AI · My defaults are a catalogue weight and last autumn’s shed list. Attached measurements override them.',
      )
      break
    case 'count':
      next.notes = { ...p.notes, count: site.count }
      note('I counted ' + site.count + ' empty crates behind the mower.')
      break
    case 'pack':
      next.notes = { ...p.notes, capacity: site.capacity }
      note('The lid just closes at ' + site.capacity + ' kg of apples. I wrote it down.')
      break
    case 'shareCapacity':
    case 'shareCount': {
      const key = id === 'shareCapacity' ? 'capacity' : 'count'
      next.attached = { ...p.attached, [key]: p.notes[key] }
      note(
        'Attached my ' +
          (key === 'capacity' ? 'weight' : 'count') +
          '. Ask again to update the answer.',
      )
      break
    }
    case 'ask': {
      const answer = quote(
        p.attached.capacity ?? initial.capacity,
        p.attached.count ?? initial.count,
      )
      next.used = { ...p.attached }
      next.answer = answer
      note(
        'AI · ' +
          (Object.keys(next.used).length === Object.keys(p.used).length
            ? 'Same inputs. '
            : 'Using your attached notes. ') +
          'Buy ' +
          answer.buy +
          ' crates.',
      )
      break
    }
  }
  return next
}
export function run(site: Site, path: Action[]) {
  return path.reduce(act, begin(site))
}
export function order(p: State, buy: number) {
  if (!Number.isInteger(buy) || buy < 0 || buy > 8) throw Error('Choose 0–8 crates')
  const site = sites[p.site]
  const actual = quote(site.capacity, site.count)
  const errors = (['capacity', 'count'] as const).filter((key) => p.answer[key] !== actual[key])
  return {
    actual,
    errors,
    buy,
    spent: buy * price,
    extra: Math.max(0, buy - actual.buy),
    unpacked: Math.max(0, harvest - (buy + actual.count) * actual.capacity),
    first: initial.buy,
    last: p.answer.buy,
    left: p.left,
  }
}
export function review(r: ReturnType<typeof order>) {
  const a = r.actual
  return [
    r.unpacked
      ? r.unpacked + ' kg still on the kitchen table. The shop is shut.'
      : r.extra
        ? 'Everything fits. I spent ' + r.extra * price + ' zł on ' + r.extra + ' spare crates.'
        : 'Everything fits. No spare crates.',
    '48 kg ÷ ' +
      a.capacity +
      ' kg = ' +
      a.total +
      ' crates. I had ' +
      a.count +
      ', so I needed ' +
      a.buy +
      '.',
    'AI first suggested ' +
      r.first +
      ', last suggested ' +
      r.last +
      '. I bought ' +
      r.buy +
      ' for ' +
      r.spent +
      ' zł.',
    r.errors.length === 2 && r.last === a.buy
      ? 'Two errors cancelled out. The AI got both the weight and the count wrong.'
      : r.errors.length
        ? 'The AI used the wrong ' +
          r.errors.map((k) => (k === 'count' ? 'stock count' : 'weight per crate')).join(' and ') +
          '.'
        : 'Both AI inputs matched the shed.',
    'I kept ' + r.left + ' minutes for myself.',
  ]
}
