import { trends } from './trends.ts'
import { defaults } from '../needs/config.ts'
import { capacity, drinkNeed, potable, utilityNeed, waterShort, wellOpen } from './reserves.ts'
import { tendHome } from './household.ts'
import { warning } from './severe.ts'
import { trip } from './away.ts'
import { trackEffort, mistakes } from './effort.ts'
import { outlook } from './mind.ts'
import { applyReading } from './backyard.ts'
import { skillFor } from './practicalSkills.ts'
import { preserveTrial } from './preserveTrial.ts'
import { foodYear } from './foodYear.ts'
import { gardenTrial } from './gardenTrial.ts'
import { indexLines } from './independence.ts'
import { power } from './independence.ts'
import { readDay, readPage } from './book.ts'
import { supplyTrial } from './supplyTrial.ts'
import { serviceDue, pumpTrial } from './maintenance.ts'
import { winter } from './winter.ts'
import { debugChange } from './debug.ts'
import { statusEntry } from './status.ts'
import { schedule, sameTask, reminder } from './plans.ts'
import { learn } from './school.ts'
import { choices, type Action } from './actions.ts'
import { close } from './day.ts'
import { note, stock, weather, type State } from './state.ts'
import { spend, earn } from './money.ts'
import { purchaseTrial } from './moneyPlan.ts'
import { resilienceTrial } from './badYear.ts'

