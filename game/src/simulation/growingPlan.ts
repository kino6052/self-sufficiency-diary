import { utilityNeed, waterShort } from './reserves.ts'
import { land, plotLines, tendRows } from './ogorod.ts'
import { knows } from './backyard.ts'
import { kitReport } from './gardenTech.ts'
import { mealStock, drying, portions, ration } from './provisions.ts'
import { stock, weather, type State, type Settings } from './state.ts'
import { cashReserve } from './variety.ts'
import { foodGoal, gardenLock } from './returns.ts'

export const largeGarden: Settings = {
  restFirst: false,
  annualGarden: true,
  plotLimit: 96,
  minutes: 600,
  storage: 600,
  compost: 192,
  soil: 2,
  tank: 600,
  pumpL: 400,
  pumpWh: 800,
  solar: 12000,
  capacity: 24000,
  grid: false,
  charge: 0,
  dryBatch: 8,
}
export const balancedGarden: Settings = { ...largeGarden, restFirst: true, plotLimit: 60 }
export const ogorodPlan: Settings = { ...balancedGarden, ogorod: true, plotLimit: 120 }
export function compactGarden(people: number): Settings {
  return { ...ogorodPlan, people, plotLimit: 16 * people, rowsM2: 510 }
}
// Planning estimates in kg per bed. The field model determines actual yields.
const harvest = { bean: 2, sunflower: 3, carrot: 18, potato: 22 }
type Staple = keyof typeof harvest
const staples = Object.keys(harvest) as Staple[]
export function growingPlan(s: State) {
  const weeks = Math.ceil((365 * s.cfg.people) / portions)
  const bedPlan =
    s.plot.trial > s.cfg.trialArea
      ? { carrot: 9, sunflower: 3, bean: 0, potato: 0 }
      : { carrot: 8, sunflower: 12, bean: 0, potato: 0 }
  const rows = staples.map((crop) => {
    const kg = weeks * ration[crop]
    const beds = s.cfg.ogorod
      ? bedPlan[crop] * s.cfg.people
      : Math.ceil((kg * 1.12) / harvest[crop])
    return { crop, kg, beds, planted: s.beds.filter((b) => b.crop === crop).length }
  })
  return { rows, total: rows.reduce((n, r) => n + r.beds, 0) }
}

