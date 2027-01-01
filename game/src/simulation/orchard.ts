import { land } from './ogorod.ts'
import { weather, type State } from './state.ts'
import { cashReserve } from './variety.ts'

export function fruitPlan(people: number) {
  return {
    orchard: true,
    appleName: people === 1 ? 'apple tree' : 'apple trees',
    appleArea: 20 * people,
    appleCost: 70 * people,
    appleKg: 10 * people,
    berryArea: 12,
    berryCost: 60,
  }
}
const kinds = ['berry', 'apple'] as const
type Kind = (typeof kinds)[number]
function planting() {
  return { planted: 0, pruned: 0, dry: 0, stress: 0, ripe: 0, picked: 0, eaten: 0, lost: 0 }
}
export function fruitState() {
  return {
    apple: planting(),
    berry: planting(),
    bowl: null as null | { kind: Kind; left: number; expires: number },
  }
}
function spec(s: State, k: Kind) {
  const c = s.cfg
  return k === 'apple'
    ? {
        name: c.appleName,
        area: c.appleArea,
        cost: c.appleCost,
        kg: c.appleKg,
        wait: 2,
        month: 8,
        plant: 150,
        prune: 60,
        life: 25,
      }
    : {
        name: c.berryName,
        area: c.berryArea,
        cost: c.berryCost,
        kg: c.berryKg,
        wait: 1,
        month: 6,
        plant: 90,
        prune: 35,
        life: 4,
      }
}
type Add = (
  id: string,
  label: string,
  min: number,
  work: () => string,
  why?: string | false,
  cost?: number,
) => void
export function fruitActions(s: State, add: Add) {
  const w = weather(s),
    f = s.fruit
  for (const k of kinds) {
    const p = f[k],
      a = spec(s, k)
    if (!p.planted) {
      if (w.month === 3 || w.month === 9)
        add(
          'fruit:plant:' + k,
          'Plant ' + a.name + ' · ' + a.area + ' m²',
          a.plant - (s.course.skills.includes(k === 'apple' ? 14 : 15) ? 15 : 0),
          () => {
            p.planted = w.year
            return 'I planted ' + a.name + '. First possible harvest · ' + (w.year + a.wait) + '.'
          },
          !s.cfg.shop
            ? 'Need nursery stock'
            : land(s).remaining < a.area
              ? 'Too little free land'
              : '',
          a.cost,
        )
      continue
    }
    if (w.year > p.planted && w.month < 3 && w.month >= 1 && p.pruned !== w.year)
      add('fruit:prune:' + k, 'Prune ' + a.name, a.prune, () => {
        p.pruned = w.year
        return 'I thinned ' + a.name + ' before spring growth.'
      })
    if (p.ripe && !f.bowl) {
      const n = Math.min(p.ripe, Math.min(a.life, 7) * s.cfg.people)
      add('fruit:pick:' + k, 'Pick ' + a.name + ' · ' + n + ' servings', 10 + n * 2, () => {
        p.ripe -= n
        p.picked += n
        f.bowl = { kind: k, left: n, expires: s.day + a.life }
        return (
          'I picked ' + n + ' servings of ' + a.name + '. We have ' + a.life + ' days to eat them.'
        )
      })
    }
  }
}
export function closeFruit(
  s: State,
  away: boolean,
  events: string[],
  w: ReturnType<typeof weather>,
) {
  const f = s.fruit
  let eaten = 0
  if (f.bowl) {
    const b = f.bowl
    eaten = away ? 0 : Math.min(s.cfg.people, b.left)
    b.left -= eaten
    f[b.kind].eaten += eaten
    if (b.left && b.expires <= s.day + 1) {
      f[b.kind].lost += b.left
      events.push(b.left + ' fruit servings spoiled.')
      f.bowl = null
    }
    if (!b.left) f.bowl = null
  }
  for (const k of kinds) {
    const p = f[k]
    if (!p.planted) continue
    const a = spec(s, k)
    if (w.month === 0 && w.day === 1) {
      p.stress = 0
      p.dry = 0
    }
    if (w.month >= 3 && w.month < a.month) {
      if (w.spell === 'frost' && w.year >= p.planted + a.wait) {
        p.stress += 15
        events.push('Frost caught the blossom on ' + a.name + '.')
      }
      p.dry = w.rain ? 0 : p.dry + 1
      if (p.dry > 5) p.stress++
    }
    if (w.month === a.month && w.day === 1 && w.year >= p.planted + a.wait) {
      const age = w.year - p.planted - a.wait
      const maturity = Math.min(1, 0.5 + age * 0.25)
      const care = p.pruned === w.year ? 1 : 0.7
      p.ripe = Math.floor(5 * a.kg * maturity * care * Math.max(0.4, 1 - p.stress * 0.02))
      if (p.ripe) events.push(a.name + ' ready. Pick small batches this month.')
    }
    if (w.month === a.month && p.ripe && w.bill) {
      p.lost += p.ripe
      events.push(a.name + ' · ' + p.ripe + ' servings left unpicked.')
      p.ripe = 0
    }
  }
  return eaten
}
export function tendFruit(s: State, attempt: (id: string, reason?: string) => boolean) {
  const w = weather(s)
  for (const k of kinds) {
    const p = s.fruit[k],
      a = spec(s, k)
    if (p.ripe && !s.fruit.bowl && attempt('fruit:pick:' + k, 'I picked what we could eat.')) return
    if (
      (w.month === 3 || w.month === 9) &&
      !p.planted &&
      s.cash >= cashReserve(s) + a.cost &&
      land(s).remaining >= a.area &&
      s.left >= a.plant + 90 &&
      attempt('fruit:plant:' + k, 'I left room for mature plants.')
    )
      return
    if (
      (w.month === 1 || w.month === 2) &&
      p.planted &&
      p.pruned !== w.year &&
      s.left >= a.prune + 90 &&
      attempt('fruit:prune:' + k, 'I checked the branches.')
    )
      return
  }
}
export function fruitLines(s: State) {
  const year = weather(s).year
  return [
    'Orchard · ' + land(s).orchard + ' m² · ' + land(s).remaining + ' m² free',
    ...kinds.map((k) => {
      const a = spec(s, k),
        p = s.fruit[k]
      if (!p.planted)
        return a.name + ' · ' + a.area + ' m² · ' + a.cost + ' zł · plant in April or October'
      return (
        a.name +
        ' · ' +
        (k === 'apple' ? 'September' : 'July') +
        ' · planted ' +
        p.planted +
        ' · ' +
        (year < p.planted + a.wait
          ? 'first crop ' + (p.planted + a.wait)
          : p.pruned === year
            ? 'pruned'
            : 'unpruned') +
        ' · ' +
        p.ripe +
        ' ready · ' +
        p.eaten +
        ' eaten · ' +
        p.lost +
        ' lost'
      )
    }),
    '200 g servings since planting · ' +
      (s.fruit.bowl?.left ?? 0) +
      ' in the bowl. Prune in February or March.',
  ]
}
