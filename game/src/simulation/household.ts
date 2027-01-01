import { stream } from '../../../shared/world/generate.ts'
import type { Config, State, weather } from './state.ts'
import { withdraw } from './independence.ts'

type Result =
  'untested' | 'clear' | 'metals' | 'verify' | 'treated' | 'spent' | 'failed' | 'drilling' | 'dry'
type Sky = ReturnType<typeof weather>
type Add = (
  id: string,
  label: string,
  min: number,
  work: () => string,
  why?: string | false,
  cost?: number,
  wh?: number,
) => void
export const wellCases = [
  'Seeded water quality',
  'Passes lab test',
  'Metals · treatment works',
  'Metals · treatment fails',
]
export function homeState(c: Config, seed: string) {
  const roll = stream(seed, 'house/water-quality')(100)
  return {
    source: c.wellCase || (roll < 65 ? 1 : roll < 90 ? 2 : 3),
    result: 'untested' as Result,
    test: 0,
    bore: 0,
    attempts: 0,
    life: 0,
    local: 0,
    bought: c.drinking,
    packs: 0,
    news: '',
    grey: 0,
    waste: 0,
    truck: 0,
    visits: 0,
    monthly: true,
    next: 30,
    overflow: 0,
    toilet: false,
    toiletUse: 0,
    grime: 0,
    pest: '',
    ruined: 0,
    screen: false,
    fence: false,
    visitsOutside: 0,
    heatLeft: c.heatLife,
    backup: false,
    repairs: 0,
    health: 100,
    island: false,
    guard: 0,
    surges: 0,
    outages: 0,
    spent: 0,
  }
}
export const drinkNeed = (s: State) =>
  s.cfg.upkeep ? Math.min(s.cfg.drinkUse, s.cfg.use) * s.cfg.people : 0
export const potable = (s: State) => s.home.local + s.home.bought
export const utilityNeed = (s: State) => s.cfg.use * s.cfg.people - drinkNeed(s)
export const waterShort = (s: State) =>
  Math.max(0, drinkNeed(s) - potable(s)) + Math.max(0, utilityNeed(s) - s.water)
