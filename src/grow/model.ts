export const starts = { sill: 'The kitchen', desk: 'The study', attic: 'The spare room' }
export type Start = keyof typeof starts

export const books = {
  waterBook: [
    'Water and air around roots',
    'A limp leaf leaves two questions open. Is there water around the roots? Can air get in? Check below the crust. In this pot a quick pour mostly wets the surface. A slow soak reaches deeper. Emptying the outer pot releases standing water. Check again tomorrow before repeating.',
  ],
  lightBook: [
    'A seat by the glass',
    'Track the shape of new growth. In this room the bright window helps a seedling grow, but the glass heats up during a hot spell. Moving back reduces heat and evaporation. Look at tomorrow’s weather and compare two mornings.',
  ],
  foodBook: [
    'When leaves turn pale',
    'Check root conditions first. In this experiment a small nutrient reserve is consumed during growth. Once it runs low, new growth slows. Excess feed also stresses the roots. The pot label lets you estimate the reserve before adding more.',
  ],
} as const
export type Book = keyof typeof books
export const labels = {
  probe: 'Feel below the surface',
  water: 'Water the plant',
  soak: 'Water slowly and deeply',
  drain: 'Empty the outer pot',
  window: 'Move to the bright window',
  shade: 'Move back into the room',
  check: 'Check the pot label and feeding record',
  feed: 'Add a measure of feed',
  waterBook: books.waterBook[0],
  lightBook: books.lightBook[0],
  foodBook: books.foodBook[0],
  night: 'Finish today',
}
export type Action = keyof typeof labels
export const cost: Record<Action, number> = {
  probe: 5,
  water: 5,
  soak: 15,
  drain: 10,
  window: 5,
  shade: 5,
  check: 5,
  feed: 5,
  waterBook: 20,
  lightBook: 15,
  foodBook: 15,
  night: 0,
}
export type Plant = {
  day: number
  minutes: number
  water: number
  surface: number
  roots: number
  food: number
  growth: number
  health: number
  bright: boolean
  stress: number
  learned: Book[]
  today: Action[]
  entry: string
  causes: string[]
}
export function begin(start: Start): Plant {
  return {
    day: 1,
    minutes: 45,
    water: { sill: 14, desk: 96, attic: 48 }[start],
    surface: 23,
    roots: 72,
    food: start === 'attic' ? 12 : 49,
    growth: 0,
    health: 85,
    bright: false,
    stress: start === 'attic' ? 0 : 1,
    learned: [],
    today: [],
    causes: [],
    entry:
      'Three weeks until I leave this little plant with Ania. I want to give her a sturdy seedling. I can spare 45 minutes each morning.',
  }
}
export function weather(day: number) {
  const heat = [5, 6, 13, 14, 15, 19].includes(day)
  const cloudy = [3, 4, 9, 10, 16, 18].includes(day)
  return {
    sky: heat ? 'Hot sunshine' : cloudy ? 'Overcast' : 'Clear',
    temp: heat ? 29 : cloudy ? 17 : 21,
    light: cloudy ? 3 : 6,
  }
}
export function conditions(p: Plant) {
  const w = weather(p.day)
  return { temperature: w.temp + (p.bright ? 4 : 0), light: w.light * (p.bright ? 1 : 0.5) }
}
export function observe(p: Plant) {
  if (p.health <= 0) return 'The stem has folded. No living leaves remain.'
  const posture = p.stress ? 'The leaves hang low.' : 'The leaves are standing up.'
  const color =
    p.food < 14
      ? ' The new leaves look pale.'
      : p.health < 55
        ? ' The edges are turning brown.'
        : ''
  const size =
    p.growth >= 60
      ? ' I counted three new pairs of leaves.'
      : p.growth >= 36
        ? ' Two new pairs of leaves.'
        : p.growth >= 15
          ? ' A new pair has opened.'
          : ''
  return posture + color + size
}
export function finish(p: Plant) {
  if (p.health <= 0) return 'The seedling died on day ' + p.day + '.'
  if (p.day > 21)
    return p.growth >= 50 && p.health >= 65 && p.roots >= 55 && !p.stress
      ? 'Three weeks later, I handed Ania a sturdy seedling.'
      : 'Three weeks later, it’s alive, but it still needs care.'
}
export function choices(p: Plant): Action[] {
  if (finish(p)) return []
  const used = (...ids: Action[]) => ids.some((id) => p.today.includes(id))
  const options: Action[] = ['probe']
  if (!used('water', 'soak')) {
    options.push('water')
    if (p.learned.includes('waterBook')) options.push('soak')
  }
  if (p.learned.includes('waterBook')) options.push('drain')
  if (!used('window', 'shade')) {
    if (!p.bright) options.push('window')
    else if (p.learned.includes('lightBook')) options.push('shade')
  }
  if (p.learned.includes('foodBook')) options.push('check', 'feed')
  for (const id of Object.keys(books) as Book[]) if (!p.learned.includes(id)) options.push(id)
  options.push('night')
  return options.filter((id) => !used(id) && cost[id] <= p.minutes)
}
const bound = (value: number) => Math.max(0, Math.min(100, value))

