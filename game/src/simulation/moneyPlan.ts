import { choices } from './actions.ts'
import { rules } from '../needs/generated.ts'
import { utilityNeed } from './reserves.ts'
import { nextProject } from './projects.ts'
import { cashReserve, householdReserve, reserveParts } from './variety.ts'
import { note, weather, type State } from './state.ts'

export function paidWork(s: State, amount: number) {
  const c = s.cfg
  if (amount <= 0) return { jobs: 0, minutes: 0, possible: true, text: 'already covered' }
  if (s.mode !== 'home') return { jobs: 0, minutes: 0, possible: false, text: 'not in the household' }
  if (c.pay <= 0)
    return { jobs: 0, minutes: 0, possible: false, text: 'the configured wage is 0 zł, so no paid job covers it' }
  const jobs = Math.ceil(amount / c.pay)
  const minutes = jobs * c.jobMin
  const hours = Math.round(minutes / 6) / 10
  const oneADay = jobs > 1 ? ', one a day' : ''
  if (!c.cell)
    return {
      jobs,
      minutes,
      possible: false,
      text: jobs + ' paid job' + (jobs === 1 ? '' : 's') + ' (' + hours + ' h' + oneADay + ') would be needed, but there is no cell coverage',
    }
  return {
    jobs,
    minutes,
    possible: true,
    text:
      jobs +
      ' paid job' +
      (jobs === 1 ? '' : 's') +
      ' (' +
      hours +
      ' h' +
      oneADay +
      ') at ' +
      c.pay +
      ' zł' +
      (weather(s).signal ? '' : ' once the signal returns'),
  }
}

export function toiletSaving(s: State) {
  const c = s.cfg,
    h = s.home
  const interval = Math.max(1, Math.floor(c.toiletLimit / Math.max(1, c.people)))
  const tankDays = Math.ceil((0.75 * c.wasteCapacity) / Math.max(1, utilityNeed(s)))
  const monthly =
    (c.truckCost * 30) / (h.monthly ? Math.min(30, tankDays) : tankDays) -
    (c.toiletService * 30) / interval
  return {
    interval,
    tankDays,
    monthly: Math.round(monthly),
    paysBack: rules.paysBack(c.toiletCost, monthly, c.paybackMonths),
  }
}

export function knownIntervals(s: State) {
  const c = s.cfg,
    h = s.home,
    t = s.tech
  const observed = [
    c.well ? 'pump ' + s.pump + '/' + c.wear + ' runs' : '',
    c.house ? 'heater ' + h.heatLeft + '/' + c.heatLife + ' cold nights' : '',
    c.well ? 'filter ' + h.life + '/' + c.filterLife + ' L' : '',
    c.upkeep ? 'toilet ' + h.toiletUse + '/' + c.toiletLimit + ' uses' : '',
    t.runs >= 0 ? 'drip ' + t.life + '/' + c.dripLife + ' passes' : '',
  ].filter(Boolean)
  return (observed.length ? 'Known intervals · ' + observed.join(' · ') : 'No service interval has started yet.') +
    '. These are counts, not predicted failure dates.'
}

export function unknownCosts() {
  return 'Outside this reserve · roof, tools, health, accidents and fires have no modelled life or price; the planned healthcare and emergency risks remain planning scope.'
}

export function reserveLines(s: State) {
  const parts = reserveParts(s)
  const total = householdReserve(s)
  const totalWork = paidWork(s, total)
  const access = !s.cfg.shop
    ? 'No shop nearby · local purchases are unavailable; ' +
      (s.cfg.cell ? 'orders can still be placed by cell with postage.' : 'there is no cell coverage for orders either.')
    : ''
  return [
    'Household reserve · ' +
      total +
      ' zł' +
      (parts.length
        ? ' · ' +
          parts
            .map((part) => part.label + ' ' + part.amount + ' zł')
            .join(' · ')
        : ' · nothing due'),
    parts.length
      ? 'Unavoidable purchases · ' +
        parts
          .map((part) => part.label + ' ' + part.amount + ' zł: ' + paidWork(s, part.amount).text)
          .join(' · ') +
        '.'
      : 'Unavoidable purchases · none are overdue or near a known service interval.',
    'Reserve in paid work · ' + totalWork.text + '.',
    access,
    knownIntervals(s),
    unknownCosts(),
  ].filter(Boolean)
}

function planCandidate(s: State) {
  if (s.cfg.autoProjects) return nextProject(s)
  const copy = structuredClone(s)
  copy.cfg.autoProjects = true
  return nextProject(copy)
}