export function workGarden(s: State, attempt: (id: string, reason?: string) => boolean) {
  const c = s.cfg,
    w = weather(s),
    { rows, total } = growingPlan(s)
  const pace = s.plot.trial ? Math.max(s.beds.length, c.bedCount + 2 * s.years.length) : total
  const limit = Math.min(total, c.plotLimit, gardenLock(s) ? s.beds.length : pace)
  if (c.ogorod) tendRows(s, attempt)
  const growing = s.beds.some((b) => b.crop)
  if (!s.shed) {
    if (s.order >= 0) attempt('door') || attempt('collect')
    else if (s.boards < c.storeBoards) attempt('order', 'I sketched a pantry rack for the harvest.')
    else if (s.left >= c.storeFrameMin + c.storeHandMin + 50) {
      if (!s.drill) attempt('borrow')
      if (s.drill && attempt('build', 'I used the borrowed drill.')) attempt('return')
    }
  }
  // While the beds are empty, put money aside for the next sowing window.
  if (s.cash < cashReserve(s) + limit * 35 && !growing)
    attempt('work', 'I put aside money for planting stock.')
  if (s.beds.length < limit) attempt('expand', 'I marked out another bed for next spring.')
  if (!s.batch && s.scraps >= 7) attempt('compost')
  if (!growing || !w.window) {
    const i = s.beds.findIndex((b) => !b.checked)
    if (i >= 0) attempt('soil:' + i)
    const k = s.beds.findIndex((b) => !b.crop && b.organic < 2)
    if (k >= 0 && s.compost) attempt('amend:' + k)
    if (s.beds.some((b) => !b.crop && !b.cleared) && s.left > c.clearMin + 100)
      attempt('clear', 'I cleared a bed before planting season.')
  }
  // Spread planting across the days still available. Fill the least complete crop first.
  if (w.window && s.beds.length >= limit) {
    const daysLeft = w.month === 3 ? 30 - w.day + 1 + c.plantingEnd : c.plantingEnd - w.day + 1
    const empty = s.beds.filter((b) => b.cleared && !b.crop).length
    const spread =
      c.ogorod && c.gardenHours > 0
        ? Math.max(
            0,
            Math.ceil((limit * (15 + c.plantingEnd - daysLeft)) / (14 + c.plantingEnd)) -
              (s.beds.length - empty),
          )
        : empty
    for (let i = 0; i < Math.min(spread, Math.ceil(empty / daysLeft)); i++) {
      const next = rows
        .filter((r) => r.planted < r.beds)
        .sort((a, b) => a.planted / a.beds - b.planted / b.beds)[0]
      if (!next) break
      if (!s.seeds[next.crop] && !attempt('seed:' + next.crop)) break
      let rotated = false
      if (knows(s, 6)) {
        const same = (prev: string) =>
          prev === next.crop || (prev === 'tomato' && next.crop === 'potato')
        const current = s.beds[s.selected]
        const first =
          current.cleared && !current.crop ? current : s.beds.find((b) => b.cleared && !b.crop)
        if (first && same(first.previous)) {
          const other = s.beds.findIndex((b) => b.cleared && !b.crop && !same(b.previous))
          if (other >= 0) rotated = attempt('select:' + other, 'I checked last year’s bed map.')
        }
      }
      let seeded = false
      if (next.crop === 'bean' && s.tech.rows && w.rain < 3) {
        if (s.tech.checkedLot !== s.seedLots.bean) attempt('tech:test')
        const before = s.tech.sown
        if (s.tech.checkedLot === s.seedLots.bean)
          attempt('tech:sow', 'I checked the spacing first.')
        seeded = s.tech.sown > before
      }
      if (!seeded && !attempt('plant:' + next.crop, 'I planted for the weekly menu.')) break
      if (rotated) s.course.rotated++
      next.planted++
    }
  }
  for (const [i, b] of s.beds.entries()) {
    if (!b.ready || s.left < 135) continue
    if (
      c.backyard &&
      s.read.includes('seedlog') &&
      b.crop === 'bean' &&
      !s.seeds.bean &&
      s.beds.every((row) => row.crop || !row.cleared) &&
      attempt('keep:' + i, 'I kept a labelled bean lot for next spring.')
    )
      continue
    attempt('lift:' + i, 'I brought in another crop.')
  }
  if (s.shed && (!w.rain || !c.solar) && drying(s).kg)
    attempt('dry', 'I set aside time to protect the harvest.')
  if (!s.portions && mealStock(s).weeks) attempt('portion', 'I have enough of all four crops.')
  if (c.well && s.pump <= Math.min(3, c.wear - 1)) {
    if (!s.parts) attempt('part')
    if (s.pump) attempt('maintain')
  }
  if (!w.rain) {
    while (s.left >= 60 && s.beds.some((b) => b.crop && !b.ready && !b.wet)) {
      if (s.water < c.bedWater + utilityNeed(s) && !attempt('pump')) break
      if (s.tech.runs === 0) attempt('tech:flush', 'The drip filter was due.')
      if (s.water < c.bedWater + utilityNeed(s)) break
      if (s.tech.runs > 0 && attempt('tech:run')) continue
      if (!attempt('irrigate')) break
    }
  }
}

export function gardenReport(s: State) {
  const { rows, total } = growingPlan(s)
  const { weeks, missing } = mealStock(s)
  const limit = limitingFactor(s)
  const evidence = yieldLines(s)
  if (s.cfg.ogorod)
    return [
      limit.line,
      ...plotLines(s),
      ...evidence,
      ...(s.cfg.gardenHours
        ? [
            'Aim for ' +
              s.cfg.gardenHours +
              ' h/week. I’ll spread planting and fit drip lines (' +
              s.cfg.dripPrice +
              ' zł). Harvest deadlines come first.',
          ]
        : []),
      s.beds.length + ' of ' + s.cfg.plotLimit + ' beds marked for carrots and sunflower kernels.',
      'Aim · ' + foodGoal(s) + '% food coverage. Buy the shortfall.',
      'Rain-fed rows · plant in spring, hoe after three weeks, harvest each section once.',
    ]
  return [
    limit.line,
    ...kitReport(s),
    ...evidence,
    ...(s.cfg.restFirst && s.cfg.plotLimit < total
      ? [
          'I’ll limit the garden to ' +
            s.cfg.plotLimit +
            (s.cfg.shop
              ? ' beds and buy the shortfall.'
              : ' beds. I need a backup for any shortfall.'),
        ]
      : []),
    'For one year · ' +
      total +
      ' beds estimated, ' +
      s.beds.length +
      ' marked, ' +
      s.cfg.plotLimit +
      ' allowed',
    ...rows.map((r) => r.crop + ' · ' + r.kg + ' kg for a full year · ' + r.beds + ' beds'),
    'Assumes 12% extra for losses. Yields depend on soil and weather.',
    'On hand · ' + (s.portions + weeks * portions) + ' portions before further spoilage',
    'Per batch · 3 kg carrots, 2 kg beans, 1 kg potatoes and 1 kg kernels.',
    ...(missing.length ? ['Still needed · ' + missing.join(', ')] : []),
    'Drying needs a pantry rack, power, time and cash.',
  ]
}

