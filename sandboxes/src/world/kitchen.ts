import { stream, validate, type World } from '../../../shared/world/generate.ts'
import { orchardWindows, play, type Stage } from './model.ts'
import { calendar, defaults, days } from './rota.ts'

export const equipment = {
  occupied: 0,
  batch: 5,
  batchMin: 35,
  meal: 2,
  mealMin: 15,
  daily: 105,
  life: 3,
}
export const kitchenLabels: Record<keyof typeof equipment, string> = {
  occupied: 'Space already used · kg',
  batch: 'Machine load · kg',
  batchMin: 'One load · min',
  meal: 'Daily fresh use · kg',
  mealMin: 'Meal · min',
  daily: 'Kitchen time · min per day',
  life: 'Queue limit · days',
}
type Machine = typeof equipment
type Orchard = ReturnType<typeof play>
type Action = { id: string; minutes: number; spent: number; label: string }

export function branch(w: World, start: Stage, path: string[], c = equipment) {
  const i = path.indexOf('kitchen')
  const p = play(w, start, i < 0 ? path : path.slice(0, i))
  const ready = p.stage === 'orchard' && !p.done && p.annual.length === 4 && p.windows.some(Boolean)
  if (i < 0) {
    if (ready)
      p.actions.push({
        id: 'kitchen',
        label: 'Play harvest week in the kitchen',
        minutes: w.settings.pickMin,
        spent: 0,
      })
    return p
  }
  if (!ready) throw Error('No harvest to process')
  return kitchen(w, path.slice(i + 1), c, p)
}
export function kitchen(w: World, path: string[], c = equipment, prior?: Orchard) {
  const s = w.settings
  validate(s)
  for (const k of Object.keys(equipment) as (keyof Machine)[]) {
    if (
      !Number.isInteger(c[k]) ||
      c[k] < (k === 'occupied' ? 0 : 1) ||
      c[k] > (k === 'occupied' ? s.capacity : 10000)
    )
      throw Error('Check ' + kitchenLabels[k])
  }
  const power = stream(w.seed, 'kitchen/power'),
    chores = stream(w.seed, 'kitchen/chores'),
    timing = stream(w.seed, 'kitchen/arrival')
  const [early, late] = prior?.windows ?? orchardWindows(w, 5, 'split')
  const harvest = early + late
  const second = 3 + timing(3)
  const neighbour = calendar(w, defaults, true, 5)[0]
  const schedule = days.map((name, i) => ({
    name,
    arrival: i === 0 ? early : i === second ? late : 0,
    power: power(100) >= Math.min(65, 15 + w.rough * 4),
    free: c.daily - Math.floor((c.daily * chores(61)) / 100),
    pickup: neighbour.free[i * 2 + 1] && neighbour.cost[i] <= neighbour.budget[i],
  }))
  const history: Action[] = prior ? [...prior.history] : []
  const log = prior ? [...prior.log] : []
  let minutes = (prior?.minutes ?? 0) + s.pickMin
  const spent = prior?.spent ?? 0
  history.push({ id: 'kitchen', label: 'Pick the two trees', minutes: s.pickMin, spent: 0 })
  let stored = 0,
    eaten = 0,
    given = 0,
    lost = 0,
    day = 0,
    used = 0,
    meal = false,
    gift = false
  let forecast: number | undefined
  const lots: number[] = []
  function enter() {
    const d = schedule[day]
    lots.push(d.arrival)
    log.push(
      d.name +
        ' · ' +
        (d.arrival
          ? (day === 0 ? s.earlyTree : s.lateTree) + ' · ' + d.arrival + ' kg in.'
          : 'No new fruit.') +
        (d.power ? '' : ' Power is out.'),
    )
  }
  enter()
  const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0)
  for (let j = 0; j <= path.length; j++) {
    const done = day === 7,
      d = schedule[day]
    const queue = sum(lots),
      future = sum(schedule.slice(day + 1).map((x) => x.arrival))
    const room = s.capacity - c.occupied - stored
    const left = done ? 0 : d.free - used
    const risk = lots[day - c.life + 1] ?? 0
    const actions: Action[] = []
    const offer = (id: string, label: string, min: number, kg: number) => {
      if (kg > 0 && min <= left)
        actions.push({ id, label: label + ' · ' + kg + ' kg', minutes: min, spent: 0 })
    }
    const facts: string[] = []
    if (!done) {
      facts.push(
        queue + ' kg waiting · ' + room + ' kg free in store',
        left + ' min left · ' + (d.power ? 'power on' : 'machine off'),
      )
      if (future) facts.push(future + ' kg due ' + days[second])
      if (!used && day > 0 && log.at(-2)?.endsWith('kg lost.')) facts.push(log.at(-2)!)
      if (risk) facts.push(risk + ' kg will be lost tonight.')
      if (d.power) offer('process', 'Put away a batch', c.batchMin, Math.min(queue, room, c.batch))
      if (!meal) offer('eat', 'Use in a meal', c.mealMin, Math.min(queue, c.meal))
      if (!gift && d.pickup)
        offer('give', 'Share with ' + s.neighbour, s.checkMin, Math.min(queue, s.helpKg))
      actions.push({
        id: 'next',
        label: day === 6 ? 'Close the week' : 'Finish today',
        minutes: 0,
        spent: 0,
      })
    }
    const summary = [
      stored + ' of ' + harvest + ' kg put away for winter.',
      eaten + ' kg eaten · ' + given + ' kg shared · ' + lost + ' kg lost.',
      queue +
        ' kg still waiting. ' +
        (room === 0 ? 'The store filled up.' : 'I had space for ' + room + ' kg more.'),
    ]
    if (forecast !== undefined)
      summary.push(
        'I predicted ' +
          forecast +
          ' kg. ' +
          (stored === forecast
            ? 'Exactly right.'
            : Math.abs(stored - forecast) +
              ' kg ' +
              (stored < forecast ? 'short.' : 'more than expected.')),
      )
    if (j === path.length)
      return {
        forecast,
        stage: 'kitchen' as const,
        title: done ? 'My harvest week' : d.name + ' · Day ' + (day + 1),
        actions,
        minutes,
        spent,
        history,
        log,
        done,
        facts,
        summary,
        queue,
        future,
        harvest,
        stored,
        eaten,
        given,
        lost,
        left,
        schedule,
        room,
      }
    if (j === 0 && /^forecast:(0|[1-9]\d*)$/.test(path[j])) {
      forecast = Number(path[j].slice(9))
      if (forecast > harvest) throw Error('Forecast exceeds harvest')
      log.push('My guess · ' + forecast + ' kg for winter.')
      continue
    }
    const a = actions.find((x) => x.id === path[j])
    if (!a) throw Error('Unavailable choice ' + path[j])
    history.push(a)
    minutes += a.minutes
    used += a.minutes
    if (a.id === 'next') {
      if (risk) {
        lots[day - c.life + 1] = 0
        lost += risk
        log.push(d.name + ' · ' + risk + ' kg lost.')
      }
      day++
      used = 0
      meal = false
      gift = false
      if (day < 7) enter()
    } else {
      let kg = 0
      if (a.id === 'process') {
        kg = Math.min(queue, room, c.batch)
        stored += kg
      }
      if (a.id === 'eat') {
        kg = Math.min(queue, c.meal)
        eaten += kg
        meal = true
      }
      if (a.id === 'give') {
        kg = Math.min(queue, s.helpKg)
        given += kg
        gift = true
      }
      for (let k = 0; kg > 0; k++) {
        const take = Math.min(lots[k], kg)
        lots[k] -= take
        kg -= take
      }
      log.push(d.name + ' · ' + a.label + '.')
    }
  }
  throw Error('Invalid run')
}
