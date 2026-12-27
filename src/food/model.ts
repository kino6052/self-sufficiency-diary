export const crops = ['potato', 'bean', 'carrot', 'tomato'] as const
export type Crop = (typeof crops)[number]
type Basket = Record<Crop, number>
export const months = [
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
  'January',
  'February',
]
export const homes = {
  solo: { name: 'One person', people: 1, beds: 8, rate: 1 },
  pair: { name: 'Two people', people: 2, beds: 12, rate: 1 },
  lean: { name: 'Poor harvest', people: 1, beds: 8, rate: 0.65 },
}
export type Home = keyof typeof homes
export const foods = {
  potato: {
    name: 'Potatoes',
    month: 6,
    yield: 28,
    life: 9,
    capacity: 80,
    kcal: 770,
    protein: 20,
    price: 3,
    basket: [2, 8, 2, 1, 1],
  },
  bean: {
    name: 'Dry beans',
    month: 6,
    yield: 3,
    life: 15,
    capacity: 24,
    kcal: 3300,
    protein: 230,
    price: 14,
    basket: [1, 1, 1, 0, 0],
  },
  carrot: {
    name: 'Carrots',
    month: 7,
    yield: 24,
    life: 6,
    capacity: 36,
    kcal: 410,
    protein: 9,
    price: 4,
    basket: [1, 4, 1, 0, 1],
  },
  tomato: {
    name: 'Tomatoes',
    month: 5,
    yield: 20,
    life: 1,
    capacity: 16,
    kcal: 180,
    protein: 9,
    price: 9,
    basket: [0, 3, 0, 1, 0],
  },
}
type Flow = {
  open: number
  harvest: number
  lost: number
  used: number
  bought: number
  close: number
}
export type Row = { index: number; foods: Record<Crop, Flow> }
export type Action =
  | `+${Crop}`
  | `-${Crop}`
  | 'audit'
  | 'preserve'
  | 'fresh'
  | 'cellar'
  | 'basic'
  | 'start'
  | 'next'
  | 'year'
  | 'replan'
export type State = {
  home: Home
  beds: Basket
  audited: boolean
  preserve: boolean
  cellar: boolean
  history: Row[]
  estimate?: ReturnType<typeof totals>
  previous?: ReturnType<typeof totals>
  path: Action[]
}
export function begin(home: Home): State {
  return {
    home,
    beds: { potato: 0, bean: 0, carrot: 0, tomato: 0 },
    audited: false,
    preserve: false,
    cellar: false,
    history: [],
    path: [],
  }
}
export function need(p: State, c: Crop) {
  const [open, purchased, left, given, discarded] = foods[c].basket
  return (
    (p.audited ? open + purchased - left - given - discarded : purchased) * homes[p.home].people
  )
}
export function space(p: State) {
  return homes[p.home].beds - Object.values(p.beds).reduce((a, b) => a + b, 0)
}
export function harvest(p: State, c: Crop) {
  return Math.floor(p.beds[c] * foods[c].yield * homes[p.home].rate)
}
export function options(p: State): Action[] {
  if (p.history.length) return p.history.length < 24 ? ['next', 'year', 'replan'] : ['replan']
  const ids: Action[] = []
  if (!p.audited) ids.push('audit')
  for (const c of crops) {
    if (space(p) > 0) ids.push(('+' + c) as Action)
    if (p.beds[c]) ids.push(('-' + c) as Action)
  }
  if (p.beds.tomato || p.preserve) ids.push(p.preserve ? 'fresh' : 'preserve')
  if (p.beds.potato || p.beds.carrot || p.cellar) ids.push(p.cellar ? 'basic' : 'cellar')
  ids.push('start')
  return ids
}
type Batch = { expires: number; kg: number }
function stock(lots: Batch[]) {
  return lots.reduce((a, b) => a + b.kg, 0)
}
function month(p: State, c: Crop, i: number, lots: Batch[]): Flow {
  const f = foods[c]
  const open = stock(lots)
  while (lots.length && lots[0].expires <= i) lots.shift()
  const picked = i % 12 === f.month ? harvest(p, c) : 0
  const demand = need(p, c)
  let used = 0
  for (const lot of lots) {
    const amount = Math.min(lot.kg, demand - used)
    used += amount
    lot.kg -= amount
  }
  const fresh = Math.min(demand - used, picked)
  used += fresh
  const extra = picked - fresh
  const root = c === 'potato' || c === 'carrot'
  const cap = f.capacity * (root && p.cellar ? 2 : 1)
  const life = root && !p.cellar ? 3 : c === 'tomato' && p.preserve ? 10 : f.life
  const stored = c === 'tomato' ? (p.preserve ? Math.floor(extra * 0.8) : 0) : extra
  if (stored) lots.push({ kg: Math.min(stored, Math.max(0, cap - stock(lots))), expires: i + life })
  const close = stock(lots)
  return {
    open,
    harvest: picked,
    lost: open + picked - used - close,
    used,
    bought: demand - used,
    close,
  }
}
export function project(p: State): Row[] {
  const lots: Record<Crop, Batch[]> = { potato: [], bean: [], carrot: [], tomato: [] }
  return Array.from({ length: 24 }, (_, index) => {
    const flows = {} as Row['foods']
    for (const c of crops) flows[c] = month(p, c, index, lots[c])
    return { index, foods: flows }
  })
}
export function totals(rows: Row[]) {
  const sum = {
    harvest: 0,
    used: 0,
    bought: 0,
    lost: 0,
    cost: 0,
    kcal: 0,
    protein: 0,
    totalKcal: 0,
    totalProtein: 0,
  }
  for (const row of rows)
    for (const c of crops) {
      const f = row.foods[c],
        info = foods[c]
      sum.harvest += f.harvest
      sum.used += f.used
      sum.bought += f.bought
      sum.lost += f.lost
      sum.cost += f.bought * info.price
      sum.kcal += f.used * info.kcal
      sum.protein += f.used * info.protein
      sum.totalKcal += (f.used + f.bought) * info.kcal
      sum.totalProtein += (f.used + f.bought) * info.protein
    }
  return sum
}
export function act(p: State, id: Action): State {
  if (!options(p).includes(id)) throw Error('Unavailable action: ' + id)
  const n = { ...p, path: [...p.path, id] }
  switch (id) {
    case 'audit':
      n.audited = true
      break
    case 'preserve':
    case 'fresh':
      n.preserve = id === 'preserve'
      break
    case 'cellar':
    case 'basic':
      n.cellar = id === 'cellar'
      break
    case 'start':
    case 'next':
    case 'year': {
      if (id === 'start') n.estimate = totals(project(p).slice(0, 12))
      n.audited = true
      const count = id === 'year' ? (p.history.length < 12 ? 12 : 24) : p.history.length + 1
      n.history = project(n).slice(0, count)
      break
    }
    case 'replan':
      if (p.history.length === 24) n.previous = totals(p.history)
      n.history = []
      break
    default: {
      const c = id.slice(1) as Crop
      n.beds = { ...p.beds, [c]: p.beds[c] + (id[0] === '+' ? 1 : -1) }
    }
  }
  return n
}
export function run(home: Home, path: Action[]) {
  return path.reduce(act, begin(home))
}

export function review(rows: Row[], crop: Crop) {
  const out = { harvest: 0, used: 0, bought: 0, lost: 0, left: 0 }
  for (const row of rows) {
    const f = row.foods[crop]
    out.harvest += f.harvest
    out.used += f.used
    out.bought += f.bought
    out.lost += f.lost
    out.left = f.close
  }
  return out
}
