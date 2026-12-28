export const stages = {
  soil: 'Understanding My Soil',
  calendar: 'The Garden Calendar',
  failure: 'The Failed Harvest',
  seeds: 'Saving Seed',
}
export type Stage = keyof typeof stages
export const sites = { lane: 'Willow lane', hill: 'Birch hill', yard: 'Old yard' }
export type Site = keyof typeof sites
const defaults = {
  place: 'Willow lane',
  player: 'My diary',
  neighbor: 'Ania',
  plotA: 'Gate',
  plotB: 'Shed',
  firstCrop: 'Peas',
  secondCrop: 'Beans',
  lot: 'Blue',
  otherLot: 'Gold',
  soilA: 50,
  soilB: 100,
  baseKg: 16,
  secondKg: 8,
  last: 11,
  clear: 1,
  deadline: 12,
  duration: 6,
  endWeek: 20,
  earlyLoss: 25,
  loss: 50,
  demand: 24,
  stock: 4,
  tradeKg: 6,
  price: 3,
  testCost: 8,
  seedPrice: 12,
  labelLost: false,
  testMin: 15,
  checkMin: 10,
  clearMin: 30,
  moveMin: 60,
  countMin: 15,
  tradeMin: 90,
  tagMin: 5,
  registerMin: 15,
}
export type Config = typeof defaults
const changes: Record<Site, Partial<Config>> = {
  lane: {},
  hill: { soilA: 100, soilB: 50, last: 10, loss: 75, labelLost: true },
  yard: { soilA: 75, soilB: 75, last: 12, loss: 100, stock: 2, labelLost: true },
}
export const labels: Record<keyof Config, string> = {
  place: 'Property name',
  player: 'My name',
  neighbor: 'Neighbour',
  plotA: 'Plot A',
  plotB: 'Plot B',
  firstCrop: 'First crop',
  secondCrop: 'Second crop',
  lot: 'My lot ID',
  otherLot: 'Other lot ID',
  soilA: 'Plot A · potential %',
  soilB: 'Plot B · potential %',
  baseKg: 'First bed · kg at full potential',
  secondKg: 'Second crop · kg',
  last: 'Final picking week',
  clear: 'Whole weeks to clear',
  deadline: 'Last sowing week',
  duration: 'Second crop · weeks needed',
  endWeek: 'Season ends · week',
  earlyLoss: 'Early clearing loss %',
  loss: 'Harvest loss %',
  demand: 'Kitchen target · kg',
  stock: 'Stored food · kg',
  tradeKg: 'Help in exchange for kg',
  price: 'Shop · zł per kg',
  testCost: 'Report · zł each',
  seedPrice: 'Replacement packet · zł',
  labelLost: 'Outer label lost over winter',
  testMin: 'One report · min',
  checkMin: 'Check dates · min',
  clearMin: 'Clear bed · min',
  moveMin: 'Prepare alternate bed · min',
  countMin: 'Count food · min',
  tradeMin: 'Help neighbour · min',
  tagMin: 'Label packet · min',
  registerMin: 'Make duplicate record · min',
}
export const keys = Object.keys(labels) as (keyof Config)[]
export function preset(id: Site): Config {
  return { ...defaults, place: sites[id], ...changes[id] }
}
export function limits(k: keyof Config) {
  if (['last', 'deadline', 'endWeek', 'duration'].includes(k)) return [1, 52]
  if (k === 'clear') return [0, 52]
  if (['soilA', 'soilB', 'earlyLoss', 'loss'].includes(k)) return [0, 100]
  return [0, 10000]
}
export function validate(c: Config) {
  for (const k of keys) {
    const v = c[k]
    const [min, max] = limits(k)
    if (
      typeof v !== typeof defaults[k] ||
      (typeof v === 'string' && (!v.trim() || v.length > 48)) ||
      (typeof v === 'number' && (!Number.isInteger(v) || v < min || v > max))
    )
      throw Error('Check ' + labels[k])
  }
  if (c.last > c.endWeek) throw Error('The first picking schedule must fit within the season.')
  if (c.plotA.trim() === c.plotB.trim() || c.lot.trim() === c.otherLot.trim())
    throw Error('Use distinct plot names and distinct lot IDs.')
}
