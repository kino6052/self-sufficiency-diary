import { effortDay } from './effort.ts'
import type { Point } from './trends.ts'
import { defaults, validate, type Config } from '../needs/config.ts'
import { rules } from '../needs/generated.ts'
import { homeState } from './household.ts'
import { helperState } from './helper.ts'
import { seasonalEvent } from './severe.ts'
import { fruitState } from './orchard.ts'
import { plotState } from './ogorod.ts'
import { practicalJournal } from './practicalSkills.ts'
import { courseState } from './seminars.ts'
import { gardenKit } from './gardenTech.ts'
import { fieldJournal } from './fieldwork.ts'
import { menu, ration, portions } from './provisions.ts'
import { ledger } from './independence.ts'
import { cashBook } from './money.ts'
import { ground } from './field.ts'
import { generate, configure, stream } from '../../../shared/world/generate.ts'
import { emptyDesk } from '../../../shared/learning/desk.ts'
import { crops, foods, emptyMeal, type Crop } from './crops.ts'

import type { GardenYear } from './returns.ts'
export type Mode = string
export { defaults, labels, limits, type Config } from '../needs/config.ts'
export type Settings = Partial<Config> & {
  neighbour?: string
  grower?: string
  village?: string
  river?: string
}
type Bed = {
  crop: Crop | null
  cleared: boolean
  lot: string
  planted: number
  wet: number
  growth: number
  stress: number
  days: number
  ready: boolean
}
export function blank(): Bed {
  return {
    crop: null,
    cleared: false,
    lot: '',
    planted: -1,
    wet: 0,
    growth: 0,
    stress: 0,
    days: 0,
    ready: false,
  }
}
export type Food = {
  crop: Crop
  kg: number
  expires: number
  release?: number
  dried?: boolean
  source: 'home' | 'shop' | 'gift' | 'opening'
  lot: string
}
export function totals() {
  return {
    fieldLoss: 0,
    planted: 0,
    irrigated: 0,
    cleaned: 0,
    helperLoads: 0,
    helperMinutes: 0,
    helperHandoff: 0,
    helperHarvests: 0,
    helperWaterChecks: 0,
    atHomeMeals: 0,
    atHomeWater: 0,
    atHomeHeat: 0,
    travelMeals: 0,
    travelSpent: 0,
    plans: 0,
    meals: 0,
    home: 0,
    exchangeMeals: 0,
    shopMeals: 0,
    openingMeals: 0,
    short: 0,
    bought: 0,
    gifts: 0,
    received: 0,
    spoiled: 0,
    preserved: 0,
    fromJars: 0,
    jarMinutes: 0,
    jarFuel: 0,
    harvest: 0,
    seed: 0,
    water: 0,
    thirst: 0,
    overflow: 0,
    drawn: 0,
    rain: 0,
    delivered: 0,
    heat: 0,
    cold: 0,
    backupNights: 0,
    backupWh: 0,
    backupGridWh: 0,
    backupBilled: 0,
    dirty: 0,
    grid: 0,
    battery: 0,
    earned: 0,
    billed: 0,
    spent: 0,
    paid: 0,
    help: 0,
    missed: 0,
    study: 0,
    leisure: 0,
    company: 0,
    work: 0,
    unplanned: 0,
    repairs: 0,
    spareOrders: 0,
    spareDelays: 0,
    pumpRepairs: 0,
    valveRepairs: 0,
    preventive: 0,
    breakdowns: 0,
    pumpMinutes: 0,
    partsUsed: 0,
    partsBought: 0,
    partsBorrowed: 0,
    partsGiven: 0,
    spareSpent: 0,
    valveMinutes: 0,
  }
}
export function begin(mode: Mode = 'home', seed = 'Lublin-17', options: Settings = {}) {
  if (mode !== 'home') throw Error('Not a household save')
  const { neighbour, grower, village, river, ...edits } = options
  const base = generate(seed)
  const world = configure(base, {
    neighbour: neighbour ?? base.settings.neighbour,
    grower: grower ?? base.settings.grower,
    village: village ?? base.settings.village,
    river: river ?? base.settings.river,
    player: edits.player ?? defaults.player,
  })
  const cfg: Config = {
    ...defaults,
    ...edits,
  }
  validate(cfg)
  if (cfg.upkeep && cfg.greyArea > cfg.homeM2)
    throw Error('Greywater area exceeds the house allocation.')
  if (cfg.water > cfg.tank || cfg.charge > cfg.capacity || cfg.groceries > cfg.storage)
    throw Error('Starting supplies exceed capacity.')
  const space = Math.floor((cfg.propertyM2 - cfg.homeM2) / cfg.bedM2)
  if (space < cfg.bedCount) throw Error('Starting beds do not fit this property.')
  if (cfg.ogorod) cfg.annualGarden = true
  cfg.plotLimit = rules.bedLimit(cfg.plotLimit, space, cfg.ogorod, cfg.people)
  if (cfg.ogorod && cfg.plotLimit < cfg.bedCount)
    throw Error('Fewer planned beds than starting beds.')
  const start = Date.parse('2026-04-17T00:00:00Z')
  const beds = Array.from({ length: cfg.bedCount }, (_, i) => ({
    ...blank(),
    ...ground(world.seed, cfg, i),
  }))
  const food: Food[] = []
  if (cfg.groceries)
    food.push({ crop: 'potato', kg: cfg.groceries, expires: 45, source: 'opening', lot: 'opening' })
  const first = 'Two weeks here. I keep making lists. What actually needs doing today?'
  return {
    mode,
    openingAction: 'think',
    interruptions: [] as { from: number; until: number; system: 'grid' | 'cell' | 'road' }[],
    world,
    cfg,
    replayRules: 3,
    start,
    day: 0,
    left: cfg.minutes,
    home: homeState(cfg, world.seed),
    water: cfg.water,
    charge: cfg.charge,
    varied: mode === 'home' && cfg.weeklyMeals,
    useWeeklyBasket: true,
    preserving: mode === 'home' && cfg.preserveSurplus,
    jars: cfg.jars,
    project: { fund: 0, shifts: 0, lastShift: -1, completed: 0, spent: 0, handMinutes: 0 },
    field: fieldJournal(),
    practice: practicalJournal(),
    course: courseState(),
    tech: gardenKit(),
    coverage: ledger(),
    panel: false,
    cash: cfg.cash,
    money: cashBook(cfg.cash, start),
    arrears: 0,
    fuel: cfg.fuel,
    boards: cfg.boards,
    compost: cfg.compost,
    scraps: 0,
    batch: 0,
    parts: cfg.parts,
    food,
    portions: 0,
    portionExpiry: Number.MAX_SAFE_INTEGER,
    yields: [] as {
      day: number
      crop: Crop
      kg: number
      stored: number
      area: number
      source: 'bed' | 'rows'
    }[],
    garden: {
      plan: '' as '' | 'hold' | 'shrink',
      day: -1,
      review: -1,
      reason: '',
    },
    plot: plotState(),
    fruit: fruitState(),
    beds,
    selected: 0,
    seeds: { potato: 1, bean: 1, carrot: 1, tomato: 1, sunflower: 0 },
    seedLots: { potato: 'P1', bean: 'B1', carrot: 'C1', tomato: 'T1', sunflower: '' },
    trust: 2,
    near: {
      parts: cfg.neighbourParts,
      runs: 1 + stream(world.seed, 'neighbour/pump')(cfg.neighbourWear),
      due: -1,
      delivery: -1,
      waiting: false,
      waited: 0,
    },
    mind: {
      ...effortDay(),
      activityWeek: [] as number[],
      fitness: cfg.startingFitness,
      tolerance: 0,
      lightDays: 0,
      lastChoreNote: -14,
      wait: 0,
      stalled: false,
      progress: '',
      sample: '',
      growth: 0,
      watchDays: 0,
      highDays: 0,
      quietDays: 0,
      stress: 0,
      streak: 0,
      evenings: [] as boolean[],
      news: '',
    },
    fatigue: 0,
    health: 5,
    helper: helperState(cfg, 0),
    workToday: { diarist: 0, helper: 0 },
    workDays: { diarist: [] as number[], helper: [] as number[] },
    homeDays: 0,
    bestHomeDays: 0,
    missed: [] as string[],
    confidence: 0,
    lonely: 0,
    dirt: 0,
    pump: cfg.wear,
    diagnosed: false,
    insulated: false,
    shed: false,
    storeLeft: 0,
    debug: false,
    drill: false,
    due: -1,
    order: -1,
    spareDue: -1,
    needsPart: false,
    promise: -1,
    desk: emptyDesk(),
    guide: { entry: '' },
    consultations: [] as {
      day: number
      topic: string
      answer: string
      status: string
      next: string
      unknown: string[]
      changed: string[]
      known: string[]
    }[],
    forecast: null as { temp: number; showers: boolean } | null,
    intent: null as null | {
      id: string
      label: string
      bed?: number
      due: number
      min: number
      cost: number
      wh: number
    },
    priority: '',
    today: [] as string[],
    last: first,
    log: [{ day: 0, text: first, kind: 'morning' }] as Entry[],
    totals: totals(),
    seasonStart: totals(),
    seasons: [] as {
      name: string
      from: number
      to: number
      stats: ReturnType<typeof totals>
      cash: number
      stock: number
      bed?: number
      due: number
    }[],
    years: [] as (GardenYear & { day: number; stats: ReturnType<typeof totals> })[],
    answers: [] as string[],
    applied: [] as string[],
    read: [] as string[],
    estimate: null as null | {
      day: number
      missing: number
      gifts: number
      waste: number
      eaten?: number
    },
    valve: -1,
    gravity: { beds: [] as number[], litres: 0, doses: 0 },
    reference: '',
  }
}

