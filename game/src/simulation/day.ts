import { gardenYear } from './returns.ts'
import { utilityNeed, waterShort } from './reserves.ts'
import { closeHome, drinkToday } from './household.ts'
import { helperState } from './helper.ts'
import { closeFruit } from './orchard.ts'
import { warning } from './severe.ts'
import { waterByGravity } from './gravity.ts'
import { growRows } from './ogorod.ts'
import { closeMind, evening } from './mind.ts'
import { reviewPrompt } from './practicalSkills.ts'
import { closeKit } from './gardenTech.ts'
import { closeField } from './fieldwork.ts'
import { power, withdraw, recharge, finishCoverage } from './independence.ts'
import { neighbourDay } from './neighbour.ts'
import { deliverSpare } from './supplies.ts'
import { condition, lostMinutes } from './condition.ts'
import { closeSeason } from './seasons.ts'
import { grow } from './field.ts'
import { note, remove, stock, weather, type State } from './state.ts'
import { billCharge, billPay, monthDetail, monthHeadline, rollMonth } from './money.ts'

import { emptyMeal } from './crops.ts'
import { basket } from './variety.ts'
function travelMeals(s: State) {
  const meal = {
    opened: 0,
    home: 0,
    gift: 0,
    shop: s.cfg.people,
    opening: 0,
    eaten: emptyMeal(),
    grown: emptyMeal(),
  }
  for (const { crop, kg } of basket(s.cfg, true).items) meal.eaten[crop] = kg / 7

  return meal
}
export function close(s: State, away = false) {
  const c = s.cfg,
    w = weather(s),
    t = s.totals
  const problems: string[] = []
  const night = s.mode === 'home' && c.mentalLoad ? evening(s, away) : null
  const tonight = condition(s)
  const spare = s.left
  if (!away) t.unplanned += spare
  waterByGravity(s, w.rain, problems)
  const target = s.beds.find((b) => b.crop && !b.ready && b.wet === 0)
  if (
    s.valve > 0 &&
    target &&
    s.water >= c.bedWater + utilityNeed(s) &&
    (w.grid || s.charge >= c.valveWh)
  ) {
    power(s, c.valveWh, w)
    withdraw(s, 'water', c.bedWater)
    t.water += c.bedWater
    t.irrigated += c.bedWater
    target.wet += 3
    s.valve--
    note(s, 'Valve · ' + c.bedWater + ' L to ' + target.crop + '.')
    if (!s.valve) problems.push('The valve needs a spare.')
  }
  const served = away ? c.people : Math.min(c.people, stock(s))
  const {
    home: fromGarden,
    gift,
    shop,
    opening,
    opened,
    eaten,
    grown,
  } = away ? travelMeals(s) : remove(s, served)
  s.jars += opened
  t.fromJars += opened
  if (opened) note(s, 'I opened ' + opened + ' kg of tomatoes from my own harvest.')
  t.exchangeMeals += gift
  t.shopMeals += shop
  t.openingMeals += opening
  t.home += fromGarden
  s.homeDays = fromGarden === c.people ? s.homeDays + 1 : 0
  s.bestHomeDays = Math.max(s.homeDays, s.bestHomeDays)
  if (s.mode === 'home') closeKit(s, served)
  if (!away) s.scraps += served
  t.meals += served
  t.short += c.people - served
  if (served < c.people) problems.push('Food short by ' + (c.people - served) + ' kg.')
  const use = away ? 0 : c.people * c.use
  const drinking = away ? { local: 0, draw: 0 } : drinkToday(s)
  const utility = away ? 0 : Math.min(utilityNeed(s), s.water)
  const draw = utility + drinking.draw
  const localWater = withdraw(s, 'water', utility) + drinking.local
  t.water += draw
  t.thirst += use - draw
  if (draw < use) problems.push('I ran ' + (use - draw) + ' L short.')
  const fire =
    away || s.home.backup || (c.upkeep && !s.home.heatLeft) ? 0 : Math.min(w.heat, s.fuel)
  const localFire = withdraw(s, 'fuel', fire)
  if (c.upkeep && fire) s.home.heatLeft--
  t.heat += s.home.backup ? w.heat : fire
  if (!away && !s.home.backup && fire < w.heat) {
    t.cold++
    problems.push(c.upkeep && !s.home.heatLeft ? 'The heater stopped.' : 'Not enough fuel tonight.')
  }
  if (!away) s.dirt += c.people
  if (!away && s.dirt > 4) {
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
  neighbourDay(s, problems)
  if (w.bill) {
    s.arrears += c.bill
    t.billed += c.bill
    billCharge(s, c.bill)
  }
  if (s.arrears) {
    const pay = Math.min(s.arrears, s.cash)
    s.cash -= pay
    s.arrears -= pay
    t.paid += pay
    billPay(s, pay)
    if (pay || w.bill)
      problems.push('Bills paid · ' + pay + ' zł. Still due · ' + s.arrears + ' zł.')
  }
  if (c.ogorod) growRows(s, w, problems)
  grow(s, w, problems)
  if (s.mode === 'home') {
    if (w.spell === 'frost') s.field.frostNights++
    if (w.spell === 'drought') s.field.droughtDays++
    if (w.spell === 'downpour') s.field.downpourDays++
    closeField(s, w.rain, w.spell === 'outbreak')
  }
  if (night) closeMind(s, night)
  const collected = w.rain * 4
  t.rain += collected
  t.overflow += Math.max(0, s.water + collected - c.tank)
  s.coverage.local.water += Math.min(c.tank - s.water, collected)
  s.water = Math.min(c.tank, s.water + collected)
  if (c.upkeep) closeHome(s, w, away, utility, problems)
  recharge(s, w)
  finishCoverage(
    s,
    fromGarden,
    localWater,
    localFire,
    w.heat,
    eaten,
    grown,
    c.orchard ? closeFruit(s, away, problems, w) : 0,
  )
  s.fatigue = away ? Math.max(0, s.fatigue - 1) : tonight.tomorrow
  s.missed = away ? [] : tonight.missed
  s.health = Math.min(5, Math.max(0, s.health + (s.missed.length ? -s.missed.length : 1)))
  s.lonely = away
    ? s.lonely
    : s.today.some((id) =>
          ['visit', 'help', 'trade', 'gift', 'borrowPart', 'repayPart', 'givePart'].includes(id),
        )
      ? 0
      : s.lonely + 1
  if (s.day % 30 === 29 && s.desk.model === 'ready') {
    s.desk.model = 'maintenance'
    problems.push('The local model failed its monthly check.')
  }
  if (!away && spare === c.minutes) note(s, 'I left the day open.')
  if (problems.length) note(s, problems.join(' '))
  if (w.bill) closeSeason(s, w.month, w.year)
  s.day++
  if (w.bill) {
    rollMonth(s, w.month, w.year)
    const month = s.money.months.at(-1)!
    note(s, monthHeadline(s, month), { kind: 'status', record: monthDetail(s, month) })
  }
  s.helper = helperState(c, s.day)
  const practice = s.practice
  const prompt = practice.active?.day === s.day - 1 ? reviewPrompt(s) : ''
  practice.news = practice.feedback || prompt
  practice.feedback = ''
  s.left = c.minutes - lostMinutes(s.fatigue, c.minutes)
  const forecast = s.forecast
  s.forecast = null
  s.today = []
  s.priority = ''
  const before = stock(s)
  if (s.portionExpiry <= s.day) {
    s.portions = 0
    s.portionExpiry = Number.MAX_SAFE_INTEGER
  }
  for (const f of s.food) if (f.release !== undefined && f.expires <= s.day) s.jars += f.kg
  s.food = s.food.filter((f) => f.expires > s.day)
  const spoiled = before - stock(s)
  s.scraps += spoiled
  t.spoiled += spoiled
  if (spoiled) note(s, spoiled + ' kg left the pantry as waste.')
  if (s.day % 365 === 0) s.years.push({ day: s.day, stats: { ...t }, ...gardenYear(s) })
  const delivery = deliverSpare(s)
  const next = weather(s)
  const dry = s.beds.find((b) => b.crop && !b.ready && !b.wet)
  const message =
    s.home.news ||
    (c.upkeep && waterShort(s)
      ? 'Check drinking and utility reserves separately.'
      : s.promise === s.day
        ? 'I promised ' + s.world.settings.neighbour + ' some time today.'
        : s.due === s.day
          ? 'I still have the drill. It’s due back today.'
          : s.water < utilityNeed(s)
            ? 'Just ' + s.water + ' L left. I need ' + utilityNeed(s) + ' L tonight.'
            : stock(s) < c.people
              ? 'There isn’t enough in the pantry for today.'
              : s.beds.some((b) => b.ready)
                ? 'I have a crop waiting. Is there room in the pantry?'
                : dry
                  ? 'The ' +
                    dry.crop +
                    ' bed has dried out.' +
                    (dry.covered ? ' Rain can’t get through the cover.' : '')
                  : s.fatigue >= 3
                    ? 'I’m moving slowly. Can I leave this afternoon free?'
                    : s.lonely >= 5
                      ? 'It’s been ' + s.lonely + ' days since I spent time with someone.'
                      : next.bill
                        ? 'The ' + c.bill + ' zł bill is due tonight.'
                        : next.rain
                          ? 'Rain on the roof. I’ll check what the tank can hold.'
                          : next.heat
                            ? 'I’ll need ' + next.heat + ' bundles tonight. I have ' + s.fuel + '.'
                            : 'A quiet morning. ' + stock(s) + ' kg in the pantry.')
  let correction = ''
  if (forecast) {
    const diff = next.temp - forecast.temp
    if (forecast.showers !== !!next.rain)
      correction = next.rain ? 'Unexpected rain. ' : 'The rain never came. '
    if (diff)
      correction += Math.abs(diff) + ' °C ' + (diff > 0 ? 'warmer' : 'cooler') + ' than forecast. '
    if (!correction) correction = 'The forecast held. '
  }
  note(
    s,
    (warning(next) ? warning(next) + '\n' : '') +
      (s.tech.trayNews ? s.tech.trayNews + '\n' : '') +
      (s.mind.progress ? s.mind.progress + '\n' : '') +
      (s.mind.news ? s.mind.news + '\n' : '') +
      (s.field.news ? s.field.news + '\n' : '') +
      (prompt ? prompt + '\n' : '') +
      delivery +
      correction +
      message,
    {
      kind: 'morning',
    },
  )
}
