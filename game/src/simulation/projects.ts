import { rowTrial, nextRows } from './ogorod.ts'
import { foodGoal, gardenLock } from './returns.ts'
import { growingPlan } from './growingPlan.ts'
import { rules } from '../needs/generated.ts'
import { choices } from './actions.ts'
import { independence, pauseProjects } from './independence.ts'
import { drinkNeed, utilityNeed, waterShort } from './reserves.ts'
import { stock, weather, type State } from './state.ts'
import { cashReserve } from './variety.ts'

// The envelope is a target inside existing savings. Emergencies can still use every złoty.
export function projectReserve(s: State) {
  return cashReserve(s) + s.project.fund
}
export function nextProject(s: State) {
  const c = s.cfg,
    h = s.home,
    t = s.tech
  if (!c.autoProjects) return
  const options = choices(s)
  const quiet = c.restFirst || c.exploreRows ? c.quietMin : 0
  const queue: {
    id: string
    label: string
    why: string
    min: number
    cost: number
    reserve: number
  }[] = []
  function offer(id: string, why: string, extra = 0) {
    const action = options.find((a) => a.id === id)
    if (!action || action.min + quiet > c.minutes) return
    const { label, min, cost } = action
    queue.push({ id, label, why, min, cost, reserve: cashReserve(s) + extra })
  }
  if (c.backupGrosz && c.upkeep && h.heatLeft <= c.heatWarning && c.cell && c.signalLoss < 100)
    offer(
      'heat:repair',
      h.heatLeft
        ? 'A service now could spare me a winter breakdown.'
        : 'I need a working heater before the next cold night.',
    )
  if (c.upkeep) {
    if (c.shop && c.cell && c.signalLoss < 100 && h.result === 'metals')
      offer('well:filter', 'The lab found metals. I set aside money for the retest too.', c.labCost)
    if (c.shop && c.grid && !h.island && c.voltageChance && c.outage < 100 && !h.guard)
      offer('power:guard', 'One voltage swing could cost me the pump.')
    if (c.shop && c.pestRisk && !h.screen)
      offer('home:screen', 'I found a way to keep pests out of the pantry.')
    const interval = Math.max(1, Math.floor(c.toiletLimit / c.people))
    const tankDays = Math.ceil((0.75 * c.wasteCapacity) / Math.max(1, utilityNeed(s)))
    const monthly =
      (c.truckCost * 30) / (h.monthly ? Math.min(30, tankDays) : tankDays) -
      (c.toiletService * 30) / interval
    if (
      c.shop &&
      c.cell &&
      c.signalLoss < 100 &&
      !h.toilet &&
      c.toiletLimit >= c.people &&
      utilityNeed(s) > 0 &&
      rules.paysBack(c.toiletCost, monthly, c.paybackMonths)
    )
      offer(
        'waste:toilet',
        'After servicing, I could save about ' + Math.round(monthly) + ' zł a month on pump-outs.',
        c.toiletService + (h.waste && !h.truck ? c.truckCost : 0),
      )
  }
  if (
    c.exploreRows &&
    !c.annualGarden &&
    weather(s).window &&
    c.shop &&
    s.read.length &&
    !s.intent &&
    !gardenLock(s) &&
    s.totals.plans &&
    !s.plot.strips.length &&
    rowTrial(s).area >= 15 &&
    c.minutes >= quiet + rowTrial(s).minutes &&
    s.mind.stress < 3 &&
    (!c.upkeep || h.heatLeft > c.heatWarning)
  )
    offer(
      s.plot.surveyed ? 'rows:start' : 'rows:survey',
      s.plot.surveyed
        ? 'Greens add variety. I need filling meals too, so I’ll try one patch.'
        : 'Before I buy seed, how much ground can I spare?',
      rowTrial(s).seed,
    )
  const expansion = c.growTrial && nextRows(s)
  if (
    expansion &&
    c.exploreRows &&
    c.shop &&
    !s.intent &&
    !gardenLock(s) &&
    !weather(s).window &&
    c.minutes >= quiet + expansion.minutes &&
    s.mind.stress < 2 &&
    (!c.upkeep || h.heatLeft > c.heatWarning) &&
    (independence(s).shares.food ?? 0) * 100 < foodGoal(s)
  ) {
    offer('rows:bins', 'Before I sow more, I need room to keep what I grow.')
    offer(
      'rows:extend',
      'I’m still buying staples. This harvest is in and I have room for more.',
      expansion.seed,
    )
  }
  const active = s.beds.filter((b) => b.crop && !b.ready).length
  const beds = c.annualGarden ? c.plotLimit : active
  if (
    c.shop &&
    t.runs >= 0 &&
    c.upkeep &&
    c.dripLife &&
    rules.dripDue(t.life, c.dripLife) &&
    beds > 0 &&
    rules.dripSavesTime(beds, c.dripBeds, c.handWaterMin, c.dripMin)
  ) {
    if (!t.mended) offer('tech:mend', 'The connector needs attention before the next watering.')
    else if (!t.life && t.dripMinutes < t.handEstimate)
      offer('tech:replace', 'The old hose wore out, but it saved time.')
  }
  if (
    c.shop &&
    t.runs < 0 &&
    !t.retired &&
    !s.gravity.beds.length &&
    s.valve < 0 &&
    (c.smartGarden || (c.ogorod && c.gardenHours) || s.project.handMinutes >= c.dripFitMin) &&
    rules.dripSavesTime(beds, c.dripBeds, c.handWaterMin, c.dripMin)
  )
    offer(
      'tech:lines',
      'A full pass saves ' +
        (Math.min(beds, c.dripBeds) * c.handWaterMin - c.dripMin) +
        ' min over watering by hand.',
    )
  if (c.annualGarden && !c.ogorod && c.shop && !t.rows && c.pay) {
    const plan = growingPlan(s)
    const beans = Math.floor(
      (plan.rows.find((r) => r.crop === 'bean')?.beds ?? 0) * Math.min(1, c.plotLimit / plan.total),
    )
    const minutes = beans * (c.handPlantMin - c.sowMin) - c.testMin
    if (
      minutes > c.rowFit &&
      rules.paysBack(
        c.rowPrice + (c.rowFit * c.pay) / c.jobMin,
        (minutes * c.pay) / (12 * c.jobMin),
        c.paybackMonths,
      )
    )
      offer('tech:rows', 'The bean beds are large enough to pay back a push seeder in saved time.')
  }
  if (
    c.smartGarden &&
    c.shop &&
    !t.rack &&
    (c.grid || c.capacity >= c.rackWh) &&
    c.tank >= c.rackL + utilityNeed(s)
  )
    offer('tech:rack', 'I want fresh spinach in winter.', c.feedPrice)
  if (c.shop && !s.panel && c.panelWh > 0 && c.rainChance < 100) {
    const share = independence(s).shares.power
    if (share !== null && share * 100 < (c.restFirst ? c.enoughPercent : 100))
      offer('solarKit', 'I could use more local power on sunny days.')
  }
  if (c.upkeep) {
    if (c.shop && c.intrusionRisk && !h.fence && h.visitsOutside)
      offer('home:fence', 'After the last intrusion I wanted a gate.')
    const waterCost = ((drinkNeed(s) * 30) / 20) * Math.round(c.usdGrosz / 10)
    if (
      c.well &&
      c.cell &&
      c.signalLoss < 100 &&
      !h.attempts &&
      h.result === 'failed' &&
      c.boreChance &&
      rules.paysBack(c.boreCost + c.labCost, (waterCost * c.boreChance) / 100, c.paybackMonths)
    )
      offer(
        'well:bore',
        'Treatment failed. I can afford one uncertain bore and a lab test.',
        c.labCost,
      )
  }
  return (
    queue.find(
      (p) =>
        s.cash >= p.reserve + p.cost &&
        p.min + quiet <= s.left &&
        !options.find((a) => a.id === p.id)?.block,
    ) ?? queue[0]
  )
}
export function advanceProject(s: State, attempt: (id: string, why: string) => boolean) {
  const c = s.cfg,
    p = s.project
  if (
    !c.autoProjects ||
    s.arrears ||
    s.missed.length ||
    waterShort(s) ||
    stock(s) < c.people * 2 ||
    s.fuel < weather(s).heat ||
    s.fatigue >= 2 ||
    pauseProjects(s)
  )
    return false
  const next = nextProject(s)
  if (!next) {
    p.fund = 0
    return false
  }
  const quiet = c.restFirst || c.exploreRows ? c.quietMin : 0
  const target = next.reserve + next.cost
  p.fund = Math.min(p.fund, target - cashReserve(s))
  if (s.cash >= target) {
    if (s.left < next.min + quiet || !attempt(next.id, next.why)) return false
    p.completed++
    p.spent += next.cost
    p.fund = Math.max(0, p.fund - next.cost)
    return true
  }
  if (!c.pay || (p.lastShift >= 0 && s.day - p.lastShift < c.projectInterval)) return false
  const job = choices(s).find((a) => a.id === 'work')
  if (
    !job ||
    s.left < job.min + quiet ||
    !attempt('work', 'I took a job to save for “' + next.label + '”.')
  )
    return false
  p.fund = Math.min(target - cashReserve(s), p.fund + c.pay)
  p.lastShift = s.day
  p.shifts++
  return true
}
export function projectLine(s: State) {
  const next = nextProject(s)
  if (!next) return ''
  const gap = Math.max(0, next.cost + next.reserve - s.cash)
  return (
    'Next · ' +
    next.label +
    ' · ' +
    next.min +
    ' min · ' +
    next.cost +
    ' zł' +
    (gap ? ' · save another ' + gap + ' zł' : ' · funded')
  )
}
