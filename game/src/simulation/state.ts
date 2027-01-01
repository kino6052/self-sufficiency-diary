import { homeState } from './household.ts'
import { seasonalEvent } from './severe.ts'
import { fruitState } from './orchard.ts'
import { plotState } from './ogorod.ts'
import { practicalJournal } from './practicalSkills.ts'
import { courseState } from './seminars.ts'
import { gardenKit } from './gardenTech.ts'
import { fieldJournal } from './fieldwork.ts'
import { ration, portions } from './provisions.ts'
import { ledger } from './independence.ts'
import { ground } from './field.ts'
import { generate, configure, stream } from '../../../shared/world/generate.ts'
import { emptyDesk } from '../../../shared/learning/desk.ts'
import { crops, foods, emptyMeal, type Crop } from './crops.ts'

export type Mode = string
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
  upkeep: false,
  wellCase: 0,
  drinking: 20,
  drinkUse: 3,
  drinkTank: 60,
  usdGrosz: 400,
  labCost: 80,
  testDays: 3,
  filterCost: 420,
  filterLife: 3000,
  cartridgeCost: 90,
  boreCost: 8000,
  boreDays: 21,
  boreChance: 65,
  greyArea: 15,
  wasteCapacity: 400,
  truckDays: 2,
  truckCost: 120,
  toiletCost: 850,
  toiletLimit: 60,
  toiletService: 40,
  pestRisk: 8,
  pestCost: 60,
  screenCost: 110,
  intrusionRisk: 5,
  fenceCost: 950,
  heatLife: 240,
  heatService: 100,
  heatRepair: 280,
  heatWh: 1500,
  voltageChance: 4,
  guardCost: 150,
  guardLife: 40,
  batteryPrice: 480,

  partPrice: 25,
  spareDays: 2,
  shipping: 6,
  orderMin: 10,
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
  panelWh: 150,
  panelPrice: 180,
  panelMin: 90,
  valvePrice: 90,
  valveWh: 20,
  valveRuns: 14,
  gravityCapacity: 160,
  gravityBeds: 4,
  gravityDoses: 16,
  gravityPrice: 320,
  gravityFitMin: 90,
  fuel: 50,
  fuelPrice: 35,
  boards: 2,
  storeBoards: 4,
  storeWh: 50,
  storeFrameMin: 40,
  storeHandMin: 70,
  storeSession: 35,
  load: 5,
  parts: 1,
  neighbourParts: 1,
  neighbourWear: 24,
  neighbourDays: 5,
  exchangeMin: 20,
  wear: 25,
  serviceWarning: 2,
  serviceMin: 30,
  bedCount: 2,
  fieldRisks: true,
  heavyMin: 360,
  weedDays: 14,
  weedMin: 12,
  patchChance: 6,
  annualGarden: false,
  backyard: true,
  onlineGarden: true,
  practicalSkills: true,
  practiceDays: 2,
  practicePercent: 15,
  inspectMin: 5,
  reviewMin: 10,
  mulchMin: 15,
  mulchDays: 7,
  rowPrice: 1200,
  rowFit: 45,
  sowMin: 15,
  testMin: 5,
  skipChance: 15,
  hoeSetup: 5,
  hoeMin: 6,
  smartGarden: false,
  dripBeds: 6,
  dripRuns: 24,
  dripPrice: 280,
  dripFitMin: 120,
  dripMin: 20,
  flushMin: 15,
  flushL: 5,
  rackDays: 35,
  rackL: 2,
  rackWh: 960,
  rackMin: 6,
  rackFitMin: 150,
  rackPrice: 500,
  feedPrice: 20,

  propertyM2: 2000,
  homeM2: 400,
  bedM2: 10,
  ogorod: false,
  soilCycles: true,
  soilCare: true,
  residueArea: 20,
  feedArea: 50,
  orchard: false,
  appleArea: 40,
  berryArea: 12,
  appleCost: 140,
  berryCost: 60,
  appleKg: 24,
  berryKg: 6,
  appleName: 'apple trees',
  berryName: 'currant bushes',
  gardenHours: 0,
  rowsM2: 600,
  rowBatch: 50,
  plotLimit: 12,
  markMin: 70,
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
  dryBatch: 12,
  dryDays: 450,
  dryMin: 45,
  dryWh: 1200,
  dryCost: 2,
  weeklyMeals: true,
  dailyKcal: 2000,
  dailyProtein: 50,
  dailyFat: 70,
  dailyVeg: 400,
  preserveSurplus: true,
  jars: 0,
  jarPrice: 2,
  jarBatch: 4,
  jarMin: 60,
  jarFuel: 1,
  jarDays: 240,
  help: 110,
  restFirst: true,
  enoughPercent: 95,
  mentalLoad: true,
  attentionLimit: 4,
  quietMin: 60,
  strainDays: 3,
  rest: 45,
  seasonChance: 0,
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
  upkeep: 'Household infrastructure and sanitation',
  wellCase: 'Well scenario',
  drinking: 'Opening drinking supply · L',
  drinkUse: 'Drinking share of daily allowance · L',
  drinkTank: 'Separate drinking tank · L',
  usdGrosz: 'Exchange assumption · groszy per USD',
  labCost: 'Lab test · zł',
  testDays: 'Lab turnaround · days',
  filterCost: 'Treatment · zł',
  filterLife: 'Cartridge capacity · L',
  cartridgeCost: 'Replacement cartridge · zł',
  boreCost: 'New bore · zł',
  boreDays: 'Drilling · days',
  boreChance: 'New bore passes · %',
  greyArea: 'Greywater area · m² within house allocation',
  wasteCapacity: 'Sealed toilet tank · L',
  truckDays: 'Pump-out lead time · days',
  truckCost: 'Pump-out truck · zł',
  toiletCost: 'Composting toilet · zł',
  toiletLimit: 'Toilet service interval · person-days',
  toiletService: 'Container service · zł',
  pestRisk: 'Kitchen pests · base per 1,000 days',
  pestCost: 'Rodent control · zł',
  screenCost: 'Screens and sealing · zł',
  intrusionRisk: 'Yard entries per 1,000 days',
  fenceCost: 'Garden fence and gate · zł',
  heatLife: 'Heater service interval · cold nights',
  heatService: 'Heater service · zł',
  heatRepair: 'Heater repair · zł',
  heatWh: 'Backup heat · Wh per bundle',
  voltageChance: 'Voltage swing on live mains · %',
  guardCost: 'Voltage protection · zł',
  guardLife: 'Swings per protector',
  batteryPrice: 'Battery replacement · zł/kWh',

  partPrice: 'Spare · zł',
  spareDays: 'Spare delivery · days',
  shipping: 'Postage per spare · zł',
  orderMin: 'Order spare · min',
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
  panelWh: 'Solar kit · Wh on dry days',
  panelPrice: 'Solar kit · zł',
  panelMin: 'Solar kit · minutes',
  valvePrice: 'Valve kit · zł',
  valveWh: 'Valve run · Wh',
  valveRuns: 'Runs per valve service',
  gravityCapacity: 'Gravity tank · L',
  gravityBeds: 'Gravity outlets · beds',
  gravityDoses: 'Gravity doses before clogging',
  gravityPrice: 'Gravity kit · zł',
  gravityFitMin: 'Fit gravity kit · min',
  fuel: 'Fuel bundles',
  fuelPrice: 'Ten bundles · zł',
  boards: 'Boards',
  storeBoards: 'Store · boards',
  storeWh: 'Store drill · Wh',
  storeFrameMin: 'Store frame · min',
  storeHandMin: 'Store hand work · min',
  storeSession: 'Store work per session · min',
  load: 'Boards per load',
  parts: 'Spares',
  neighbourParts: 'Neighbour · starting spares',
  neighbourWear: 'Neighbour · days between repairs',
  neighbourDays: 'Spare loan · days',
  exchangeMin: 'Spare exchange · min',
  wear: 'Runs between faults',
  serviceWarning: 'Pump warning · runs left',
  serviceMin: 'Preventive service · min',
  bedCount: 'Starting beds',
  fieldRisks: 'Field risks and exertion',
  heavyMin: 'Heavy field day · min',
  weedDays: 'Days between weeding',
  weedMin: 'Weeding · min per bed',
  patchChance: 'Wilting patch · daily % while growing',
  backyard: 'Use The Self-Sufficient Backyard',
  onlineGarden: 'Study gardening online',
  practicalSkills: 'Practise garden skills',
  practiceDays: 'Reviewed workdays to master a task',
  practicePercent: 'Active time saved · %',
  inspectMin: 'Check notes · min',
  reviewMin: 'Review a job · min',
  mulchMin: 'Mulch one bed · min',
  mulchDays: 'Extra days before weeds',
  rowPrice: 'Push seeder and wheel hoe · zł',
  rowFit: 'Assemble tools · min',
  sowMin: 'Sow bean rows · min per bed',
  testMin: 'Check seed plate · min',
  skipChance: 'Unchecked plate jam · %',
  hoeSetup: 'Set wheel hoe · min per day',
  hoeMin: 'Wheel hoe and hand finish · min per bed',
  smartGarden: 'Buy drip lines and a spinach rack',
  dripBeds: 'Drip line capacity · beds',
  dripRuns: 'Passes per flush',
  dripPrice: 'Drip lines · zł',
  dripFitMin: 'Fit lines · min',
  dripMin: 'Move and run lines · min',
  flushMin: 'Flush filter · min',
  flushL: 'Filter rinse · L',
  rackDays: 'Spinach growing cycle · days',
  rackL: 'Spinach water · L/day',
  rackWh: 'Rack lights · Wh/day',
  rackMin: 'Tend rack · min',
  rackFitMin: 'Build rack · min',
  rackPrice: 'Rack and lights · zł',
  feedPrice: 'Spinach seed and feed per cycle · zł',
  annualGarden: 'Grow for a full year',
  propertyM2: 'Property · m²',
  homeM2: 'House and access · m²',
  bedM2: 'Bed with paths · m²',
  ogorod: 'Open rows and up to 20 beds per person',
  soilCycles: 'Track open-row fertility',
  soilCare: 'Rotate and compost on autopilot',
  residueArea: 'Residues per compost batch · m²',
  feedArea: 'Open ground per compost batch · m²',
  orchard: 'Grow fruit trees and berry bushes',
  appleArea: 'Trees · m²',
  berryArea: 'Bushes · m²',
  appleCost: 'Trees · zł',
  berryCost: 'Bushes · zł',
  appleKg: 'Mature trees · kg',
  berryKg: 'Mature bushes · kg',
  appleName: 'Fruit trees',
  berryName: 'Berry bushes',
  gardenHours: 'Open rows · garden hours per week (0 disables pacing)',
  rowsM2: 'Open rows per person · m²',
  rowBatch: 'Row section · m²',
  plotLimit: 'Bed expansion limit',
  markMin: 'Mark another bed · min',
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
  weeklyMeals: 'Plan mixed weekly meals',
  dailyKcal: 'Energy · kcal/person/day',
  dailyProtein: 'Protein · g/person/day',
  dailyFat: 'Fat · g/person/day',
  dailyVeg: 'Vegetables · g/person/day',
  preserveSurplus: 'Save surplus tomatoes for winter',
  jars: 'Empty jars · 1 kg each',
  jarPrice: 'One jar · zł',
  jarBatch: 'Preserving batch · kg',
  jarMin: 'Preserving · min/batch',
  jarFuel: 'Preserving · bundles/batch',
  jarDays: 'Preserved shelf life · game days',
  dryBatch: 'Dryer batch · kg',
  dryDays: 'Dried shelf life · game days',
  dryMin: 'Drying work · min/batch',
  dryWh: 'Drying · Wh/kg',
  dryCost: 'Drying and packing · zł/kg',
  storage: 'Pantry room · kg',
  help: 'Help a neighbour · min',
  restFirst: 'Protect evenings before expanding',
  enoughPercent: 'Pause optional upgrades at · % per need',
  mentalLoad: 'Track mental load',
  attentionLimit: 'Responsibilities before overload',
  quietMin: 'Free time to switch off · min',
  strainDays: 'Busy evenings before stress builds',
  rest: 'Film length · min',
  seasonChance: 'Seasonal events · annual % per type',
  rainChance: 'Rain chance · %',
  outage: 'Outage chance · %',
  signalLoss: 'Signal loss · %',
}
export function limits(k: keyof Config) {
  const max: Partial<Record<keyof Config, number>> = {
    wellCase: 3,
    boreChance: 100,
    voltageChance: 100,
    pestRisk: 1000,
    intrusionRisk: 1000,
    people: 10,
    gardenHours: 168,
    minutes: 900,
    spareDays: 365,
    bedCount: 12,
    plotLimit: 120,
    soil: 3,
    plantingEnd: 31,
    outage: 100,
    signalLoss: 100,
    enoughPercent: 100,
    patchChance: 100,
    practicePercent: 50,
    practiceDays: 30,
    skipChance: 100,
    seasonChance: 100,
    rainChance: 100,
    cropDays: 240,
  }
  return [
    [
      'drinkUse',
      'drinkTank',
      'testDays',
      'boreDays',
      'truckDays',
      'toiletLimit',
      'heatLife',
      'guardLife',
      'wasteCapacity',
      'filterLife',
      'usdGrosz',
      'heatWh',
      'people',
      'quietMin',
      'strainDays',
      'attentionLimit',
      'minutes',
      'tank',
      'use',
      'wash',
      'pumpL',
      'pumpWh',
      'laptopWh',
      'valveWh',
      'valveRuns',
      'gravityCapacity',
      'gravityBeds',
      'gravityDoses',
      'gravityFitMin',
      'wear',
      'panelMin',
      'neighbourWear',
      'neighbourDays',
      'exchangeMin',
      'spareDays',
      'orderMin',
      'serviceMin',
      'serviceWarning',
      'bedCount',
      'weedDays',
      'practiceDays',
      'inspectMin',
      'reviewMin',
      'hoeMin',
      'sowMin',
      'testMin',
      'weedMin',
      'heavyMin',
      'plotLimit',
      'rowBatch',
      'bedM2',
      'residueArea',
      'feedArea',
      'appleArea',
      'berryArea',
      'appleKg',
      'berryKg',
      'propertyM2',
      'markMin',
      'frameBoards',
      'storeBoards',
      'storeFrameMin',
      'storeHandMin',
      'storeSession',
      'compostDays',
      'plantingEnd',
      'cropDays',
      'bedWater',
      'dripBeds',
      'dripRuns',
      'rackDays',
      'dripMin',
      'help',
      'rest',
      'clearMin',
      'jarBatch',
      'jarMin',
      'jarDays',
      'dryBatch',
      'dryDays',
      'dryMin',
      'dryWh',
      'dailyKcal',
      'dailyProtein',
      'dailyFat',
      'dailyVeg',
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
  if (mode !== 'home') cfg.upkeep = false
  if (cfg.upkeep && cfg.greyArea > cfg.homeM2)
    throw Error('Greywater area exceeds the house allocation.')
  if (cfg.water > cfg.tank || cfg.charge > cfg.capacity || cfg.groceries > cfg.storage)
    throw Error('Starting supplies exceed capacity.')
  const space = Math.floor((cfg.propertyM2 - cfg.homeM2) / cfg.bedM2)
  if (space < cfg.bedCount) throw Error('Starting beds do not fit this property.')
  if (cfg.ogorod) cfg.annualGarden = true
  cfg.plotLimit = Math.min(cfg.plotLimit, space, cfg.ogorod ? 20 * cfg.people : 120)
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
    field: fieldJournal(),
    practice: practicalJournal(),
    course: courseState(),
    tech: gardenKit(),
    coverage: ledger(),
    panel: false,
    cash: cfg.cash,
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
    heat: Math.max(0, Math.ceil((10 - temp) / 6) + (s.cfg.house ? 0 : 1) - (s.insulated ? 1 : 0)),
  }
}
export function stock(s: State) {
  return s.portions + s.food.reduce((n, x) => n + x.kg, 0)
}
export type Entry = {
  day: number
  text: string
  kind: 'morning' | 'event' | 'action' | 'ai' | 'private' | 'season' | 'plan' | 'status' | 'chapter'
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
export function remove(s: State, kg: number) {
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
    : s.food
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