const round = (n: number) => Math.round(n * 10) / 10
export type YieldEvidence = {
  crop: Staple
  observations: number
  beds: number
  kg: number
  stored: number
  area: number
  kgPerBed: number | null
  kgPerM2: number | null
  uncertain: boolean
  reason: string
}
// Use only last year's own lifted batches. A crop with no record, or with
// nothing reaching the pantry, stays an uncertain planning estimate.
export function yieldEvidence(s: State): YieldEvidence[] {
  const since = s.day - 365
  const records = s.yields.filter((r) => r.day > since)
  return staples.map((crop) => {
    const own = records.filter((r) => r.crop === crop)
    const beds = own.filter((r) => r.source === 'bed')
    const kg = own.reduce((n, r) => n + r.kg, 0)
    const stored = own.reduce((n, r) => n + r.stored, 0)
    const area = own.reduce((n, r) => n + r.area, 0)
    const bedStored = beds.reduce((n, r) => n + r.stored, 0)
    const known = stored > 0 && area > 0
    return {
      crop,
      observations: own.length,
      beds: beds.length,
      kg,
      stored,
      area,
      kgPerBed: known && beds.length && bedStored ? round(bedStored / beds.length) : null,
      kgPerM2: known ? round(stored / area) : null,
      uncertain: !known,
      reason: !own.length
        ? 'No harvest in the last year'
        : !stored
          ? kg > 0
            ? 'All ' + kg + ' kg stayed in the field or exceeded storage'
            : 'No usable kilograms'
          : '',
    }
  })
}
export function yieldLines(s: State) {
  const evidence = yieldEvidence(s)
  return [
    'Last year’s own yield · ' +
      evidence
        .map(
          (e) =>
            e.crop +
            ' ' +
            (e.uncertain
              ? (e.observations ? e.kg + ' kg harvested, nothing usable · ' : '') +
                'about ' +
                harvest[e.crop] +
                ' kg/bed (planning estimate)'
              : (e.kgPerBed === null ? 'open rows' : e.kgPerBed + ' kg/bed') +
                (e.kgPerM2 === null ? '' : ' · ' + e.kgPerM2 + ' kg/m²')),
        )
        .join(' · '),
    'Crop units stay separate · ' +
      evidence.reduce((n, e) => n + e.observations, 0) +
      ' lifted batches in the last 365 days.',
  ]
}
// Name the constraint that binds next before any percentage is shown.
export function limitingFactor(s: State) {
  const c = s.cfg,
    l = land(s)
  const peak = s.field.minutes.reduce(
    (high, _, i) =>
      Math.max(
        high,
        s.field.minutes.slice(i, i + 7).reduce((n, m) => n + m, 0),
      ),
    0,
  )
  if (l.remaining < c.bedM2)
    return {
      factor: 'land' as const,
      line:
        'Land and access · ' +
        l.remaining +
        ' m² free after the house, paths, beds, orchard (' +
        l.orchard +
        ' m²) and greywater allocation inside the house area. Another bed needs ' +
        c.bedM2 +
        ' m².',
    }
  if (s.beds.length >= c.plotLimit)
    return {
      factor: 'limit' as const,
      line:
        'Bed limit · ' +
        s.beds.length +
        ' of ' +
        c.plotLimit +
        ' allowed; the land is not the limit.',
    }
  if (s.water < utilityNeed(s) + c.bedWater || waterShort(s))
    return {
      factor: 'water' as const,
      line:
        'Water · ' +
        s.water +
        ' L stored and ' +
        c.bedWater +
        ' L needed for another watering pass.',
    }
  if (c.gardenHours && peak > c.gardenHours * 60)
    return {
      factor: 'labour' as const,
      line:
        'Labour · busiest week ' +
        round(peak / 60) +
        ' h against the ' +
        c.gardenHours +
        ' h weekly target.',
    }
  if (c.storage - stock(s) < c.bedM2)
    return {
      factor: 'storage' as const,
      line:
        'Storage · ' +
        Math.max(0, c.storage - stock(s)) +
        ' kg free; a bed’s harvest needs more room.',
    }
  if (s.cash < cashReserve(s))
    return {
      factor: 'cash' as const,
      line: 'Cash · ' + s.cash + ' zł is below the ' + cashReserve(s) + ' zł reserve.',
    }
  return {
    factor: 'none' as const,
    line:
      'No next limit yet · ' +
      l.remaining +
      ' m² free after the house, paths, beds, orchard (' +
      l.orchard +
      ' m²) and greywater allocation; ' +
      (c.storage - stock(s)) +
      ' kg storage free' +
      (c.gardenHours ? ', busiest week ' + round(peak / 60) + ' h' : '') +
      '.',
  }
}
