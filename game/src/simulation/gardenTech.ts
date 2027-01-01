import { utilityNeed } from './reserves.ts'
import type { State } from './state.ts'
import { withdraw } from './independence.ts'
import { cashReserve } from './variety.ts'

export function gardenKit() {
  return {
    rows: false,
    checkedLot: '',
    jam: false,
    skips: 0,
    sown: 0,
    hoed: 0,
    runs: -1,
    rack: false,
    growth: 0,
    feed: 0,
    tended: false,
    meals: [] as number[],
    passes: 0,
  }
}

type Add = (
  id: string,
  label: string,
  min: number,
  work: () => string,
  why?: string | false,
  cost?: number,
  wh?: number,
) => void
export function kitActions(s: State, add: Add) {
  const t = s.tech,
    c = s.cfg,
    shop = !c.shop && 'No shop nearby'
  const spare = s.water - utilityNeed(s)
  function draw(l: number) {
    withdraw(s, 'water', l)
    s.totals.water += l
  }
  if (t.runs < 0)
    add(
      'tech:lines',
      'Fit movable drip lines',
      c.dripFitMin,
      () => {
        t.runs = c.dripRuns
        return (
          'I can water up to ' +
          c.dripBeds +
          ' dry beds per pass. The filter needs regular flushing.'
        )
      },
      shop,
      c.dripPrice,
    )
  else if (!t.runs)
    add(
      'tech:flush',
      'Flush the drip filter',
      c.flushMin,
      () => {
        draw(c.flushL)
        t.runs = c.dripRuns
        return 'I flushed the grit out with ' + c.flushL + ' L. The lines flow again.'
      },
      spare < c.flushL && 'Keep water for the house',
    )
  else {
    const dry = s.beds.filter((b) => b.crop && !b.ready && !b.wet)
    const beds = dry.slice(0, Math.min(c.dripBeds, Math.max(0, Math.floor(spare / c.bedWater))))
    const litres = beds.length * c.bedWater
    if (dry.length)
      add(
        'tech:run',
        'Run drip lines · ' + beds.length + ' beds',
        c.dripMin,
        () => {
          draw(litres)
          s.totals.irrigated += litres
          for (const bed of beds) bed.wet += 3
          t.passes++
          t.runs--
          return (
            litres +
            ' L through the lines to ' +
            beds.length +
            ' beds. ' +
            (t.runs ? t.runs + ' passes until flushing.' : 'Time to flush the filter.')
          )
        },
        !beds.length && 'Keep water for the house',
        0,
        c.valveWh,
      )
  }
  if (!t.rack)
    add(
      'tech:rack',
      'Build a vertical spinach rack with lights',
      c.rackFitMin,
      () => {
        t.rack = true
        t.feed = c.rackDays
        return (
          'I staggered the trays. First leaves after ' + c.rackDays + ' days of light and water.'
        )
      },
      shop,
      c.rackPrice,
    )
  else if (!t.tended) {
    const refill = !t.feed
    add(
      'tech:tend',
      refill ? 'Restock seed and feed · tend spinach' : 'Tend the spinach rack',
      c.rackMin,
      () => {
        draw(c.rackL)
        if (refill) t.feed = c.rackDays
        t.feed--
        t.tended = true
        t.growth = Math.min(c.rackDays, t.growth + 1)
        return t.growth === c.rackDays
          ? 'I cut a cup of spinach for supper.'
          : 'Spinach · ' + (c.rackDays - t.growth) + ' growing days until the first cut.'
      },
      (refill && shop) || (spare < c.rackL && 'Keep water for the house'),
      refill ? c.feedPrice : 0,
      c.rackWh,
    )
  }
}

export function closeKit(s: State, served: number) {
  const t = s.tech
  t.meals.push(Number(served > 0 && t.tended && t.growth === s.cfg.rackDays))
  if (t.meals.length > 365) t.meals.shift()
  if (!t.tended) t.growth = Math.max(0, t.growth - 1)
  t.tended = false
}

export function tendKit(s: State, attempt: (id: string, reason?: string) => boolean) {
  const c = s.cfg,
    t = s.tech
  if (c.smartGarden || (c.ogorod && c.gardenHours > 0)) {
    const price = t.runs < 0 ? c.dripPrice : !t.rack ? c.rackPrice : 0
    if (price && c.shop && !c.annualGarden && s.cash < cashReserve(s) + price)
      attempt('work', 'I set money aside for garden tools.')
    if (s.cash >= cashReserve(s) + price) {
      if (t.runs < 0) attempt('tech:lines', 'I wanted to save time on watering.')
      else if (c.smartGarden && !t.rack)
        attempt('tech:rack', 'I wanted fresh leaves through winter.')
    }
  }
  if (
    t.rack &&
    !t.tended &&
    s.left >= c.rackMin + 60 &&
    (t.feed || s.cash >= cashReserve(s) + c.feedPrice)
  )
    attempt('tech:tend', t.growth === c.rackDays - 1 ? 'The first tray was ready.' : '')
}

export function kitReport(s: State, foodOnly = false) {
  const t = s.tech,
    c = s.cfg
  return [
    ...(!foodOnly && t.rows
      ? [
          'Since arrival · ' +
            t.sown +
            ' bean beds sown by seeder · ' +
            t.skips +
            ' jams · ' +
            t.hoed +
            ' beds wheel-hoed',
        ]
      : []),
    ...(!foodOnly && t.runs >= 0
      ? [
          'Drip lines · ' +
            t.passes +
            ' passes since arrival · ' +
            (t.runs ? t.runs + ' left before flushing' : 'flush needed'),
        ]
      : []),
    ...(t.rack
      ? [
          'Vertical spinach · ' +
            t.meals.reduce((n, x) => n + x, 0) +
            ' of ' +
            t.meals.length * c.people +
            ' suppers with leaves',
          'One cup ≈ 145 µg vitamin K · tracked separately from the food score.',
          ...(foodOnly
            ? []
            : [
                'Rack · ' +
                  c.rackL +
                  ' L and ' +
                  c.rackWh +
                  ' Wh per day · ' +
                  t.feed +
                  ' days of seed and feed left.',
              ]),
        ]
      : []),
  ]
}
