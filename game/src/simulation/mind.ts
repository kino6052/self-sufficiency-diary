import { pendingHeat } from './money.ts'
import { adapt, effort, effortDay } from './effort.ts'
import { waterShort } from './reserves.ts'
import { dripDue } from './gardenTech.ts'
import { rules } from '../needs/generated.ts'
import { ready } from './ogorod.ts'
import { stock, weather, type State } from './state.ts'

const responsibilities: [string, RegExp][] = [
  [
    'water',
    /^(pump|water|carry|inspect|fix|maintain|part|valve|service|tech:(flush|mend|replace|retire))$/,
  ],
  ['heating', /^(wood|fuel|seal)$/],
  [
    'beds',
    /^(rows:|fruit:|gravity:|plot:|clear|expand|soil:|amend:|compost|plant:|seed:|lift:|keep:|mulch:|field:|irrigate|tech:(sow|hoe|run|test))/,
  ],
  ['windowsill', /^tech:(tray|mist|cut)$/],
  ['spinach rack', /^tech:(tend|rack)$/],
  ['pantry', /^(dry|portion|preserve|jars|shop:|basket)/],
  ['building', /^(store:|build|order|collect|borrow|return|frame:|cover:|open:)/],
  ['paid work', /^work$/],
  ['promises', /^(promise|help|trade|repayPart)$/],
  ['planning', /^(advice|forecast|study:|seminar:|try:|answer:)/],
]
// Follow one planting until the first outdoor harvest. A cut buys breathing room.
function waiting(s: State) {
  return (
    s.cfg.waitDays > 0 &&
    !s.totals.harvest &&
    !(s.today.includes('tech:cut') && s.tech.cuts <= 1) &&
    (s.beds.some((b) => b.crop && !b.ready) || s.plot.strips.some((b) => !ready(s, b)))
  )
}
function checkGrowth(s: State, away: boolean) {
  const m = s.mind
  m.progress = ''
  m.wait = waiting(s) ? m.wait + 1 : 0
  if (!m.wait) {
    m.sample = ''
    m.stalled = false
    return
  }
  if (away || m.wait % 7) return
  const bed = s.beds.find((b) => b.crop && !b.ready)
  const row = s.plot.strips.find((b) => !ready(s, b))
  const crop = bed ?? row
  if (!crop) return
  const key = bed
    ? 'bed' + s.beds.indexOf(bed) + '/' + bed.planted
    : 'row' + row?.start + '/' + row?.day
  const comparison = m.sample === key ? m.growth : 0
  const age = s.day - ('planted' in crop ? crop.planted : crop.day)
  m.stalled = crop.growth <= comparison
  const sign =
    crop.growth > comparison
      ? 'New growth.'
      : crop.growth < comparison
        ? 'Some growth lost.'
        : 'No new growth.'
  const feeling =
    m.wait === Math.ceil(s.cfg.waitDays / 7) * 7
      ? ' Waiting for a first harvest is wearing on me.'
      : m.stalled
        ? ' I’m starting to doubt my plan.'
        : ''
  m.progress =
    'I checked the ' +
    crop.crop +
    ' · day ' +
    age +
    (bed ? ' of about ' + bed.days : '') +
    '. ' +
    sign +
    (bed?.cause ? ' Last check · ' + bed.cause + '.' : '') +
    feeling
  m.sample = key
  m.growth = crop.growth
}
// Group related chores into one concern. Only visible conditions enter the diary.
export function outlook(s: State) {
  const c = s.cfg,
    m = s.mind,
    w = weather(s)
  const urgent: string[] = [],
    open: string[] = []
  if (stock(s) < c.people) urgent.push('food for tonight')
  if (waterShort(s)) urgent.push('water for tonight')
  if (!s.home.backup && w.heat && (s.fuel < w.heat || (c.upkeep && !s.home.heatLeft)))
    urgent.push('heat tonight')
  if (c.upkeep && (s.home.pest || s.home.grime >= 7)) open.push('the kitchen')
  if (c.upkeep && s.home.waste >= c.wasteCapacity * 0.75) urgent.push('the sealed tank')
  if (c.well && !s.pump) urgent.push('the stopped pump')
  else if (c.well && s.pump < c.wear && s.pump <= c.serviceWarning) open.push('pump service')
  if (s.arrears || (w.bill && s.cash < c.bill + pendingHeat(s))) urgent.push('unpaid bills')
  if (s.field.issue && !s.field.issue.tried) urgent.push('wilting plants')
  if (s.promise === s.day || (s.drill && s.due <= s.day)) urgent.push('a promise due today')
  else if (s.promise > s.day || s.drill || s.near.due >= 0) open.push('a commitment')
  if (s.storeLeft || s.order >= 0) open.push('the unfinished pantry rack')
  if (
    s.fruit.apple.ripe ||
    s.fruit.berry.ripe ||
    s.beds.some((b) => b.ready) ||
    s.plot.strips.some((b) => ready(s, b))
  )
    open.push('the harvest')
  if (
    s.beds.some(
      (b) => b.crop && !b.ready && ((!b.wet && !w.rain) || (c.fieldRisks && s.day >= b.weedDue)),
    )
  )
    open.push('bed care')
  if (s.replayRules !== 1 && s.tech.tray) open.push('the windowsill greens')
  if (s.tech.rack && !s.tech.tended) open.push('the spinach rack')
  if (dripDue(s) || s.tech.runs === 0 || s.valve === 0) open.push('irrigation maintenance')
  const elapsed = m.wait + 1 - c.waitDays
  const unsure = waiting(s) && elapsed >= 0 && elapsed % (m.stalled ? 4 : 8) === 0
  if (unsure) open.push('waiting for the first harvest')
  const rest = s.today.some((id) => ['film', 'visit', 'read'].includes(id))
  const plan = s.today.includes('think') || !!(s.intent && s.intent.due > s.day)
  // A written plan can put one nonurgent concern aside. Leisure never erases a shortage.
  const pending = Math.max(0, open.length - Number(plan))
  const domains = responsibilities
    .filter(([, pattern]) => s.today.some((id) => pattern.test(id)))
    .map(([name]) => name)
  const crowded = domains.length >= c.attentionLimit
  // No time off from daily checks can keep a small system on my mind, too.
  const watching =
    s.plot.strips.length > 0 ||
    (s.replayRules !== 1 && s.tech.tray) ||
    s.tech.rack ||
    s.beds.some((b) => b.crop && !b.ready) ||
    (s.pump === 0 && c.well)
  const watchDays = watching && !rest ? m.watchDays + 1 : 0
  const alwaysOn = watchDays >= c.strainDays && !plan
  // Space out worry so it cannot displace the same weekly lesson every time.
  const worry = Number(unsure)
  const burden = worry + urgent.length * 2 + pending + ((crowded && !rest) || alwaysOn ? 2 : 0)
  const quiet =
    !urgent.length &&
    pending + worry <= 1 &&
    (rest || (!crowded && !alwaysOn && s.left >= c.quietMin))
  const pressure = burden >= 4 ? 2 : burden >= 2 ? 1 : 0
  const recovery =
    (quiet ? (rest ? 2 : 1) : Number(rest)) + Number(s.today.includes('tech:cut') && !urgent.length)
  const strain = !quiet && !rest && m.streak >= c.strainDays - 1 && pressure === 0 ? 1 : 0
  const { load } = effort(s)
  // A slow day with an actual break can clear the routine load completely.
  const dayOff =
    quiet &&
    rest &&
    !pending &&
    !m.outings &&
    !m.mistakes &&
    !m.houseMinutes &&
    !m.manualMinutes &&
    s.left >= c.quietMin &&
    s.today.every((id) => ['read', 'film', 'think'].includes(id))
  const tomorrow = rules.residualStress(
    rules.nextStress(m.stress, pressure, strain + (rest ? load / 2 : load), recovery),
    dayOff ? 0 : load,
  )
  return { urgent, open, domains, watchDays, alwaysOn, quiet, plan, rest, tomorrow }
}
// Freeze known needs before eating and drawing water. A failed remedy is only
// discovered when the field resolves, never in the preview.
export function evening(s: State, away = false) {
  const m = s.mind
  const view = away
    ? { urgent: [], open: [], quiet: true, tomorrow: Math.max(0, m.stress - 1), watchDays: 0 }
    : outlook(s)
  checkGrowth(s, away)
  return { view, wrong: s.field.mistakes, tray: s.tech.tray, away }
}
export function closeMind(s: State, night: ReturnType<typeof evening>) {
  const m = s.mind
  const { urgent, open, quiet, watchDays } = night.view
  const late =
    night.away || !s.cfg.effortStress
      ? 0
      : s.field.mistakes -
        night.wrong +
        Number(night.tray > 0 && !s.tech.tray && s.tech.dryDays >= 2)
  const tomorrow = rules.residualStress(night.view.tomorrow + rules.effortLoad(0, 0, late), 0)
  m.watchDays = watchDays
  m.news = ''
  if (late) m.news = 'I kept replaying what went wrong.'
  else if (m.stress < 3 && tomorrow >= 3)
    m.news =
      'I was still thinking about ' +
      (urgent[0] ??
        open[0] ??
        (m.mistakes ? 'my mistake' : m.houseMinutes ? 'the housework' : 'tomorrow’s chores')) +
      ' when I went to bed.'
  else if (m.stress >= 3 && tomorrow < 3 && quiet)
    m.news = 'For once I stopped rehearsing tomorrow’s jobs. The evening felt like mine.'
  if (
    !m.news &&
    !night.away &&
    s.cfg.effortStress &&
    m.houseMinutes &&
    (m.outings >= 2 || m.houseMinutes >= 60) &&
    s.day - m.lastChoreNote >= 14
  ) {
    m.news =
      m.outings >= 2
        ? 'I went out ' + m.outings + ' times. The housework still needed doing.'
        : 'I spent ' + m.houseMinutes + ' minutes on chores. No wonder I’m tired.'
    m.lastChoreNote = s.day
  }
  if (tomorrow >= 3) m.highDays++
  if (quiet) m.quietDays++
  const before = m.tolerance
  adapt(s, night.away)
  if (!m.news && before < 25 && m.tolerance >= 25)
    m.news = 'The same chores take just as long, but they feel easier now.'
  if (!m.news && before >= 25 && m.tolerance < 25)
    m.news = 'After that long break I’ll ease back into the heavier jobs.'
  Object.assign(m, effortDay())
  m.stress = tomorrow
  m.streak = quiet ? 0 : m.streak + 1
  m.evenings.push(quiet)
  if (m.evenings.length > 30) m.evenings.shift()
}
export function mindLines(s: State) {
  const m = s.mind
  const v = outlook(s)
  const { routine, load, now } = effort(s)
  const lines = ['Stress ' + now + '/5 · ' + v.tomorrow + '/5 tomorrow if I stop here']
  if (s.cfg.adaptiveStress && s.cfg.effortStress) {
    const fading = m.lightDays > s.cfg.restGraceDays && m.tolerance > 0
    const saving = Math.round(100 * rules.toleratedShare(m.tolerance))
    lines.push(
      'Fitness ' +
        Math.round(m.fitness) +
        '/100 · stress tolerance ' +
        Math.round(m.tolerance) +
        '/100' +
        (saving ? ' · ' + saving + '% less strain from chores and trips' : ''),
    )
    if (fading) lines.push(m.lightDays + ' light days in a row. I’m losing some conditioning.')
  }
  if (load) {
    const jobs = [
      routine ? 'Cooking, dishes and tidying · ' + routine + ' min' : '',
      m.houseMinutes ? 'Other chores · ' + m.houseMinutes + ' min' : '',
      m.manualMinutes ? 'Outside work and trips · ' + m.manualMinutes + ' min' : '',
      m.outings ? 'Trips outside · ' + m.outings : '',
      m.mistakes ? 'Mistakes · ' + m.mistakes : '',
    ]
    lines.push(jobs.filter(Boolean).join(' · '))
  }
  if (v.domains.length >= s.cfg.attentionLimit)
    lines.push('Attention split between ' + v.domains.join(', ') + '.')
  if (v.alwaysOn) lines.push('Days on call without a break · ' + v.watchDays)
  if (v.urgent.length) lines.push('Needs attention · ' + v.urgent.join(', '))
  if (v.open.length) lines.push('On my mind · ' + v.open.join(', '))
  if (m.evenings.length)
    lines.push(
      'Evenings I switched off · ' + m.evenings.filter(Boolean).length + ' of ' + m.evenings.length,
    )
  if (s.day) lines.push('High-stress days since arrival · ' + m.highDays + ' / ' + s.day)
  lines.push(
    v.quiet
      ? 'I can put the property out of mind tonight.'
      : v.urgent.length
        ? 'I’ll start with ' + v.urgent[0] + '.'
        : v.alwaysOn
          ? 'I could switch off for a chapter of my novel.'
          : !v.plan && v.open.length
            ? 'One written plan can take a job off my mind.'
            : v.rest
              ? 'I took a break, but I’m still thinking about the work.'
              : 'I could leave time for a book, a film or a visit.',
  )
  return lines
}
