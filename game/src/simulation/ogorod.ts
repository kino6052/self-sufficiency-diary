import { foodGoal } from './returns.ts'
import { utilityNeed } from './reserves.ts'
import { withdraw } from './independence.ts'
import { soilState, markRows, finishRows, maturePile, soilActions, tendSoil } from './rowSoil.ts'
import { put, weather, type State } from './state.ts'

// Game assumptions, per gross square metre including access between rows.
const spec = {
  potato: { days: 105, grams: 2200, seed: 1.1, plant: 4, lift: 5 },
  bean: { days: 100, grams: 250, seed: 0.25, plant: 2, lift: 4 },
  sunflower: { days: 125, grams: 150, seed: 0.12, plant: 2, lift: 4 },
}
export type RowCrop = keyof typeof spec
type Kind = RowCrop
const kinds = Object.keys(spec) as Kind[]
export type Strip = {
  start: number
  quality: number
  crop: Kind
  area: number
  day: number
  year: number
  lastWater?: number
  moisture: number
  growth: number
  tended: boolean
}
export function plotState() {
  return {
    surveyed: false,
    trial: 0,
    extendedYear: 0,
    harvestedYear: 0,
    menuDay: 0,
    soil: soilState(),
    grams: { bean: 0, potato: 0, sunflower: 0 },
    strips: [] as Strip[],
    year: 0,
    sown: { potato: 0, bean: 0, sunflower: 0 },
    harvest: { potato: 0, bean: 0, sunflower: 0 },
    lost: 0,
  }
}
// Planning shares per gross m². On a larger field move oilseed out of the watered beds.
function rowAreas(field: number, larger: boolean) {
  const potato = Math.floor(field / (larger ? 18 : 15))
  const sunflower = Math.floor(field / (larger ? 3 : 6))
  return { potato, sunflower, bean: field - potato - sunflower }
}
export function land(s: State) {
  const c = s.cfg
  const beds = (c.ogorod ? c.plotLimit : s.beds.length) * c.bedM2
  const orchard =
    (s.fruit.apple.planted ? c.appleArea : 0) + (s.fruit.berry.planted ? c.berryArea : 0)
  const available = c.propertyM2 - c.homeM2 - beds
  const field = c.ogorod ? Math.min(available, (s.plot.trial || c.rowsM2) * c.people) : 0
  return {
    beds,
    field,
    orchard,
    remaining: available - field - orchard,
    areas: rowAreas(field, s.plot.trial > c.trialArea),
  }
}
// Reserve every possible bed before committing open ground for a season.
export function rowTrial(s: State) {
  const c = s.cfg
  const free = land(s).remaining - (c.plotLimit - s.beds.length) * c.bedM2
  const area = Math.min(Math.floor(free / c.people), c.rowsM2, c.trialArea)
  const potatoes = rowAreas(area * c.people, false).potato
  return {
    free,
    area,
    seed: Math.ceil(potatoes * spec.potato.seed),
    minutes: 10 + Math.min(c.rowBatch, potatoes) * Math.max(spec.potato.plant, spec.potato.lift),
  }
}
// Allow one expansion per completed harvest. Keep the space already set aside for beds and trees.
export function nextRows(s: State) {
  const c = s.cfg,
    p = s.plot
  if (
    !p.trial ||
    p.strips.length ||
    !p.harvestedYear ||
    p.extendedYear >= p.harvestedYear ||
    p.harvestedYear !== p.year
  )
    return
  const area = Math.min(
    c.rowsM2,
    p.trial + c.trialArea,
    p.trial + Math.floor(land(s).remaining / c.people),
  )
  if (area <= p.trial) return
  // Estimate the next peak at half a kg per gross m², plus roots and a week's groceries.
  const space = Math.ceil((area * c.people) / 2) + s.beds.length * 10 + 7 * c.people
  const areas = rowAreas(area * c.people, true)
  const seed = Math.ceil(areas.potato * spec.potato.seed)
  const minutes = 10 + Math.max(...kinds.map((k) => Math.min(c.rowBatch, areas[k]) * spec[k].lift))
  return { area, space, seed, minutes }
}
const age = (s: State, b: Strip) => s.day - b.day
export function ready(s: State, b: Strip, daysAhead = 0) {
  return age(s, b) + daysAhead >= spec[b.crop].days
}
const due = (s: State, b: Strip) => !b.tended && age(s, b) >= 21 && !ready(s, b)
function grams(s: State, b: Strip) {
  const c = spec[b.crop]
  if (!s.cfg.soilCycles)
    return 1000 * Math.floor((((b.area * c.grams) / 1000) * b.growth * b.quality) / c.days)
  return Math.floor((b.area * c.grams * b.growth * b.quality) / c.days)
}
export function growRows(s: State, w: ReturnType<typeof weather>, events: string[]) {
  const { rain, temp } = w
  const p = s.plot
  maturePile(s, w, events)
  p.strips = p.strips.filter((b) => {
    if (w.spell === 'downpour' && ready(s, b) && b.crop === 'bean') {
      b.quality *= 0.94
      s.field.damagedRows += b.area
    }
    if (ready(s, b)) {
      if (age(s, b) < spec[b.crop].days + 21) return true
      finishRows(s, b, false, spec[b.crop].days)
      p.lost += Math.floor(grams(s, b) / 1000)
      events.push('I missed the ' + b.crop + ' harvest in the open rows.')
      return false
    }
    if (w.spell === 'frost' && age(s, b) >= 7) {
      b.quality *= b.crop === 'bean' ? 0.8 : 0.9
      events.push('Frost damage · ' + b.area + ' m² of ' + b.crop + '.')
    }
    b.moisture = Math.min(8, b.moisture + rain * 2)
    if (w.spell !== 'downpour' && b.moisture > 0 && temp > 5 && temp < 33)
      b.growth += !b.tended && age(s, b) >= 35 ? 0.55 : 1
    b.moisture = Math.max(0, b.moisture - (temp > 24 ? 2 : 1))
    if (age(s, b) + 1 === spec[b.crop].days)
      events.push('Open rows · ' + b.crop + ' ready for harvest.')
    return true
  })
}
export type RowAdd = (
  id: string,
  label: string,
  min: number,
  work: () => string,
  why?: string | false,
  cost?: number,
) => void
function rescue(s: State) {
  if (s.today.includes('plot:water')) return
  const section = s.plot.strips
    .filter((b) => !ready(s, b) && !b.moisture)
    .sort((a, b) => (a.lastWater ?? -1) - (b.lastWater ?? -1))[0]
  if (section) return { section, litres: section.area * 5, minutes: 10 + section.area }
}
export function plotActions(s: State, add: RowAdd) {
  const p = s.plot,
    c = s.cfg,
    w = weather(s),
    areas = land(s).areas
  const target = w.spell === 'drought' ? rescue(s) : undefined
  if (target) {
    const { section, litres, minutes } = target
    add(
      'plot:water',
      'Water ' + section.area + ' m² of ' + section.crop + ' · ' + litres + ' L',
      minutes,
      () => {
        withdraw(s, 'water', litres)
        s.totals.water += litres
        s.totals.irrigated += litres
        s.field.rowWater += litres
        section.moisture = 4
        section.lastWater = s.day
        return 'I watered one section. ' + s.water + ' L left in the house tank.'
      },
      s.water < litres + utilityNeed(s) && 'Leave enough water for the house',
    )
  }
  if (c.soilCycles) soilActions(s, areas, add)
  for (const crop of kinds) {
    const info = spec[crop]
    const area = Math.min(c.rowBatch, areas[crop] - (p.year === w.year ? p.sown[crop] : 0))
    if (w.window && area > 0) {
      add(
        'plot:sow:' + crop,
        'Prepare and plant ' + area + ' m² of ' + crop,
        10 + area * info.plant,
        () => {
          if (p.year !== w.year) {
            p.year = w.year
            p.soil.repeated = 0
            p.grams = { bean: 0, potato: 0, sunflower: 0 }
            p.sown = { potato: 0, bean: 0, sunflower: 0 }
          }
          const position = markRows(s, crop, area, areas, w.year)
          p.sown[crop] += area
          p.strips.push({
            ...position,
            crop,
            area,
            year: w.year,
            day: s.day,
            moisture: 5,
            growth: 0,
            tended: false,
          })
          return (
            'I planted ' + area + ' m² of ' + crop + ' in open ground. Rain will have to carry it.'
          )
        },
        !c.shop && 'Need planting stock',
        Math.ceil(area * info.seed),
      )
    }
    const weed = p.strips.find((b) => b.crop === crop && due(s, b))
    if (weed)
      add('plot:hoe:' + crop, 'Hoe ' + weed.area + ' m² of ' + crop, hoeMinutes(weed), () => {
        weed.tended = true
        return 'I cleared weeds between the ' + crop + ' rows.'
      })
    const b = p.strips.find((x) => x.crop === crop && ready(s, x))
    if (b) {
      const amount = grams(s, b) + p.grams[crop]
      const harvest = Math.floor(amount / 1000)
      add('plot:lift:' + crop, 'Harvest ' + harvest + ' kg of ' + crop, liftMinutes(b), () => {
        if (c.soilCycles) p.grams[crop] = amount % 1000
        const kept = put(
          s,
          crop,
          harvest,
          'home',
          'rows-' + crop + '-' + s.day + '-' + s.totals.harvest,
        )
        s.yields.push({
          day: s.day,
          crop,
          kg: harvest,
          stored: kept,
          area: b.area,
          source: 'rows',
        })
        if (s.yields.length > 730) s.yields.shift()
        s.totals.harvest += harvest
        p.harvest[crop] += harvest
        if (kept && p.trial) p.harvestedYear = b.year
        finishRows(s, b, b.growth > 0, info.days)
        s.totals.spoiled += harvest - kept
        p.strips.splice(p.strips.indexOf(b), 1)
        return (
          'Open rows · ' +
          kept +
          ' kg of ' +
          crop +
          ' stored. ' +
          (harvest - kept) +
          ' kg beyond capacity.'
        )
      })
    }
  }
}
function liftMinutes(b: Strip) {
  return 10 + b.area * spec[b.crop].lift
}
function hoeMinutes(b: Strip) {
  return 10 + b.area
}
export function tendRows(s: State, attempt: (id: string, why?: string) => boolean) {
  tendSoil(s, attempt)
  const p = s.plot,
    w = weather(s)
  // Use the preceding six days plus today. Leave room for beds and watering.
  const recent = s.field.minutes.slice(-6).reduce((sum, m) => sum + m, 0)
  const fits = (minutes: number) =>
    !s.cfg.gardenHours || recent + s.field.today + minutes <= s.cfg.gardenHours * 60 * 0.85
  const waiting = p.strips
    .filter((b) => ready(s, b))
    .sort((a, b) => a.day + spec[a.crop].days - b.day - spec[b.crop].days)
  const ripe = s.cfg.gardenHours ? waiting[0] : p.strips.find((b) => ready(s, b))
  if (
    ripe &&
    ((w.spell === 'downpour' && ripe.crop === 'bean') ||
      fits(liftMinutes(ripe)) ||
      age(s, ripe) - spec[ripe.crop].days + waiting.length >= 20)
  )
    attempt('plot:lift:' + ripe.crop, 'I brought in one section.')
  const weed = p.strips.find((b) => due(s, b))
  if (weed && (fits(hoeMinutes(weed)) || age(s, weed) >= 33)) attempt('plot:hoe:' + weed.crop)
  if (w.spell === 'drought') {
    const target = rescue(s)
    const reserve =
      utilityNeed(s) + s.cfg.bedWater * s.beds.filter((b) => b.crop && !b.ready && !b.wet).length
    if (
      target &&
      s.water >= reserve + target.litres &&
      s.left >= target.minutes + 120 &&
      fits(target.minutes)
    )
      attempt('plot:water', 'I had water to spare after reserving tonight’s supply.')
  }
  if (!w.window) return
  const areas = land(s).areas
  // Spread planting over the spring window, leaving four catch-up days.
  const sections = kinds.reduce((n, k) => n + Math.ceil(areas[k] / s.cfg.rowBatch), 0)
  const elapsed = w.month === 3 ? w.day - 17 : 13 + w.day
  const planted = kinds.reduce((n, k) => n + Math.ceil(p.sown[k] / s.cfg.rowBatch), 0)
  if (
    p.year === w.year &&
    planted >= Math.ceil(((elapsed + 1) * sections) / (10 + s.cfg.plantingEnd))
  )
    return
  const next = kinds.find((k) => (w.year === p.year ? p.sown[k] : 0) < areas[k])
  if (next) {
    const area = Math.min(s.cfg.rowBatch, areas[next] - (p.year === w.year ? p.sown[next] : 0))
    const remaining = sections - (p.year === w.year ? planted : 0)
    if (!fits(10 + area * spec[next].plant) && 14 + s.cfg.plantingEnd - elapsed > remaining + 1)
      return
    attempt('plot:sow:' + next, 'I worked one section today.')
  }
}
export function plotLines(s: State) {
  const a = land(s),
    p = s.plot
  return [
    s.cfg.propertyM2 +
      ' m² · ' +
      s.cfg.homeM2 +
      ' for house and access · ' +
      a.beds +
      ' for beds and paths · ' +
      (a.orchard ? a.orchard + ' for fruit · ' : '') +
      a.remaining +
      ' free',
    ...(p.trial
      ? [
          '🥔 Rain-fed trial · compare the harvest with the seed bill and your busiest week. After lifting the last section you can go back to beds.',
          ...(s.cfg.growTrial
            ? [
                'Row plan · ' +
                  foodGoal(s) +
                  '% home nutrition aim · ' +
                  s.cfg.storage +
                  ' kg pantry. ' +
                  (nextRows(s)
                    ? 'Check space and quiet evenings before expanding.'
                    : 'Review after harvest.'),
              ]
            : []),
        ]
      : []),
    'Open rows · ' +
      a.field +
      ' m² · ' +
      a.areas.potato +
      ' potatoes · ' +
      a.areas.bean +
      ' beans · ' +
      a.areas.sunflower +
      ' sunflowers',
    'Growing or ready · ' +
      p.strips.reduce((n, b) => n + b.area, 0) +
      ' m² · ' +
      p.strips.filter((b) => ready(s, b)).length +
      ' sections ready · ' +
      p.strips.filter((b) => due(s, b)).length +
      ' need hoeing',
    'Since arrival · ' +
      kinds.map((k) => p.harvest[k] + ' kg ' + k).join(' · ') +
      ' · ' +
      p.lost +
      ' kg left too long',
  ]
}