export const capacity = (s: State) => Math.floor((s.cfg.capacity * s.home.health) / 100)
export function wellOpen(s: State) {
  return !s.cfg.upkeep || s.home.result === 'clear' || s.home.result === 'treated'
}
export function pumpPlan(s: State) {
  const c = s.cfg,
    h = s.home
  const limit = Math.min(c.pumpL, h.result === 'treated' ? h.life : c.pumpL)
  const drink = c.upkeep ? Math.min(limit, Math.max(0, c.drinkTank - h.local)) : 0
  return { drink, utility: Math.min(c.tank - s.water, limit - drink) }
}
export function drawWell(s: State, drink: number, utility: number) {
  const h = s.home
  h.local += drink
  s.water += utility
  s.coverage.local.water += utility
  s.totals.drawn += drink + utility
  if (h.result === 'treated') {
    h.life -= drink + utility
    if (!h.life) h.result = 'spent'
  }
  s.pump--
  if (!s.pump) s.totals.breakdowns++
}
export function drinkToday(s: State) {
  const amount = drinkNeed(s),
    local = Math.min(s.home.local, amount),
    bought = Math.min(s.home.bought, amount - local)
  s.home.local -= local
  s.home.bought -= bought
  return { local, draw: local + bought }
}
const results: Record<Result, string> = {
  untested: 'Untested · send a sample',
  clear: 'Lab passed',
  metals: 'Metals detected · well isolated',
  verify: 'Treatment installed · retest required',
  treated: 'Treated water passed',
  spent: 'Filter exhausted · well isolated',
  failed: 'Metals remain after treatment · well isolated',
  drilling: 'Drilling underway',
  dry: 'Dry bore · no water',
}
export function wellLine(s: State) {
  const h = s.home
  return !s.cfg.well
    ? 'No well'
    : h.test
      ? 'Lab result in ' + h.test + ' d'
      : results[h.result] +
        (h.result === 'treated' ? ' · ' + h.life + ' L left' : h.bore ? ' · ' + h.bore + ' d' : '')
}
export function utilityActions(s: State, w: Sky, add: Add) {
  const h = s.home,
    c = s.cfg,
    shop = !c.shop && 'No shop nearby',
    call = !w.signal && 'No signal'
  const pack = Math.round((c.usdGrosz * 10) / 100)
  add(
    'well:buy',
    'Buy distilled drinking water · $10 / 20 L',
    w.trip,
    () => {
      h.bought += 20
      h.packs++
      return (
        'I bought 20 L of distilled water labelled for drinking. ' + potable(s) + ' L in reserve.'
      )
    },
    shop,
    pack,
  )
  if (c.well && !h.test && !h.bore) {
    if (h.result === 'untested' || h.result === 'verify')
      add(
        'well:test',
        'Send a water sample to the lab',
        30,
        () => {
          h.test = c.testDays
          return 'I’ll use a separate drinking supply until the result arrives.'
        },
        call,
        c.labCost,
      )
    if (h.result === 'metals' || h.result === 'spent') {
      const fresh = h.result === 'metals'
      add(
        fresh ? 'well:filter' : 'well:replace',
        fresh ? 'Fit treatment for the lab findings' : 'Replace the cartridge',
        fresh ? 90 : 30,
        () => {
          h.result = 'verify'
          h.life = 0
          return 'The well stays isolated until the treated sample passes.'
        },
        shop,
        fresh ? c.filterCost : c.cartridgeCost,
      )
    }
    if (['failed', 'dry', 'metals'].includes(h.result))
      add(
        'well:bore',
        'Commission a new bore · no guarantee',
        60,
        () => {
          h.bore = c.boreDays
          h.attempts++
          h.result = 'drilling'
          return (
            'The contractor is due in ' +
            h.bore +
            ' days. A new bore can be dry or still fail the lab test.'
          )
        },
        call,
        c.boreCost,
      )
  }
  if (!h.truck && h.waste)
    add(
      'waste:book',
      'Book a wastewater pump-out truck',
      10,
      () => {
        h.truck = c.truckDays
        return 'Truck booked and paid. Mud can delay access.'
      },
      call,
      c.truckCost,
    )
  add(
    'waste:monthly',
    h.monthly ? 'Switch to on-demand pump-outs' : 'Schedule monthly pump-outs',
    5,
    () => {
      h.monthly = !h.monthly
      return h.monthly ? 'I’ll book a truck every 30 days.' : 'I’ll watch the tank level instead.'
    },
  )
  if (!h.toilet)
    add(
      'waste:toilet',
      'Install a composting toilet',
      120,
      () => {
        h.toilet = true
        return 'Toilet waste stays separate. The greywater area takes washing and cleaning water.'
      },
      shop,
      c.toiletCost,
    )
  if (h.toilet && h.toiletUse)
    add(
      'waste:service',
      'Arrange toilet container service',
      25,
      () => {
        h.toiletUse = 0
        return 'The toilet container was serviced separately from garden compost.'
      },
      call,
      c.toiletService,
    )
  if (h.grime)
    add(
      'home:clean',
      'Clean the kitchen and floors',
      35,
      () => {
        h.grime = 0
        withdraw(s, 'water', 5)
        s.totals.water += 5
        h.grey += 5
        if (h.pest === 'flies') h.pest = ''
        return 'I cleaned the surfaces and removed the scraps attracting flies.'
      },
      s.water < utilityNeed(s) + 5 ? 'Keep water for tonight' : '',
    )
  if (h.pest && h.pest !== 'flies')
    add(
      'home:pests',
      'Arrange rodent control',
      45,
      () => {
        h.pest = ''
        return 'The pantry was checked and the rodent problem cleared.'
      },
      call,
      c.pestCost,
    )
  if (!h.screen)
    add(
      'home:screen',
      'Seal pantry gaps and fit fly screens',
      75,
      () => {
        h.screen = true
        return 'I closed gaps and screened the food store.'
      },
      shop,
      c.screenCost,
    )
  if (!h.fence)
    add(
      'home:fence',
      'Fence the garden and fit a gate',
      180,
      () => {
        h.fence = true
        return 'I fenced the garden and closed the gate.'
      },
      shop,
      c.fenceCost,
    )
  if (h.heatLeft < c.heatLife)
    add(
      'heat:repair',
      h.heatLeft ? 'Book heater maintenance' : 'Book a heater repair',
      60,
      () => {
        h.heatLeft = c.heatLife
        h.repairs++
        return 'The heater is back in service.'
      },
      call,
      h.heatLeft ? c.heatService : c.heatRepair,
    )
  if (w.heat && !h.backup && (!h.heatLeft || s.fuel < w.heat))
    add(
      'heat:backup',
      'Use backup electric heating tonight',
      10,
      () => {
        h.backup = true
        return 'The backup heater will cover tonight.'
      },
      '',
      0,
      c.heatWh * w.heat,
    )
  if (c.grid) {
    add(
      'power:island',
      h.island ? 'Reconnect to the grid' : 'Disconnect from mains',
      10,
      () => {
        h.island = !h.island
        return h.island
          ? 'The house now depends on the battery and solar.'
          : 'The house is on the grid again.'
      },
      s.today.includes('power:island') && 'Already switched today',
    )
    if (!h.guard)
      add(
        'power:guard',
        'Fit voltage protection',
        35,
        () => {
          h.guard = c.guardLife
          return 'Voltage protection is active. It has a limited service life.'
        },
        shop,
        c.guardCost,
      )
  }
  if (h.health < 100)
    add(
      'power:replace',
      'Replace the battery bank',
      90,
      () => {
        h.health = 100
        s.charge = 0
        s.coverage.local.charge = 0
        return 'New battery installed empty. It needs charging.'
      },
      shop,
      Math.ceil((c.capacity * c.batteryPrice) / 1000),
    )
}

