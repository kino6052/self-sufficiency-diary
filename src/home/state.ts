import { ground } from './field.ts'
import { generate, configure, stream } from '../world/generate.ts'
import { emptyDesk } from '../learning/desk.ts'
import { foods, type Crop } from '../food/model.ts'

export const scenarios = {
  barrel: {
    title: 'Rain for the beds',
    first: 'irrigate',
    start: '06-14',
    days: 7,
    question: 'Can I water the bed without emptying the house tank?',
    lesson: 'barrel',
  },
  battery: {
    title: 'One charge left',
    first: 'pump',
    start: '04-21',
    days: 3,
    question: 'Can I run the well and still use the laptop tonight?',
    lesson: 'power',
  },
  road: {
    title: 'Beyond the bridge',
    first: 'collect',
    start: '10-03',
    days: 5,
    question: 'The van stopped at the bridge. Do I fetch the boards or wait?',
    lesson: 'routes',
  },
  drill: {
    title: 'Due back tomorrow',
    first: 'borrow',
    start: '06-04',
    days: 4,
    question: 'Can I finish a store and return the drill in time?',
    lesson: 'tools',
  },
  heat: {
    title: 'A draught by the door',
    first: 'seal',
    start: '01-10',
    days: 10,
    question: 'How long will the fuel last if I leave that gap?',
    lesson: 'heat',
  },
  bed: {
    title: 'The last planting window',
    first: 'clear',
    start: '05-30',
    days: 8,
    question: 'Will clearing the old bed leave time to plant?',
    lesson: 'potato',
  },
  meals: {
    title: 'Who ate the harvest?',
    first: 'gift',
    start: '09-08',
    days: 12,
    question: 'If a sack leaves my pantry, did I eat it?',
    lesson: 'usage',
  },
  cash: {
    title: 'The bill on the table',
    first: 'work',
    start: '04-30',
    days: 7,
    question: 'I have a bill tonight. Do I sell my time or use my savings?',
    lesson: 'cash',
  },
  wash: {
    title: 'The washday backlog',
    first: 'wash',
    start: '07-08',
    days: 7,
    question: 'How much water will the overdue chores leave for tomorrow?',
    lesson: 'priority',
  },
  care: {
    title: 'A promise at the gate',
    first: 'promise',
    start: '05-29',
    days: 5,
    question: 'Can I spare tomorrow morning when the planting window closes?',
    lesson: 'promises',
  },
  library: {
    title: 'Offline by morning',
    first: 'study:download',
    start: '11-03',
    days: 5,
    question: 'Reception goes tomorrow. Which knowledge will stay here?',
    lesson: 'assistant',
  },
  repair: {
    title: 'The silent pump again',
    first: 'inspect',
    start: '12-12',
    days: 7,
    question: 'Should I spend my last spare before I know why the pump stopped?',
    lesson: 'outage',
  },
} as const
export type Mode = 'home' | keyof typeof scenarios
export const defaults = {
  player: 'Marta',
  region: 'Eastern Poland',
  house: true,
  well: true,
  grid: true,
  cell: true,
  shop: true,
  people: 1,
  minutes: 300,
  cash: 400,
  pay: 95,
  bill: 65,
  foodPrice: 3,
  waterPrice: 6,
  partPrice: 25,
  tank: 120,
  water: 60,
  use: 8,
  wash: 12,
  pumpL: 50,
  pumpWh: 100,
  capacity: 400,
  charge: 220,
  laptopWh: 30,
  solar: 0,
  valvePrice: 90,
  valveWh: 20,
  valveRuns: 14,
  fuel: 50,
  fuelPrice: 35,
  boards: 2,
  load: 5,
  parts: 1,
  wear: 25,
  bedCount: 2,
  soil: 0,
  compost: 1,
  compostDays: 21,
  frameBoards: 2,
  coverPrice: 15,
  clearMin: 100,
  plantingEnd: 31,
  cropDays: 90,
  bedWater: 10,
  groceries: 14,
  storage: 80,
  help: 110,
  rest: 45,
  rainChance: 38,
  outage: 6,
  signalLoss: 8,
}
export type Config = {
  [K in keyof typeof defaults]: (typeof defaults)[K] extends boolean
    ? boolean
    : (typeof defaults)[K] extends string
      ? string
      : number
}
export const labels: Record<keyof Config, string> = {
  player: 'My name',
  region: 'Region label',
  house: 'Small house',
  well: 'Well',
  grid: 'Grid connection',
  cell: 'Cell coverage',
  shop: 'Nearby shop',
  people: 'People',
  minutes: 'Free minutes / day',
  cash: 'Savings · zł',
  pay: 'Skilled job · zł',
  bill: 'Monthly bill · zł',
  foodPrice: 'Potatoes · zł/kg',
  waterPrice: 'Water delivery · zł',
  partPrice: 'Spare · zł',
  tank: 'Tank · L',
  water: 'Starting water · L',
  use: 'Daily L per person',
  wash: 'Wash · L',
  pumpL: 'Pump run · L',
  pumpWh: 'Pump run · Wh',
  capacity: 'Battery · Wh',
  charge: 'Charge · Wh',
  laptopWh: 'Laptop session · Wh',
  solar: 'Solar · Wh on dry days',
  valvePrice: 'Valve kit · zł',
  valveWh: 'Valve run · Wh',
  valveRuns: 'Runs per valve service',
  fuel: 'Fuel bundles',
  fuelPrice: 'Ten bundles · zł',
  boards: 'Boards',
  load: 'Boards per load',
  parts: 'Spares',
  wear: 'Runs between faults',
  bedCount: 'Beds',
  soil: 'Soil · 0 varied, 1 sand, 2 loam, 3 clay',
  compost: 'Finished compost batches',
  compostDays: 'Warm days per batch',
  frameBoards: 'Boards per frame',
  coverPrice: 'Cover sheet · zł',
  clearMin: 'Minutes to clear',
  plantingEnd: 'Last planting day in May',
  cropDays: 'Potato growing days',
  bedWater: 'Irrigation · L',
  groceries: 'Opening food · kg',
  storage: 'Pantry room · kg',
  help: 'Help a neighbour · min',
  rest: 'Film length · min',
  rainChance: 'Rain chance · %',
  outage: 'Outage chance · %',
  signalLoss: 'Signal loss · %',
}
export function limits(k: keyof Config) {
  const max: Partial<Record<keyof Config, number>> = {
    people: 10,
    minutes: 900,
    bedCount: 12,
    soil: 3,
    plantingEnd: 31,
    outage: 100,
    signalLoss: 100,
    rainChance: 100,
    cropDays: 240,
  }
  return [
    [
      'people',
      'minutes',
      'tank',
      'use',
      'wash',
      'pumpL',
      'pumpWh',
      'laptopWh',
      'valveWh',
      'valveRuns',
      'wear',
      'bedCount',
      'frameBoards',
      'compostDays',
      'plantingEnd',
      'cropDays',
      'bedWater',
      'help',
      'rest',
      'clearMin',
    ].includes(k)
      ? 1
      : 0,
    max[k] ?? 100000,
  ]
}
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
  source: 'home' | 'shop' | 'gift' | 'opening'
  lot: string
}
export function totals() {
  return {
    fieldLoss: 0,
    planted: 0,
    irrigated: 0,
    cleaned: 0,
    plans: 0,
    meals: 0,
    home: 0,
    short: 0,
    bought: 0,
    gifts: 0,
    received: 0,
    spoiled: 0,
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
  }
}
export function begin(mode: Mode = 'home', seed = 'Lublin-17', options: Settings = {}) {
  if (mode !== 'home' && !Object.hasOwn(scenarios, mode)) throw Error('Unknown scenario')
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
    ...(mode === 'cash'
      ? { cash: 5 }
      : mode === 'drill'
        ? { boards: 4 }
        : mode === 'battery'
          ? { charge: 120 }
          : mode === 'care'
            ? { minutes: 180 }
            : {}),
    ...edits,
  }
  for (const key of Object.keys(cfg) as (keyof Config)[]) {
    const v = cfg[key],
      [min, max] = limits(key)
    if (
      !Object.hasOwn(defaults, key) ||
      typeof defaults[key] !== typeof v ||
      (typeof v === 'number' && (!Number.isInteger(v) || v < min || v > max)) ||
      (typeof v === 'string' && (!v.trim() || v.length > 48))
    )
      throw Error('Check ' + key)
  }
  if (cfg.water > cfg.tank || cfg.charge > cfg.capacity || cfg.groceries > cfg.storage)
    throw Error('Starting supplies exceed capacity.')
  const start = Date.parse(
    '2026-' + (mode === 'home' ? '04-17' : scenarios[mode].start) + 'T00:00:00Z',
  )
  const beds = Array.from({ length: cfg.bedCount }, (_, i) => ({
    ...blank(),
    ...ground(world.seed, cfg, i),
  }))
  if (mode === 'barrel')
    Object.assign(beds[0], {
      crop: 'potato',
      planted: -25,
      wet: 0,
      days: cfg.cropDays,
      lot: 'trial-1',
      growth: 20,
    })
  const food: Food[] = []
  if (cfg.groceries)
    food.push({ crop: 'potato', kg: cfg.groceries, expires: 45, source: 'opening', lot: 'opening' })
  if (mode === 'meals' && cfg.storage > cfg.groceries)
    food.push({
      crop: 'tomato',
      kg: Math.min(8, cfg.storage - cfg.groceries),
      expires: 3,
      source: 'home',
      lot: 'first tomatoes',
    })
  const first =
    mode === 'home'
      ? 'Two weeks here. I keep making lists. What actually needs doing today?'
      : scenarios[mode].question
  return {
    mode,
    world,
    cfg,
    start,
    day: 0,
    left: cfg.minutes,
    water: cfg.water,
    charge: cfg.charge,
    cash: cfg.cash,
    arrears: 0,
    fuel: cfg.fuel,
    boards: cfg.boards,
    compost: cfg.compost,
    scraps: 0,
    batch: 0,
    parts: cfg.parts,
    food,
    beds,
    selected: 0,
    seeds: { potato: 1, bean: 1, carrot: 1, tomato: 1 },
    seedLots: { potato: 'P1', bean: 'B1', carrot: 'C1', tomato: 'T1' },
    trust: 2,
    fatigue: 0,
    confidence: 0,
    lonely: 0,
    dirt: mode === 'wash' ? 4 : 0,
    pump: mode === 'repair' ? 0 : cfg.wear,
    diagnosed: false,
    insulated: false,
    shed: false,
    drill: false,
    due: -1,
    order: mode === 'road' ? 0 : -1,
    promise: -1,
    desk: emptyDesk(),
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
    years: [] as { day: number; stats: ReturnType<typeof totals> }[],
    answers: [] as string[],
    read: [] as string[],
    estimate: null as null | {
      day: number
      missing: number
      gifts: number
      waste: number
      eaten?: number
    },
    valve: -1,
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
  const rain = roll < s.cfg.rainChance ? amount : 0
  const temp = [-3, -1, 4, 10, 15, 19, 21, 20, 15, 9, 4, 0][month] + rng(11) - 5
  const grid = rng(100) >= s.cfg.outage && s.cfg.grid && !(s.mode === 'battery' && s.day < 2)
  const signal =
    rng(100) >= s.cfg.signalLoss && s.cfg.cell && !(s.mode === 'library' && s.day > 0 && s.day < 5)
  const muddy = (s.mode === 'road' && s.day < 2) || rain >= 3 || (rain > 0 && s.world.rough > 2)
  const available =
    stream(s.world.seed, 'house/people/' + d.toISOString())(10) < (s.world.cooperative ? 8 : 6)
  return {
    day,
    month,
    year,
    rain,
    temp,
    grid,
    signal,
    muddy,
    available,
    trip: s.world.settings.trip + (muddy ? 30 : 0),
    window: (month === 3 && day >= 17) || (month === 4 && day <= s.cfg.plantingEnd),
    bill: instant(s, s.day + 1).getUTCDate() === 1,
    heat: Math.max(0, Math.ceil((10 - temp) / 6) + (s.cfg.house ? 0 : 1) - (s.insulated ? 1 : 0)),
  }
}
export function stock(s: State) {
  return s.food.reduce((n, x) => n + x.kg, 0)
}
export type Entry = {
  day: number
  text: string
  kind: 'morning' | 'event' | 'action' | 'ai' | 'private' | 'season' | 'plan'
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
export function remove(s: State, kg: number) {
  let home = 0
  for (const f of s.food) {
    const n = Math.min(kg, f.kg)
    if (f.source === 'home') home += n
    kg -= n
    f.kg -= n
  }
  s.food = s.food.filter((f) => f.kg > 0)
  return home
}