export function nextPurchaseLines(s: State) {
  const next = planCandidate(s)
  const toiletPossible =
    s.cfg.shop && !s.home.toilet && s.cfg.toiletLimit >= s.cfg.people && utilityNeed(s) > 0
  const saving = toiletPossible ? toiletSaving(s) : null
  const lines: string[] = []
  if (next) {
    const extra = Math.max(0, next.reserve - cashReserve(s))
    const target = householdReserve(s) + extra + next.cost
    const gap = Math.max(0, target - s.cash)
    const work = paidWork(s, gap)
    lines.push(
      'Next purchase · ' +
        next.label +
        ' · ' +
        next.min +
        ' min · ' +
        next.cost +
        ' zł · after this plan ' +
        (gap ? 'save another ' + gap + ' zł (' + work.text + ')' : 'funded'),
    )
  } else {
    lines.push('Next purchase · no optional purchase is queued.')
  }
  if (saving && !saving.paysBack)
    lines.push(
      'Purchase that saves little after maintenance · composting toilet ' +
        s.cfg.toiletCost +
        ' zł ' +
        (saving.monthly > 0
          ? 'would save about ' + saving.monthly + ' zł a month'
          : 'would not save money') +
        ' after container service; it does not pay back in ' +
        s.cfg.paybackMonths +
        ' months. I will keep the tank and postpone it.',
    )
  return lines
}

function toiletComparison(s: State) {
  const c = s.cfg,
    h = s.home
  const extra = c.toiletService + (h.waste && !h.truck ? c.truckCost : 0)
  const target = householdReserve(s) + extra + c.toiletCost
  const missing = Math.max(0, target - s.cash)
  const work = paidWork(s, missing)
  const saving = toiletSaving(s)
  const move = paidWork(s, Math.max(0, target - s.cash))
  const truck = 'a pump-out truck every ' + saving.tankDays + ' days; the vehicle costs ' + c.truckCost + ' zł a visit'
  const now = s.cash >= target
  return [
    (now ? 'Buy now · ' : 'Buy now · not funded · ') +
      'composting toilet ' +
      c.toiletCost +
      ' zł and ' +
      120 +
      ' min. ' +
      (now
        ? 'I can pay and still keep ' + (s.cash - target) + ' zł above the household reserve.'
        : 'I am ' + missing + ' zł short; ' + work.text + '.'),
    now
      ? 'Save · already funded; no extra job is needed.'
      : 'Save · take ' +
        (c.pay > 0 ? work.text + ' until the toilet and service reserve are covered.' : 'no paid work; the wage is 0 zł'),
    'Repair · keep the sealed tank working: ' + truck + '.',
    'Do without · keep the flush toilet; ' +
      (saving.monthly > 0
        ? 'the toilet would save about ' + saving.monthly + ' zł a month after service'
        : 'it would not save money after service') +
      '.',
    saving.paysBack
      ? 'Reader’s choice · ' +
        (now ? 'buy now' : 'save for it') +
        ': after service the toilet saves about ' +
        saving.monthly +
        ' zł a month, enough to pay back in ' +
        c.paybackMonths +
        ' months.'
      : 'Reader’s choice · postpone and keep the tank: after service the toilet ' +
        (saving.monthly > 0
          ? 'saves only about ' + saving.monthly + ' zł a month'
          : 'does not save money') +
        ', so it does not pay back in ' +
        c.paybackMonths +
        ' months.',
  ]
}

function genericComparison(s: State, next: NonNullable<ReturnType<typeof nextProject>>) {
  const extra = Math.max(0, next.reserve - cashReserve(s))
  const target = householdReserve(s) + extra + next.cost
  const missing = Math.max(0, target - s.cash)
  const affordable = s.cash >= target
  const options = choices(s)
  const repair = next.id.startsWith('tech:')
    ? options.find((a) => a.id === 'tech:mend' && !a.block)
    : undefined
  return [
    (affordable ? 'Buy now · ' : 'Buy now · not funded · ') +
      next.label +
      ' · ' +
      next.cost +
      ' zł · ' +
      next.min +
      ' min.' +
      (affordable ? ' I can pay and keep the reserve.' : ' I am ' + missing + ' zł short; ' + paidWork(s, missing).text + '.'),
    'Save · ' + paidWork(s, missing).text + ' then buy ' + next.label + '.',
    repair
      ? 'Repair · ' + repair.label + ' for ' + repair.cost + ' zł and ' + repair.min + ' min first; it can delay the purchase.'
      : 'Repair · no repair alternative is offered for this item.',
    'Do without · keep working with the present equipment; the next bill, food and known services stay first.',
    affordable
      ? 'Reader’s choice · buy now: the reserve and the purchase are already covered.'
      : 'Reader’s choice · save first; the purchase waits until the household reserve is covered.',
  ]
}

export function comparisonReport(s: State) {
  const next = planCandidate(s)
  const toiletPossible = s.cfg.shop && !s.home.toilet && s.cfg.toiletLimit >= s.cfg.people && utilityNeed(s) > 0
  const lines = [
    'Purchase comparison · same household, seed and prices; paid work is ' + s.cfg.pay + ' zł a job',
    ...(toiletPossible
      ? toiletComparison(s)
      : next
        ? genericComparison(s, next)
        : ['No purchase is waiting. The household reserve stays available for bills, food and services.']),
    'No time used · the real diary and cash are unchanged; run the chosen policy yourself if it still suits the household.',
  ]
  return lines.join('\n')
}

export function planLines(s: State) {
  return [...reserveLines(s), ...nextPurchaseLines(s)]
}

export function purchaseTrial(s: State, id: string) {
  if (id !== 'money:compare') throw Error('Unknown purchase comparison')
  note(s, comparisonReport(s), { kind: 'status' })
}

export { householdReserve }