export function closeHome(s: State, w: Sky, away: boolean, draw: number, events: string[]) {
  const h = s.home,
    c = s.cfg
  const news: string[] = []
  if (!away) {
    h.grime += c.people
    if (h.toilet) {
      h.grey += draw // The daily utility allowance goes to cleaning instead of flushing.
      h.toiletUse += c.people
      if (h.toiletUse > c.toiletLimit) {
        h.overflow++
        news.push('The toilet container needs service.')
      }
    } else {
      h.waste += draw
      if (h.waste > c.wasteCapacity) {
        h.overflow++
        news.push('The sealed tank is over capacity. I need the pump-out truck.')
      }
    }
  }
  if (h.truck && --h.truck === 0) {
    if (w.muddy) {
      h.truck = 1
      news.push('The pump-out truck could not reach the tank. It will try tomorrow.')
    } else {
      h.visits++
      news.push('The pump-out truck removed ' + h.waste + ' L.')
      h.waste = 0
      h.next = s.day + 1 + 30
    }
  }
  if (h.test && --h.test === 0) {
    if (h.result === 'verify') {
      h.result = h.source === 2 ? 'treated' : 'failed'
      if (h.result === 'treated') h.life = c.filterLife
    } else h.result = h.source === 1 ? 'clear' : 'metals'
    news.push('Water report · ' + wellLine(s))
  }
  if (h.bore && --h.bore === 0) {
    const draw = stream(s.world.seed, 'well/bore/' + h.attempts)(100)
    h.source = draw < c.boreChance ? 1 : 3
    h.result = draw >= c.boreChance && draw >= 90 ? 'dry' : 'untested'
    news.push(
      h.result === 'dry'
        ? 'The bore was dry.'
        : 'The new bore reached water. I need another lab result.',
    )
  }
  if (c.grid && !h.island && !w.grid) h.outages++
  if (w.surge) {
    h.surges++
    if (h.guard) {
      h.guard--
      if (!h.guard) news.push('The voltage protector needs replacing.')
    } else {
      h.health = Math.max(0, h.health - 5)
      if (c.well && s.pump && !--s.pump) s.totals.breakdowns++
      news.push('Voltage swing · battery capacity fell to ' + h.health + '%.')
    }
  }
  if ((s.day + 1) % 365 === 0) h.health = Math.max(0, h.health - 2)
  if (s.charge > capacity(s)) withdraw(s, 'charge', s.charge - capacity(s))
  const rng = stream(s.world.seed, 'home/pests/' + s.day)
  if (!h.pest && rng(1000) < c.pestRisk * (h.grime > 6 ? 3 : 1) * (h.screen ? 0.2 : 1)) {
    h.pest = w.temp > 15 && h.grime > 4 ? 'flies' : rng(2) ? 'mice' : 'rats'
    news.push('Signs of ' + h.pest + ' in the kitchen.')
  }
  if (h.pest && h.pest !== 'flies') {
    const item = s.food.find((f) => f.release === undefined && f.kg > 0)
    if (item) {
      const lost = Math.min(item.kg, h.pest === 'rats' ? 2 : 1)
      item.kg -= lost
      h.ruined += lost
      s.totals.spoiled += lost
      s.food = s.food.filter((f) => f.kg > 0)
    }
  }
  if (h.pest === 'flies') s.dirt++
  if (!h.fence && rng(1000) < c.intrusionRisk) {
    h.visitsOutside++
    const dog = rng(2),
      b = s.beds.find((b) => b.crop && !b.ready)
    if (dog && b) b.growth *= 0.7
    else if (!dog && s.boards) s.boards--
    news.push(
      dog
        ? b
          ? 'A loose dog trampled a bed.'
          : 'A loose dog crossed the yard.'
        : 'Someone entered the yard. I checked the materials.',
    )
  }
  h.backup = false
  h.news = news.join(' ')
  if (h.news) events.push(h.news)
}
export function householdLines(s: State) {
  const h = s.home,
    c = s.cfg
  return [
    wellLine(s),
    'Drinking · ' +
      potable(s) +
      ' L · ' +
      h.local +
      ' local · ' +
      h.bought +
      ' bought · ' +
      drinkNeed(s) +
      ' needed daily',
    'Utility tank · ' +
      s.water +
      ' L · greywater area ' +
      c.greyArea +
      ' m² · ' +
      h.grey +
      ' L received',
    'Sealed tank · ' +
      h.waste +
      '/' +
      c.wasteCapacity +
      ' L · ' +
      (h.truck
        ? 'truck in ' + h.truck + ' d'
        : h.toilet && !h.waste
          ? 'no pump-out due'
          : h.monthly
            ? '30-day service'
            : 'on demand') +
      ' · ' +
      h.visits +
      ' visits',
    h.toilet
      ? 'Composting toilet · ' + h.toiletUse + '/' + c.toiletLimit + ' uses'
      : 'Flush toilet',
    'Heater · ' + h.heatLeft + ' nights left · ' + (s.insulated ? 'insulated' : 'draughty'),
    (h.island || !c.grid ? 'Off grid' : 'Grid connected') +
      ' · ' +
      h.outages +
      ' outage days · ' +
      h.surges +
      ' voltage swings · ' +
      h.guard +
      ' protected events left',
    'Battery · ' + capacity(s) + ' Wh usable · ' + h.health + '% health',
    (h.pest || 'No pests') +
      ' · ' +
      h.ruined +
      ' kg lost · ' +
      (h.screen ? 'screened' : 'unsealed') +
      ' · ' +
      (h.fence ? 'fenced' : 'open yard'),
    'Upkeep and drinking water · ' + h.spent + ' zł since arrival',
  ]
}
export function tendHome(s: State, w: Sky, attempt: (id: string, why?: string) => boolean) {
  const h = s.home,
    c = s.cfg
  const tryJob = (id: string) => attempt(id, 'I checked the house.')
  if (c.well && !h.test) {
    if (h.result === 'untested' || h.result === 'verify') tryJob('well:test')
    if (h.result === 'metals' && s.cash >= c.filterCost + c.labCost + 100) tryJob('well:filter')
    if (h.result === 'spent' && s.cash >= c.cartridgeCost + c.labCost + 100) tryJob('well:replace')
  }
  if (potable(s) < drinkNeed(s) * 2 && wellOpen(s)) tryJob('pump')
  if (potable(s) < drinkNeed(s)) {
    if (s.cash < Math.round(c.usdGrosz / 10)) tryJob('work')
    for (let i = 0; i < c.people && potable(s) < drinkNeed(s); i++) if (!tryJob('well:buy')) break
  }
  if ((h.heatLeft <= 5 && s.cash > c.heatService + 50) || (!h.heatLeft && w.heat))
    tryJob('heat:repair')
  if (w.heat && !h.heatLeft) tryJob('heat:backup')
  if (
    !h.truck &&
    h.waste &&
    ((h.monthly && s.day + c.truckDays >= h.next) || h.waste >= c.wasteCapacity * 0.75 || h.toilet)
  )
    tryJob('waste:book')
  if (h.toilet && h.toiletUse + c.people > c.toiletLimit) tryJob('waste:service')
  if (h.pest && h.pest !== 'flies') tryJob('home:pests')
  if (h.grime >= 7 || h.pest === 'flies') tryJob('home:clean')
  if (!h.guard && c.grid && !h.island && h.surges && s.cash > c.guardCost + 100)
    tryJob('power:guard')
  if (h.health <= 50 && s.cash > Math.ceil((c.capacity * c.batteryPrice) / 1000) + 100)
    tryJob('power:replace')
}
