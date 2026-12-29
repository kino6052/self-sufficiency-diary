import { blank, note, remove, stock, weather, type State } from './state.ts'

export function close(s: State) {
  const c = s.cfg,
    w = weather(s),
    t = s.totals
  const problems: string[] = []
  const spare = s.left
  t.unplanned += spare
  const target = s.beds.find((b) => b.crop && !b.ready && b.wet === 0)
  if (
    s.valve > 0 &&
    target &&
    s.water >= c.bedWater + c.people * c.use &&
    (w.grid || s.charge >= c.valveWh)
  ) {
    if (w.grid) t.grid += c.valveWh
    else {
      s.charge -= c.valveWh
      t.battery += c.valveWh
    }
    s.water -= c.bedWater
    t.water += c.bedWater
    t.irrigated += c.bedWater
    target.wet += 3
    s.valve--
    note(s, 'Valve · ' + c.bedWater + ' L to ' + target.crop + '.')
    if (!s.valve) problems.push('The valve needs a spare.')
  }
  const served = Math.min(c.people, stock(s))
  t.home += remove(s, served)
  t.meals += served
  t.short += c.people - served
  if (served < c.people) problems.push('Food short by ' + (c.people - served) + ' kg.')
  const use = c.people * c.use
  const draw = Math.min(use, s.water)
  s.water -= draw
  t.water += draw
  t.thirst += use - draw
  if (draw < use) problems.push('I ran ' + (use - draw) + ' L short.')
  const fire = Math.min(w.heat, s.fuel)
  s.fuel -= fire
  t.heat += fire
  if (fire < w.heat) {
    t.cold++
    problems.push('Not enough fuel tonight.')
  }
  s.dirt += c.people
  if (s.dirt > 4) {
    t.dirty++
    if (s.dirt === 5) problems.push('The washing is piling up.')
  }
  if (s.promise === s.day) {
    t.missed++
    s.trust = Math.max(0, s.trust - 1)
    s.promise = -1
    problems.push('I missed my promise to ' + s.world.settings.neighbour + '.')
  }
  if (s.due === s.day) {
    s.trust = Math.max(0, s.trust - 1)
    t.missed++
    problems.push('The borrowed drill was due back.')
  }
  if (w.bill) {
    s.arrears += c.bill
    t.billed += c.bill
  }
  if (s.arrears) {
    const pay = Math.min(s.arrears, s.cash)
    s.cash -= pay
    s.arrears -= pay
    t.paid += pay
    if (pay || w.bill)
      problems.push('Bills paid · ' + pay + ' zł. Still due · ' + s.arrears + ' zł.')
  }
  for (const bed of s.beds) {
    if (!bed.crop) continue
    if (bed.ready) {
      if (s.day - bed.planted >= bed.days + 14) {
        problems.push('I left the ' + bed.crop + ' too long. The bed needs clearing.')
        Object.assign(bed, blank())
      }
      continue
    }
    const wet = bed.wet + w.rain
    if (wet > 0 && w.temp >= 4) bed.growth++
    else bed.stress++
    bed.wet = Math.max(0, Math.min(5, wet) - (w.temp >= 23 ? 2 : 1))
    if (s.day + 1 - bed.planted >= bed.days) {
      bed.ready = true
      problems.push('Time to lift the ' + bed.crop + '.')
    }
  }
  const collected = w.rain * 4
  t.rain += collected
  t.overflow += Math.max(0, s.water + collected - c.tank)
  s.water = Math.min(c.tank, s.water + collected)
  if (w.grid) {
    t.grid += c.capacity - s.charge
    s.charge = c.capacity
  } else s.charge = Math.min(c.capacity, s.charge + (w.rain ? 0 : c.solar))
  s.fatigue = Math.max(
    0,
    Math.min(
      5,
      s.fatigue +
        (spare < 30 ? 1 : -1) +
        (s.dirt > 4 ? 1 : 0) +
        (served < c.people || draw < use || fire < w.heat ? 1 : 0) -
        (s.today.includes('film') ? 2 : 0),
    ),
  )
  s.lonely = s.today.some((id) => ['visit', 'help', 'trade', 'gift'].includes(id))
    ? 0
    : s.lonely + 1
  if (s.day % 30 === 29 && s.desk.model === 'ready') {
    s.desk.model = 'maintenance'
    problems.push('The local model failed its monthly check.')
  }
  if (!s.today.length) note(s, 'I left the day open.')
  if (problems.length) note(s, problems.join(' '))
  s.day++
  s.left = Math.max(0, c.minutes - 15 * s.fatigue)
  s.today = []
  s.priority = ''
  const before = stock(s)
  s.food = s.food.filter((f) => f.expires > s.day)
  const spoiled = before - stock(s)
  t.spoiled += spoiled
  if (spoiled) note(s, spoiled + ' kg left the pantry as waste.')
  if (s.day % 365 === 0) s.years.push({ day: s.day, stats: { ...t } })
  s.last =
    [...problems, spoiled ? spoiled + ' kg spoiled.' : ''].filter(Boolean).slice(0, 2).join(' ') ||
    (s.fatigue >= 3
      ? 'I’m moving slowly. Can I leave this afternoon free?'
      : s.lonely >= 5
        ? 'It’s been ' + s.lonely + ' days since I spent time with someone.'
        : spare >= 60
          ? 'I had a little room to breathe yesterday.'
          : 'Another morning. I want to choose one thing.')
}
