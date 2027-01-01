import { drinkNeed, potable, waterShort } from './reserves.ts'
import { gravityLine } from './gravity.ts'
import { close } from './day.ts'
import { date, note, stock, weather, type State } from './state.ts'
import { basket } from './variety.ts'
import { ready } from './ogorod.ts'
import { choices, type Action } from './actions.ts'
import { helperState, weekCheck } from './helper.ts'
import { spend } from './money.ts'

export const tripLengths = [3, 7, 14]
function harvest(s: State) {
  return s.beds.filter((b) => b.ready).length + s.plot.strips.filter((b) => ready(s, b)).length
}
export function tripPlan(s: State, days: number, alone = false) {
  const c = s.cfg
  const travelers = alone ? 1 : c.people
  const price = (basket({ ...c, people: travelers }, true).cost * days) / 7
  const cost = s.replayRules < 3 ? price : Math.round(price)
  const atHome = alone ? Math.max(0, c.people - 1) : 0
  const coverDays =
    alone && atHome
      ? Array.from({ length: days }, (_, i) => helperState(c, s.day + i)).filter(
          (h) => h.available && h.minutesLeft > 0,
        ).length
      : 0
  const due = (day: number) => day >= s.day && day < s.day + days
  const active = s.beds.filter((b) => b.crop && !b.ready).length
  const expires =
    s.food.filter((f) => f.expires <= s.day + days).reduce((n, f) => n + f.kg, 0) +
    (s.portionExpiry <= s.day + days ? s.portions : 0)
  const risks: string[] = []
  if (s.cfg.upkeep && waterShort(s)) risks.push('Water is short for the first night back.')
  if (s.cfg.upkeep && s.home.waste && !s.home.truck && s.home.next <= s.day + days)
    risks.push('Pump-out due before I return.')
  if (due(s.promise) || due(s.due) || due(s.near.due)) risks.push('A promise or loan comes due.')
  if (s.intent && s.intent.due < s.day + days) risks.push('Planned · ' + s.intent.label)
  if (s.fruit.apple.ripe + s.fruit.berry.ripe)
    risks.push('Fruit waiting · ' + (s.fruit.apple.ripe + s.fruit.berry.ripe) + ' servings')
  if (s.fruit.bowl && s.fruit.bowl.expires <= s.day + days)
    risks.push('Fruit in the bowl will spoil.')
  if (harvest(s))
    risks.push(
      'Ready to harvest · ' +
        harvest(s) +
        (alone && atHome ? ' · ' + s.helper.name + ' can take one per available day' : ''),
    )
  const soon =
    s.beds.filter((b) => b.crop && !b.ready && s.day + days - b.planted >= b.days).length +
    s.plot.strips.filter((b) => !ready(s, b) && ready(s, b, days)).length
  if (soon) risks.push('Due to ripen · ' + soon)
  if (weather(s).window) risks.push('I’ll lose planting time this spring.')
  if (expires) risks.push(expires + ' kg will expire.')
  if (active)
    risks.push(
      active +
        ' growing beds · ' +
        (s.valve > 0
          ? 'valve checks one dry bed each night · ' + s.valve + ' runs left'
          : s.gravity.beds.length
            ? 'gravity only'
            : 'no automatic watering'),
    )
  if (s.gravity.beds.length) risks.push(gravityLine(s))
  if (active) {
    const mulched = s.beds.filter((b) => b.crop && !b.ready && b.mulch).length
    if (mulched < active)
      risks.push(active - mulched + ' beds without mulch · faster drying in heat.')
  }
  if (s.plot.strips.length) risks.push('Open rows depend on rain.')
  if (s.tech.rack) risks.push('The spinach rack needs daily care.')
  if (alone && atHome) {
    risks.push(
      'At home · ' +
        s.helper.name +
        ' stays. One harvest and one water check on ' +
        coverDays +
        ' of ' +
        days +
        ' days.',
    )
    if (stock(s) < atHome * days)
      risks.push(
        'The household has less than ' + atHome * days + ' kg at home for ' + days + ' days.',
      )
  }
  if (s.cash - cost < s.arrears + s.cfg.bill) risks.push('Less than one bill in reserve.')
  return {
    cost,
    risks,
    blocked:
      alone && c.people <= 1
        ? 'No one stays home'
        : cost > s.cash
          ? 'Need ' + (cost - s.cash) + ' zł more'
          : '',
  }
}
function helperWork(s: State, a: Action, kind: 'harvest' | 'water') {
  const before = s.cash
  const result = a.work()
  s.helper.minutesLeft -= a.min
  s.totals.helperMinutes += a.min
  s.workToday.helper += a.min
  if (kind === 'harvest') s.totals.helperHarvests++
  else s.totals.helperWaterChecks++
  note(s, s.helper.name + ' · ' + result, {
    kind: 'action',
    minutes: a.min,
    owner: 'helper',
    work: true,
    cash: s.cash - before,
    wh: a.wh,
  })
}