// Teaching indices, not crop-specific rates or a calibrated plant model.
function overnight(p: Plant): Plant {
  const { temperature, light } = conditions(p)
  const hot = temperature > 30
  const transferred = Math.floor(p.surface / 6)
  const moisture = bound(p.water + transferred)
  const dry = moisture < 24,
    wet = moisture > 83
  const hungry = p.food < 14,
    excess = p.food > 85
  const causes: string[] = []
  if (dry) causes.push('dry root zone')
  if (wet) causes.push('waterlogged roots')
  if (hot) causes.push('heat near the glass')
  if (excess) causes.push('excess feed')
  if (hungry) causes.push('low nutrient reserve')
  if (light < 3) causes.push('low light')
  const stress = dry || wet || hot || excess ? p.stress + 1 : Math.max(0, p.stress - 1)
  const roots = bound(p.roots + (wet ? -12 : dry ? -7 : excess ? -6 : 4))
  const health = bound(
    p.health + (dry || wet || hot || excess ? -Math.min(22, 5 + stress * 3) : roots < 35 ? -4 : 3),
  )
  const gain =
    health === 0 || stress > 0 ? 0 : Math.round((light * (hungry ? 0.3 : 1) * roots) / 100)
  const next = {
    ...p,
    day: p.day + 1,
    minutes: 45,
    today: [],
    roots,
    stress,
    health,
    causes,
    growth: p.growth + gain,
    food: bound(p.food - 1 - Math.ceil(gain / 3)),
    surface: bound(p.surface - transferred - (hot ? 36 : 22)),
    water: bound(moisture - 5 - Math.ceil(light) - (hot ? 9 : 0) - Math.floor(p.growth / 25)),
  }
  return { ...next, entry: observe(next) }
}
export function act(p: Plant, id: Action): Plant {
  if (!choices(p).includes(id)) throw Error('Unavailable action: ' + id)
  if (id === 'night') return overnight(p)
  const n = { ...p, minutes: p.minutes - cost[id], today: [...p.today, id] }
  switch (id) {
    case 'probe':
      n.entry =
        p.water < 24
          ? 'Dry even below the surface.'
          : p.water > 83
            ? 'Sodden underneath. My finger came out muddy.'
            : p.water < 40
              ? 'Just a trace of moisture below the surface.'
              : 'The soil underneath feels damp.'
      break
    case 'water':
      n.surface = bound(p.surface + 56)
      n.water = bound(p.water + 9)
      n.entry = 'I poured a little over the top. The surface darkened.'
      break
    case 'soak':
      n.water = bound(p.water + 37)
      n.surface = 65
      n.entry = 'I watered slowly, pausing between pours.'
      break
    case 'drain':
      n.water = Math.min(60, p.water)
      n.entry = p.water > 60 ? 'I tipped the collected water away.' : 'Nothing came out.'
      break
    case 'window':
    case 'shade':
      n.bright = id === 'window'
      n.entry = 'I moved the pot. ' + conditions(n).temperature + '°C here.'
      break
    case 'check':
      n.entry =
        'Estimated reserve: ' + (p.food < 14 ? 'low' : p.food > 60 ? 'high' : 'adequate') + '.'
      break
    case 'feed':
      n.food = bound(p.food + 35)
      n.entry = 'One measure mixed in. I marked the date.'
      break
    default:
      n.learned = [...p.learned, id]
      n.entry = 'Read “' + books[id][0] + '”. ' + books[id][1]
  }
  return n
}
export function run(start: Start, path: Action[]) {
  return path.reduce(act, begin(start))
}

export function reflection(p: Plant) {
  if (p.day === 1) return p.entry
  if (p.stress >= 3)
    return 'Another morning like this. I keep wanting to do more. What have I actually checked?'
  if (p.day === 2) return 'I almost repeated yesterday’s routine without looking at the pot.'
  if (p.day === 5)
    return 'The glass felt warm when I drew the curtains. I wonder how much the temperature changes across this room.'
  if (p.day === 8)
    return 'One week down. I turned back to my first sketch to see whether anything had changed.'
  if (p.day === 14)
    return 'A week left. I want to leave Ania a few things to look for, so she can decide for herself.'
  if (p.day === 21) return 'Last morning. What would I tell Ania about this particular pot?'
  if (p.food < 14 && !p.learned.includes('foodBook'))
    return 'The color worries me. I think I saw something about that in one of the guides.'
  if (p.surface < 25 && p.today.length === 0)
    return 'There’s that dry crust again. I wonder what it’s like underneath.'
  return 'I have a novel waiting on the kitchen table. I can leave the pot alone today if it looks all right.'
}