export const actions = (s: State) => choices(s).map(({ work, ...view }) => view)
function perform(s: State, a: Action) {
  if (a.block) throw Error(a.block)
  const t = s.totals
  const partsBefore = s.parts
  // Decide from the state before the visit resets the heater's remaining life.
  const heaterVisit =
    s.mode === 'home' && a.id === 'heat:repair'
      ? s.home.heatLeft > 0
        ? 'preventive'
        : 'breakdown'
      : ''
  const batteryBefore =
    s.mode === 'home' && a.id === 'power:replace'
      ? {
          health: s.home.health,
          wh: capacity(s),
          charge: s.charge,
          local: s.coverage.local.charge,
        }
      : null
  if (
    s.mode === 'home' &&
    (/^(rows:|fruit:|gravity:|plot:|soil:|amend:|plant:|lift:|keep:|mulch:|try:|tech:|field:)/.test(
      a.id,
    ) ||
      ['expand', 'clear', 'compost', 'irrigate'].includes(a.id))
  )
    s.field.today += a.min
  if (['inspect', 'fix', 'maintain'].includes(a.id)) t.pumpMinutes += a.min
  if (a.id === 'service') t.valveMinutes += a.min
  if (/^tech:(lines|mend|replace|retire|run|flush)$/.test(a.id)) {
    s.tech.dripMinutes += a.min
    s.tech.dripSpent += a.cost
  }
  if (a.id === 'irrigate') s.project.handMinutes += a.min
  s.left -= a.min
  s.cash -= a.cost
  t.spent += a.cost
  spend(s, a.id, a.cost)
  if (a.id === 'heat:backup') {
    t.backupNights++
    t.backupWh += a.wh
  }
  if (a.group === 'Household services') s.home.spent += a.cost
  const beforeGrid = t.grid
  power(s, a.wh, weather(s))
  if (a.id === 'heat:backup') t.backupGridWh += t.grid - beforeGrid
  if (a.group === 'Study & AI') t.study += a.min
  else if (!['film', 'read', 'visit'].includes(a.id)) {
    t.work += a.min
    s.workToday.diarist += a.min
  }
  s.today.push(a.id)
  const prior = s.cash + a.cost
  if (sameTask(s, a)) s.intent = null
  const skill = s.cfg.backyard && s.mode === 'home' ? skillFor(s, a.id) : 0
  const beforeErrors = mistakes(s)
  const result = a.work() + (s.mode === 'home' ? applyReading(s, a.id, skill) : '')
  if (s.cash > prior) earn(s, s.cash - prior, a.id === 'work')
  if (a.id === 'part' || a.id === 'orderSpare') {
    t.partsBought++
    t.spareSpent += a.cost
  }
  if (a.id === 'borrowPart') t.partsBorrowed++
  if (s.parts < partsBefore) {
    const used = partsBefore - s.parts
    if (['maintain', 'fix', 'service'].includes(a.id)) t.partsUsed += used
    else if (['repayPart', 'givePart'].includes(a.id)) t.partsGiven += used
  }
  if (heaterVisit) {
    const h = s.home
    if (heaterVisit === 'preventive') {
      h.heatPreventive++
      h.heatPreventiveMin += a.min
      h.heatPreventiveSpent += a.cost
    } else {
      h.heatBreakdowns++
      h.heatBreakdownMin += a.min
      h.heatBreakdownSpent += a.cost
    }
  }
  if (s.mode === 'home' && a.id === 'power:guard') {
    s.home.guardFits.push({ day: s.day, min: a.min, cost: a.cost })
  }
  if (batteryBefore) {
    const h = s.home
    h.replacements.push({
      day: s.day,
      min: a.min,
      cost: a.cost,
      healthBefore: batteryBefore.health,
      whBefore: batteryBefore.wh,
      chargeBefore: batteryBefore.charge,
      localBefore: batteryBefore.local,
      whAfter: capacity(s),
      chargeAfter: s.charge,
      localAfter: s.coverage.local.charge,
    })
  }
  trackEffort(s, a, beforeErrors)
  note(s, result, {
    kind: ['ask', 'advice'].includes(a.id) ? 'ai' : 'action',
    minutes: a.min,
    cash: s.cash - prior,
    wh: a.wh,
  })
}
function apply(s: State, id: string) {
  if (id.startsWith('away:')) return trip(s, id)
  if (id === 'book:adapt' && s.mode === 'home') {
    s.cfg.adaptiveStress = true
    s.cfg.fuelReserveDays = defaults.fuelReserveDays
    return
  }
  if (id === 'book:effort' && s.mode === 'home') {
    s.cfg.effortStress = true
    return
  }
  if (id === 'book:upgrade' && s.mode === 'home') {
    s.cfg.autoProjects = true
    s.cfg.continuousGreens = true
    return
  }
  if (id === 'book:goal') return readPage(s, apply, true)
  if (id === 'book:goalDay') return readDay(s, apply, true)
  if (id === 'book:page') return readPage(s, apply)
  if (id === 'book:day') return readDay(s, apply)
  if (id.startsWith('preserves:')) return preserveTrial(s, id, apply)
  if (id.startsWith('foodYear:')) return foodYear(s, id, apply)
  if (id.startsWith('garden:')) return gardenTrial(s, id, apply)
  if (id.startsWith('supply:')) return supplyTrial(s, id, apply)
  if (id.startsWith('maintenance:')) return pumpTrial(s, id, apply)
  if (id.startsWith('winter:')) return winter(s, id, apply)
  if (id.startsWith('money:')) return purchaseTrial(s, id)
  if (id.startsWith('resilience:')) return resilienceTrial(s, id, apply)
  if (id.startsWith('debug:')) return debugChange(s, id)
  if (id.startsWith('status:')) {
    note(s, statusEntry(s, id.slice(7)), {
      kind: 'status',
      ...(id === 'status:balance' ? { chart: trends(s) } : {}),
    })
    return
  }
  if (id.startsWith('tomorrow:') || id === 'later' || id === 'drop') {
    schedule(s, id)
    return
  }
  if (id.startsWith('note:')) {
    const text = id.slice(5).trim()
    if (!text || text.length > 4000) throw Error('Empty or oversized note')
    note(s, text, { kind: 'private' })
    return
  }
  if (id.startsWith('learn:')) {
    learn(s, id)
    return
  }
  if (id === 'end') {
    close(s)
    reminder(s)
    return
  }
  if (id === 'week') {
    for (let i = 0; i < 7; i++) apply(s, 'end')
    return
  }
  if (id === 'routine') {
    if (s.cfg.upkeep)
      tendHome(s, weather(s), (key) => {
        const a = choices(s).find((a) => a.id === key && !a.block)
        if (!a) return false
        perform(s, a)
        return true
      })
    for (const key of [
      'help',
      'repayPart',
      'return',
      'inspect',
      'fix',
      'pump',
      'wash',
      'irrigate',
      'shop:potato',
      'wood',
    ]) {
      if (s.intent?.id === key) continue
      if (key === 'pump' && s.water >= utilityNeed(s) + s.cfg.wash + s.cfg.bedWater) continue
      if (key === 'fix' && !s.diagnosed) continue
      if (key === 'wash' && s.dirt < 3) continue
      if (key === 'irrigate' && s.valve > 0) continue
      if (key === 'irrigate' && !s.beds.some((b) => b.crop && !b.ready && b.wet < 1)) continue
      if (key === 'shop:potato' && stock(s) >= s.cfg.people) continue
      if (key === 'wood' && s.fuel >= weather(s).heat) continue
      const a = choices(s).find((a) => a.id === key && !a.block)
      if (a) perform(s, a)
    }
    close(s)
    reminder(s)
    return
  }
  if (id === 'until') {
    for (let days = 0; days < 30; days++) {
      if (
        warning(weather(s)) ||
        s.field.issue ||
        s.beds.some((b) => b.ready) ||
        (s.intent && s.intent.due <= s.day)
      )
        break
      const due = s.spareDue
      apply(s, 'routine')
      if (
        (due >= 0 && due <= s.day) ||
        (s.intent && s.intent.due <= s.day) ||
        s.near.due === s.day ||
        s.promise === s.day ||
        s.due === s.day ||
        s.arrears ||
        waterShort(s) > 0 ||
        stock(s) < s.cfg.people ||
        weather(s).day === 1 ||
        s.diagnosed ||
        s.field.issue
      )
        break
    }
    return
  }
  if (id === 'routine7') {
    for (let i = 0; i < 7; i++) apply(s, 'routine')
    return
  }
  if (id.startsWith('focus:')) {
    const action = choices(s).find((a) => a.id === id.slice(6))
    if (!action) throw Error('Unknown plan')
    s.priority = action.id
    note(s, 'One thing first. ' + action.label + '.')
    return
  }
  const a = choices(s).find((a) => a.id === id)
  if (!a) throw Error('Unavailable action ' + id)
  perform(s, a)
  if (s.priority === id) s.priority = ''
}
export function run(initial: State, path: string[], observe?: (s: State, id: string) => void) {
  const state = structuredClone(initial)
  for (const id of path) {
    apply(state, id)
    observe?.(state, id)
  }
  return state
}
export const step = (s: State, id: string) => run(s, [id])
export function review(s: State) {
  const t = s.totals
  return [
    ...(s.mode === 'home' ? indexLines(s) : []),
    'Food · ' + t.home + ' of ' + t.meals + ' kg eaten came from home. ' + t.short + ' kg unmet.',
    'Pantry · ' +
      stock(s) +
      ' kg left. ' +
      t.harvest +
      ' harvested, ' +
      t.seed +
      ' reserved, ' +
      t.spoiled +
      ' lost.',
    'Outside food · ' +
      t.bought +
      ' kg bought, ' +
      t.received +
      ' exchanged, ' +
      t.gifts +
      ' given away.',
    'Water · ' +
      t.drawn +
      ' L pumped, ' +
      t.rain +
      ' caught, ' +
      t.delivered +
      ' brought in, ' +
      t.overflow +
      ' overflowed, ' +
      t.thirst +
      ' short.',
    'Power · ' + t.grid + ' Wh from the grid. ' + t.battery + ' Wh drawn from storage.',
    'House · ' +
      t.heat +
      ' bundles burned. ' +
      t.cold +
      ' cold nights, ' +
      t.dirty +
      ' days behind on washing.',
    'Money · ' +
      t.billed +
      ' zł billed, ' +
      t.spent +
      ' spent on purchases, ' +
      t.earned +
      ' earned. ' +
      s.arrears +
      ' still due.',
    'Neighbours · ' +
      t.help +
      ' min helping, ' +
      t.missed +
      ' missed commitments, ' +
      t.company +
      ' min visiting.',
    'Time · ' +
      t.work +
      ' min working, ' +
      t.study +
      ' studying, ' +
      t.leisure +
      ' for fun, ' +
      t.unplanned +
      ' left open.',
    'Tools · ' +
      t.pumpRepairs +
      ' pump repairs, ' +
      t.preventive +
      ' preventive services, ' +
      t.valveRepairs +
      ' valve repairs, ' +
      t.pumpMinutes +
      ' min on pump care, ' +
      t.valveMinutes +
      ' min on valve service. ' +
      t.partsUsed +
      ' spares used, ' +
      t.partsBought +
      ' bought for ' +
      t.spareSpent +
      ' zł, ' +
      t.partsBorrowed +
      ' borrowed, ' +
      t.partsGiven +
      ' returned or shared. ' +
      s.parts +
      ' spares left. ' +
      (s.drill ? 'Drill still borrowed.' : 'No tool on loan.'),
    'Garden tools · ' +
      s.tech.dripSpent +
      ' zł and ' +
      s.tech.dripMinutes +
      ' min on drip lines, ' +
      s.tech.repairs +
      ' repairs, ' +
      s.tech.replacements +
      ' replacements. Estimated ' +
      s.tech.handEstimate +
      ' min by hand' +
      (s.tech.retired ? '; lines retired.' : '.'),
    ...(s.mode === 'home'
      ? [
          'Helper · ' +
            s.helper.name +
            ' washed ' +
            t.helperLoads +
            ' loads in ' +
            t.helperMinutes +
            ' min; I spent ' +
            t.helperHandoff +
            ' min handing over.',
        ]
      : []),
  ]
}
export function priority(s: State) {
  const w = weather(s),
    c = s.cfg
  const attention = s.mode === 'home' && c.mentalLoad && s.mind.stress >= 3 ? outlook(s) : null
  const keys = [
    s.priority,
    potable(s) < drinkNeed(s) && wellOpen(s) ? 'pump' : '',
    potable(s) < drinkNeed(s) ? 'well:buy' : '',
    c.upkeep && w.heat && !s.home.heatLeft ? 'heat:repair' : '',
    c.upkeep && w.heat && !s.home.heatLeft ? 'heat:backup' : '',
    c.upkeep && !wellOpen(s) ? 'well:test' : '',
    s.near.due >= 0 && s.near.due <= s.day ? 'repayPart' : '',
    s.promise === s.day ? 'help' : '',
    s.due >= 0 && s.due <= s.day ? 'return' : '',
    s.day === 0 && !s.today.length ? s.openingAction : '',
    s.diagnosed ? 'fix' : '',
    s.spareDue >= 0 && s.spareDue <= s.day ? 'collectSpare' : '',
    s.diagnosed && !s.parts && s.spareDue < 0 ? 'part' : '',
    s.diagnosed && s.needsPart && !s.parts ? 'orderSpare' : '',
    s.diagnosed && s.needsPart && !s.parts ? 'borrowPart' : '',
    s.today.some((id) => id.startsWith('frame:')) ? 'cover:' : '',
    s.drill && !s.shed ? 'build' : '',
    s.drill && s.storeLeft ? 'return' : '',
    s.drill && !s.storeLeft ? 'store:frame' : '',
    s.drill && s.shed ? 'return' : '',
    s.order >= 0 ? 'door' : '',
    s.order >= 0 ? 'collect' : '',
    attention && !attention.rest && !attention.urgent.length ? 'read' : '',
    s.desk.model === 'downloaded' ? 'study:test' : '',
    s.desk.model === 'maintenance' ? 'study:restore' : '',
    s.desk.notes.some((x) => !x.verified) ? 'study:verify' : '',
    s.desk.notes.some((x) => !s.desk.index.includes(x.topic)) ? 'study:index' : '',
    !s.pump && c.well ? 'inspect' : '',
    s.water < utilityNeed(s) ? 'pump' : '',
    s.water < utilityNeed(s) ? 'carry' : '',
    stock(s) < c.people ? 'shop:potato' : '',
    stock(s) < c.people ? 'shop:' : '',
    stock(s) < c.people ? 'trade' : '',
    s.fuel < w.heat ? 'wood' : '',
    serviceDue(s) ? 'maintain' : '',
    s.preserving ? 'preserve' : '',
    s.preserving ? 'jars' : '',
    s.dirt >= 4 ? 'wash' : '',
    'field:weed',
    s.beds.some((b) => b.ready) ? 'lift:' : '',
    s.beds.some((b) => b.crop && !b.wet) ? 'irrigate' : '',
    s.fatigue > 1 ? 'film' : '',
    s.storeLeft ? 'store:work' : '',
    w.window ? 'plant:' : '',
    w.window ? 'clear' : '',
    s.lonely > 4 ? 'visit' : '',
    s.cash < c.bill ? 'work' : '',
    'count',
    'study:syllabus',
    'read',
  ]
  const options = actions(s)
  const pending = s.intent && s.intent.due <= s.day
  if (pending && !s.priority) {
    const planned = options.find((a) => sameTask(s, a))
    if (planned) return planned
  }
  for (const key of keys) {
    const a =
      key &&
      options.find(
        (x) =>
          (x.id === key || (key.endsWith(':') && x.id.startsWith(key))) &&
          (!x.block || key === s.priority) &&
          (!s.intent || x.id !== s.intent.id || key === s.priority),
      )
    if (a) return a
  }
}
