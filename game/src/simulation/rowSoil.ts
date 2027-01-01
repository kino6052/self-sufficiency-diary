import { weather, type State } from './state.ts'
import { knows } from './backyard.ts'
import type { RowCrop, Strip, RowAdd } from './ogorod.ts'

type Cell = { year: number; crop: RowCrop | null; fertility: number; busy: boolean }
type Areas = Record<RowCrop, number>
export function soilState() {
  return {
    cells: [] as Cell[],
    feedable: 0,
    offset: 0,
    planned: 0,
    repeated: 0,
    residue: 0,
    pile: 0,
    left: 0,
    made: 0,
    used: 0,
  }
}
// The field is a ring of square metres. Crop blocks retain their relative positions
// even if the player sows them in a different order or leaves some ground empty.
export function markRows(s: State, crop: RowCrop, area: number, areas: Areas, year: number) {
  const p = s.plot,
    q = p.soil
  if (!s.cfg.soilCycles) return { start: 0, quality: 1 }
  const extra = areas.potato + areas.bean + areas.sunflower - q.cells.length
  // A larger map keeps the soil history of every previously worked square metre.
  for (let i = 0; i < extra; i++) q.cells.push({ year: 0, crop: null, fertility: 100, busy: false })
  const base = crop === 'potato' ? 0 : crop === 'bean' ? areas.potato : areas.potato + areas.bean
  const start = (base + p.sown[crop] + q.offset) % q.cells.length
  let quality = 0
  for (let i = 0; i < area; i++) {
    const b = q.cells[(start + i) % q.cells.length]
    const repeat = b.year === year - 1 && b.crop === crop
    if (repeat) q.repeated++
    quality += b.fertility - (repeat ? 6 : 0)
    b.year = year
    b.crop = crop
    if (b.fertility <= 90) q.feedable--
    b.busy = true
  }
  return { start, quality: quality / (100 * area) }
}
export function finishRows(s: State, b: Strip, collected: boolean, days: number) {
  if (!s.cfg.soilCycles) return
  const q = s.plot.soil
  for (let i = 0; i < b.area; i++) {
    const cell = q.cells[(b.start + i) % q.cells.length]
    cell.busy = false
    cell.fertility = Math.max(40, cell.fertility - { bean: 3, potato: 12, sunflower: 10 }[b.crop])
    if (cell.fertility <= 90) q.feedable++
  }
  if (collected) q.residue += Math.floor((b.area * b.growth) / days)
}
export function maturePile(s: State, w: ReturnType<typeof weather>, events: string[]) {
  const q = s.plot.soil
  if (q.residue && w.month === 3 && w.day === 1) {
    events.push('The loose residues broke down before I could pile them.')
    q.residue = 0
  }
  if (q.left && w.temp >= 5 && --q.left === 0) {
    s.compost += q.pile
    q.made += q.pile
    events.push('Row residues yielded ' + q.pile + ' compost batches.')
    q.pile = 0
  }
}
export function soilActions(s: State, areas: Areas, add: RowAdd) {
  const c = s.cfg,
    p = s.plot,
    q = p.soil,
    w = weather(s)
  if (!q.cells.length) return
  if (w.window && p.year !== w.year && q.planned !== w.year) {
    add('plot:rotate', 'Move crop blocks on the row map', knows(s, 6) ? 10 : 25, () => {
      q.offset = (q.offset + areas.potato + areas.sunflower) % q.cells.length
      q.planned = w.year
      return 'I moved the rows. Beans still occupy most of this field, so some will follow beans.'
    })
  }
  const batches = Math.min(8, Math.floor(q.residue / c.residueArea))
  if (batches && !q.left)
    add('plot:pile', 'Compost row residues · ' + batches + ' batches', 15 + 5 * batches, () => {
      q.residue -= batches * c.residueArea
      q.pile = batches
      q.left = c.compostDays
      return 'I piled the crop residues. They need ' + q.left + ' mild days.'
    })
  if (q.feedable > 0) {
    add(
      'plot:feed',
      'Spread one batch on the poorest open ground',
      25,
      () => {
        const weak = q.cells
          .filter((b) => !b.busy && b.fertility <= 90)
          .sort((a, b) => a.fertility - b.fertility)
          .slice(0, c.feedArea)
        for (const b of weak) {
          b.fertility = Math.min(100, b.fertility + 16)
          if (b.fertility > 90) q.feedable--
        }
        s.compost--
        q.used++
        return (
          'I fed ' +
          weak.length +
          ' m² of open ground. ' +
          s.compost +
          ' batches left for the garden.'
        )
      },
      !s.compost && 'Need finished compost',
    )
  }
}
export function tendSoil(s: State, attempt: (id: string, why?: string) => boolean) {
  const c = s.cfg,
    p = s.plot,
    q = p.soil,
    w = weather(s)
  if (!c.soilCycles || !c.soilCare || !q.cells.length) return
  if (w.window && p.year !== w.year && q.planned !== w.year)
    attempt('plot:rotate', 'I checked last year’s map.')
  if (!q.left && q.residue >= c.residueArea && (q.residue >= 8 * c.residueArea || !p.strips.length))
    attempt('plot:pile', 'I kept the residues.')
  if (
    !p.strips.length &&
    !w.window &&
    w.temp >= 5 &&
    s.compost > c.plotLimit &&
    s.left > 120 &&
    q.feedable > 0
  )
    attempt('plot:feed', 'I saved compost for the beds.')
}
export function soilLines(s: State) {
  const p = s.plot,
    q = p.soil,
    c = s.cfg
  const mean = q.cells.length
    ? Math.round(q.cells.reduce((n, b) => n + b.fertility, 0) / q.cells.length)
    : 100
  return [
    'Row fertility · ' +
      mean +
      '/100 · ' +
      q.cells.filter((b) => b.fertility <= 90).length +
      ' m² low',
    (p.year || 'First season') + ' · ' + q.repeated + ' m² repeated the previous crop',
    'Compost · ' +
      s.compost +
      ' ready · ' +
      q.made +
      ' made from rows · ' +
      q.used +
      ' spread on rows',
    (q.left
      ? q.pile +
        ' batches need ' +
        q.left +
        (q.left === 1 ? ' more mild day. ' : ' more mild days. ')
      : '') +
      q.residue +
      ' m² of residues saved · ' +
      c.residueArea +
      ' per batch.',
    q.repeated
      ? 'Beans need most of the field. Moving the blocks can only prevent some repeats.'
      : 'Move blocks before spring sowing to avoid repeats.',
    'Use finished compost on low ground after harvest. Beds and open rows share the supply.',
  ]
}
