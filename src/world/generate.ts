// V1. Streams are named so an extra name draw never changes a river or a harvest.
export function stream(seed: string, channel: string) {
  let state = 2166136261
  for (const ch of JSON.stringify([seed, channel]))
    state = Math.imul(state ^ ch.codePointAt(0)!, 16777619)
  return (n: number) => {
    state = (state + 0x6d2b79f5) | 0
    let z = Math.imul(state ^ (state >>> 15), 1 | state)
    z ^= z + Math.imul(z ^ (z >>> 7), 61 | z)
    return Math.floor((((z ^ (z >>> 14)) >>> 0) / 4294967296) * n)
  }
}
export type Point = { x: number; y: number }
export type Tile = 'forest' | 'meadow' | 'low' | 'water' | 'road' | 'bridge' | 'track'
export const fields = {
  player: 'My name',
  village: 'Village',
  neighbour: 'Neighbour',
  grower: 'Fruit grower',
  river: 'River',
  earlyTree: 'Early tree',
  lateTree: 'Late tree',
  crop: 'Greenhouse crop',
  ready: 'Batch ready · week',
  deadline: 'Planting deadline · week',
  batch: 'Available compost · L',
  required: 'Compost needed · L',
  cart: 'Cart capacity · L',
  trip: 'Round trip · min',
  price: 'Replacement · zł per L',
  earlyYear: 'Early tree · bearing year',
  lateYear: 'Late tree · bearing year',
  yieldKg: 'Mature tree · kg',
  capacity: 'Kitchen capacity per window · kg',
  treeCost: 'Tree price · zł',
  helpKg: 'Extra capacity with help · kg',
  width: 'Bed width · cm',
  reach: 'Reach · cm',
  path: 'Path width · cm',
  needPath: 'Required clearance · cm',
  visitMin: 'Base visit · min',
  walk: 'Tool trip · min',
  hours: 'Interruption · hours',
  battery: 'Usable reserve · Wh',
  vent: 'Vent load · W',
  pump: 'Circulation load · W',
  kit: 'Full system · zł',
  outputKg: 'Full system · kg per cycle',
  inputs: 'External inputs · zł per cycle',
  timer: 'Vent controller · zł',
  checkMin: 'Inspection · min',
  plantMin: 'Planting · min',
  pickMin: 'Picking · min',
  helpMin: 'Helping in exchange · min',
  layoutMin: 'Layout work · min',
  setupMin: 'System setup · min',
}
type Names =
  'player' | 'village' | 'neighbour' | 'grower' | 'river' | 'earlyTree' | 'lateTree' | 'crop'