function helperCover(s: State) {
  if (!s.helper.available || s.helper.minutesLeft <= 0) return
  let options = choices(s, true)
  const harvest = options.find((a) => !a.block && !a.cost && /^(lift:|plot:lift:)/.test(a.id))
  if (harvest && harvest.min <= s.helper.minutesLeft) helperWork(s, harvest, 'harvest')
  options = choices(s, true)
  const water = options.find((a) => !a.block && !a.cost && a.id === 'irrigate')
  if (water && water.min <= s.helper.minutesLeft) helperWork(s, water, 'water')
}

export function firstJob(s: State) {
  const ids = [
    waterShort(s) ? 'pump' : '',
    potable(s) < drinkNeed(s) ? 'well:buy' : '',
    stock(s) < s.cfg.people ? 'basket' : '',
    stock(s) < s.cfg.people ? 'shop:potato' : '',
    s.fuel < weather(s).heat ? 'wood' : '',
    s.arrears ? 'work' : '',
    'plot:lift:',
    'lift:',
    'fruit:pick:',
    'field:probe',
    'field:look',
    s.gravity.litres < s.cfg.bedWater ? 'gravity:fill' : '',
    s.gravity.doses === 0 ? 'gravity:flush' : '',
    'tech:run',
    'irrigate',
    'plot:hoe:',
    'field:weed',
    'wash',
  ]
  const options = choices(s)
  for (const id of ids) {
    const a =
      id &&
      options.find((a) => !a.block && (a.id === id || (id.endsWith(':') && a.id.startsWith(id))))
    if (a) return a
  }
  return undefined
}
export function trip(s: State, id: string) {
  const match = /^away:(checkAlone|goAlone|check|go):([1-9]\d*)$/.exec(id)
  if (!match || !tripLengths.includes(Number(match[2])) || s.mode !== 'home')
    throw Error('Unknown trip')
  const days = Number(match[2])
  const alone = match[1].endsWith('Alone')
  const checking = match[1].startsWith('check')
  const { cost, risks, blocked } = tripPlan(s, days, alone)
  if (checking) {
    note(
      s,
      [
        (alone ? 'Away alone for ' : 'Away for ') + days + ' days · back ' + date(s, s.day + days),
        'Meals · ' + cost + ' zł. ' + (blocked || 'Travel and lodging excluded.'),
        ...(risks.length ? risks : ['No obvious deadlines. Weather can still change.']),
      ].join('\n'),
      { kind: 'status' },
    )
    return
  }
  if (blocked) throw Error(blocked)
  const start = s.log.length,
    t = s.totals,
    before = { ...t },
    severe = s.field.frostNights + s.field.droughtDays + s.field.downpourDays,
    dry = s.field.dryDays,
    stalled = s.field.stalled,
    fruitLoss = s.fruit.apple.lost + s.fruit.berry.lost,
    lost = s.plot.lost
  s.cash -= cost
  t.spent += cost
  spend(s, 'travel', cost, true)
  t.travelSpent += cost
  t.bought += (alone ? (s.replayRules < 3 ? s.cfg.people - 1 : 1) : s.cfg.people) * days
  let cold = 0
  for (let i = 0; i < days; i++) {
    if (alone) helperCover(s)
    if (!alone && weather(s).heat) cold++
    close(s, alone ? 'alone' : true)
  }
  const record = s.log
    .splice(start)
    .filter((e) => e.kind !== 'morning')
    .map((e) => date(s, e.day) + ' · ' + e.text)
  const severeDays = s.field.frostNights + s.field.droughtDays + s.field.downpourDays - severe
  const loss = t.fieldLoss - before.fieldLoss + s.plot.lost - lost
  note(
    s,
    [
      alone
        ? 'Back after ' + days + ' days · ' + cost + ' zł for my meals.'
        : 'Back after ' + days + ' days · ' + cost + ' zł for meals.',
      t.spoiled -
        before.spoiled +
        ' kg spoiled · ' +
        loss +
        ' kg lost outside · ' +
        harvest(s) +
        ' ready to pick',
      t.irrigated - before.irrigated + ' L automatic watering · ' + s.water + ' L left',
      ...(s.gravity.beds.length ? [gravityLine(s)] : []),
      ...(s.field.dryDays > dry ? [s.field.dryDays - dry + ' dry days summed across beds.'] : []),
      ...(s.field.stalled > stalled
        ? [s.field.stalled - stalled + ' growing days lost across beds to weeds or wilting.']
        : []),
      ...(s.cfg.orchard
        ? [
            'Fruit · ' +
              (s.fruit.apple.lost + s.fruit.berry.lost - fruitLoss) +
              ' servings lost · ' +
              (s.fruit.apple.ripe + s.fruit.berry.ripe) +
              ' ready',
          ]
        : []),
      ...(severeDays ? ['Severe weather · ' + severeDays + ' days. Check Village & weather.'] : []),
      ...(cold ? ['House unheated for ' + cold + ' cold nights.'] : []),
      ...(t.missed > before.missed ? ['Missed commitments · ' + (t.missed - before.missed)] : []),
      ...(s.arrears ? ['Unpaid bills · ' + s.arrears + ' zł'] : []),
      ...(s.intent && s.intent.due <= s.day ? ['Overdue · ' + s.intent.label] : []),
      ...(alone
        ? [
            'At home · ' +
              (s.cfg.people === 2 ? s.helper.name : s.cfg.people - 1 + ' residents') +
              ' ate ' +
              (t.atHomeMeals - before.atHomeMeals) +
              ' kg · ' +
              (t.atHomeWater - before.atHomeWater) +
              ' L water · ' +
              (t.atHomeHeat - before.atHomeHeat) +
              ' heat.',
          ]
        : []),
      ...(alone
        ? [
            (() => {
              const week = weekCheck(s, before, days)
              return (
                'Week check · peak work me ' +
                week.diarist +
                ' min · ' +
                s.helper.name +
                ' ' +
                week.helper +
                ' min · combined ' +
                week.combined +
                ' min · rest me ' +
                week.restDiarist +
                ' min, ' +
                s.helper.name +
                ' ' +
                week.restHelper +
                ' min · food ' +
                week.foodPerPerson.toFixed(1) +
                ' kg/person · cash ' +
                s.cash +
                ' zł.'
              )
            })(),
          ]
        : []),
      ...(alone
        ? [
            (() => {
              const covered =
                t.helperHarvests -
                before.helperHarvests +
                (t.helperWaterChecks - before.helperWaterChecks)
              const minutes = t.helperMinutes - before.helperMinutes
              return covered
                ? 'Cooperation · ' +
                    s.helper.name +
                    ' freed ' +
                    minutes +
                    ' min by covering ' +
                    covered +
                    ' task' +
                    (covered === 1 ? '' : 's') +
                    '.'
                : 'Cooperation · no work was covered; the jobs stayed waiting.'
            })(),
          ]
        : []),
      'First · ' + (firstJob(s)?.label ?? 'Check the pantry and the tank.'),
    ].join('\n'),
    { kind: 'status', record: record.length ? record : undefined },
  )
}