export type State = ReturnType<typeof begin>
const instant = (s: State, day = s.day) => new Date(s.start + day * 86400000)
export function date(s: State, day = s.day) {
  const d = instant(s, day)
  return (
    d.getUTCDate() +
    ' ' +
    ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][
      d.getUTCMonth()
    ] +
    ' ' +
    d.getUTCFullYear()
  )
}
export function weather(s: State) {
  const d = instant(s),
    day = d.getUTCDate(),
    month = d.getUTCMonth(),
    year = d.getUTCFullYear()
  const rng = stream(s.world.seed, 'house/weather/' + d.toISOString())
  const roll = rng(100),
    amount = 1 + rng(4)
  const event = seasonalEvent(
    s.world.seed,
    s.mode === 'home' ? s.cfg.seasonChance : 0,
    year,
    month,
    day,
  )
  const spell = event?.spell ?? null
  const rain =
    spell === 'drought'
      ? 0
      : spell === 'downpour'
        ? 4 + amount
        : roll < s.cfg.rainChance
          ? amount
          : 0
  const baseTemp = [-3, -1, 4, 10, 15, 19, 21, 20, 15, 9, 4, 0][month] + rng(11) - 5
  const temp = spell === 'drought' ? Math.max(26, baseTemp + 6) : baseTemp
  const interrupted = (system: 'grid' | 'cell' | 'road') =>
    s.interruptions.some((x) => x.system === system && x.from <= s.day && s.day < x.until)
  const grid = rng(100) >= s.cfg.outage && s.cfg.grid && !interrupted('grid') && !s.home.island
  const signal = rng(100) >= s.cfg.signalLoss && s.cfg.cell && !interrupted('cell')
  const muddy = interrupted('road') || rain >= 3 || (rain > 0 && s.world.rough > 2)
  const available =
    stream(s.world.seed, 'house/people/' + d.toISOString())(10) < (s.world.cooperative ? 8 : 6)
  return {
    day,
    month,
    year,
    spell,
    onset: event?.first ?? false,
    rain,
    temp,
    grid,
    surge:
      s.cfg.upkeep && grid && stream(s.world.seed, 'voltage/' + s.day)(100) < s.cfg.voltageChance,
    signal,
    muddy,
    available,
    trip: s.world.settings.trip + (muddy ? 30 : 0),
    window: (month === 3 && day >= 17) || (month === 4 && day <= s.cfg.plantingEnd),
    bill: instant(s, s.day + 1).getUTCDate() === 1,
    heat: rules.heatDemand(temp, s.cfg.house, s.insulated),
  }
}
export function stock(s: State) {
  return s.portions + s.food.reduce((n, x) => n + x.kg, 0)
}
export type Entry = {
  photos?: import('./snapshot.ts').Snapshot[]
  chart?: Point[]
  day: number
  text: string
  kind: 'morning' | 'event' | 'action' | 'ai' | 'private' | 'season' | 'plan' | 'status' | 'chapter'
  owner?: 'helper'
  work?: boolean
  record?: string[]
  minutes?: number
  cash?: number
  wh?: number
}
export function note(
  s: State,
  text: string,
  fields: Omit<Entry, 'day' | 'text'> = { kind: 'event' },
) {
  s.last = text
  s.log.push({ day: s.day, text, ...fields })
}
export function put(s: State, crop: Crop, kg: number, source: Food['source'], lot: string) {
  const amount = Math.min(kg, s.cfg.storage - stock(s))
  if (amount > 0)
    s.food.push({
      crop,
      kg: amount,
      source,
      lot,
      expires: s.day + (crop === 'tomato' ? 5 : foods[crop].life * (s.shed ? 30 : 16)),
    })
  s.food.sort((a, b) => a.expires - b.expires)
  return amount
}
export function remove(s: State, kg: number, meal = false) {
  const removed = {
    opened: 0,
    eaten: emptyMeal(),
    grown: emptyMeal(),
    home: 0,
    gift: 0,
    shop: 0,
    opening: 0,
  }
  if (s.portions) {
    const used = Math.min(kg, s.portions)
    removed.home += used
    for (const crop of crops)
      removed.eaten[crop] = removed.grown[crop] = (used * ration[crop]) / portions
    s.portions -= used
    kg -= used
    if (!s.portions) s.portionExpiry = Number.MAX_SAFE_INTEGER
  }
  // Eat perishable crops before released jars and longer-lived stocks.
  // Held jars are always available in a shortage.
  const rank = (f: Food) =>
    f.release === undefined ? (f.expires <= s.day + 5 ? 0 : 2) : f.release > s.day ? 3 : 1
  const order = s.food.some((f) => f.release !== undefined)
    ? [...s.food].sort((a, b) => rank(a) - rank(b))
    : [...s.food]
  if (meal && s.plot.trial && kg) {
    const crop = menu[(s.day - s.plot.menuDay) % menu.length]
    order.sort(
      (a, b) =>
        Number(b.crop === crop && b.release === undefined) -
        Number(a.crop === crop && a.release === undefined),
    )
  }
  for (const f of order) {
    const n = Math.min(kg, f.kg)
    if (f.release !== undefined) removed.opened += n
    removed[f.source] += n
    removed.eaten[f.crop] += n
    if (f.source === 'home') removed.grown[f.crop] += n
    kg -= n
    f.kg -= n
  }
  s.food = s.food.filter((f) => f.kg > 0)
  return removed
}