export type Settings = { [K in keyof typeof fields]: K extends Names ? string : number }
export const keys = Object.keys(fields) as (keyof Settings)[]
export function bounds(k: keyof Settings) {
  if (['ready', 'deadline'].includes(k)) return [1, 52]
  if (['earlyYear', 'lateYear'].includes(k)) return [1, 5]
  if (['cart', 'required', 'width', 'needPath', 'visitMin', 'outputKg', 'yieldKg'].includes(k))
    return [1, 10000]
  return [0, 100000]
}
export function validate(c: Settings) {
  for (const k of keys) {
    const value = c[k]
    const [min, max] = bounds(k)
    if (
      keys.indexOf(k) < keys.indexOf('ready')
        ? typeof value !== 'string' || !value.trim() || value.length > 48
        : typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max
    )
      throw Error('Check ' + fields[k])
  }
  if (c.neighbour === c.grower) throw Error('Give the two neighbours different names.')
}
export function generate(input: string) {
  const seed = input.trim()
  if (!seed || seed.length > 80) throw Error('Use 1–80 characters for the world seed.')
  const land = stream(seed, 'terrain'),
    names = stream(seed, 'people'),
    weather = stream(seed, 'weather'),
    tools = stream(seed, 'tools')
  const width = 21,
    height = 13,
    road = 4 + land(5)
  let river = 7 + land(7)
  const woods = Array.from({ length: 5 }, () => ({
    x: land(width),
    y: land(height),
    radius: 2 + land(3),
  }))
  const map: Tile[][] = []
  for (let y = 0; y < height; y++) {
    const prev = river
    if (y !== road) river = Math.min(15, Math.max(5, river + land(3) - 1))
    const row: Tile[] = []
    // Horizontal bends join the previous row without a diagonal break.
    for (let x = 0; x < width; x++) {
      const wet = x === river || (y !== road && x === prev)
      const trees = woods.some((w) => (x - w.x) ** 2 + (y - w.y) ** 2 <= w.radius ** 2)
      row.push(
        y === road
          ? wet
            ? 'bridge'
            : 'road'
          : wet
            ? 'water'
            : Math.abs(x - river) <= 1
              ? 'low'
              : trees
                ? 'forest'
                : 'meadow',
      )
    }
    map.push(row)
  }
  const bridge = map[road].indexOf('bridge')
  const side = land(2) ? 1 : -1
  function lot(x: number, dy: number) {
    const y = road + dy * (1 + land(4))
    for (let j = road + dy; j !== y; j += dy) map[j][x] = 'track'
    map[y][x] = 'meadow'
    return { x, y }
  }
  const homeX = 1 + land(3),
    shopX = 17 + land(3)
  const places = {
    house: lot(homeX, side),
    orchard: lot(homeX, -side),
    glass: lot(homeX + 1, side),
    shop: lot(shopX, side),
    grower: lot(shopX, -side),
    neighbour: lot(4, -side),
  }
  const pool = ['Ania', 'Zofia', 'Jan', 'Olek', 'Ewa', 'Bartosz', 'Iga', 'Adam', 'Maja', 'Tomasz']
  const person = () => pool.splice(names(pool.length), 1)[0]
  const village =
    ['Brzoz', 'Lip', 'Sosn', 'Dęb', 'Wierzb', 'Buk'][names(6)] +
    ['owo', 'ówka', 'owice', 'in'][names(4)]
  const history: { year: number; event: string }[] = []
  const people = stream(seed, 'community')
  let repairs = 0,
    rough = 0,
    cooperative = false
  for (let year = -10; year < 0; year++) {
    if (!cooperative && repairs > 0 && people(3) === 0) {
      cooperative = true
      history.push({
        year,
        event: 'After working together on the road, local growers formed a packing group.',
      })
    }
    const rain = weather(100)
    if (rain > 65) {
      rough++
      history.push({ year, event: 'Floodwater damaged the road by the bridge.' })
    } else if (rough && rain < 38) {
      rough--
      repairs++
      history.push({ year, event: 'Residents repaired a section of the crossing.' })
    }
  }
  if (!history.length) history.push({ year: -1, event: 'The road stayed open through autumn.' })
  const years = Array.from({ length: 5 }, () => 65 + weather(56))
  const visits = years.map(
    (percent) => people(100) < (cooperative ? 85 : 55) - (percent > 100 ? 25 : 0),
  )
  const distance = shopX - homeX + Math.abs(places.house.y - road) + Math.abs(places.shop.y - road)
  const settings: Settings = {
    player: 'My diary',
    village,
    neighbour: person(),
    grower: person(),
    river: ['Biała', 'Struga', 'Olcha', 'Łąka'][names(4)],
    earlyTree: 'Summer apple',
    lateTree: 'Autumn pear',
    crop: 'Salad greens',
    ready: 4 + weather(5),
    deadline: 6,
    batch: 60 + tools(5) * 10,
    required: 80,
    cart: 30 + tools(3) * 10,
    trip: 2 * distance + rough * 6,
    price: 2,
    earlyYear: 2,
    lateYear: 3 + tools(2),
    yieldKg: 16 + tools(9),
    capacity: 20 + tools(11),
    treeCost: 40,
    helpKg: cooperative ? 18 : 12,
    width: 100 + 10 * tools(5),
    reach: 45 + tools(4) * 5,
    path: 70 + tools(5) * 10,
    needPath: 90,
    visitMin: 10,
    walk: 4 * (1 + Math.abs(places.house.y - places.glass.y)),
    hours: 2 + rough + weather(4),
    battery: 200 + tools(5) * 100,
    vent: 60 + tools(4) * 20,
    pump: 100,
    kit: 700,
    outputKg: 16,
    inputs: 40,
    timer: 120,
    checkMin: 10,
    plantMin: 60,
    pickMin: 45,
    helpMin: 60,
    layoutMin: 30,
    setupMin: 120,
  }
  validate(settings)
  return {
    version: 1 as const,
    seed,
    map,
    road,
    bridge,
    distance,
    places,
    history,
    repairs,
    rough,
    cooperative,
    visits,
    years,
    settings,
  }
}
export type World = ReturnType<typeof generate>
export function configure(w: World, changes: Partial<Settings>): World {
  const settings = { ...w.settings, ...changes }
  validate(settings)
  return { ...w, settings }
}
