import { nutritionLines } from './nutrition.ts'
import { peakWeek } from './helper.ts'
import { indexLines } from './independence.ts'
import { date, labels, stock, weather, type Config, type Entry, type State } from './state.ts'
import { review } from './engine.ts'
import { period } from './seasons.ts'
import { plotLines } from './ogorod.ts'
import { knownIntervals, unknownCosts } from './moneyPlan.ts'
import { growingPlan, yieldLines } from './growingPlan.ts'
import { shipment } from './supplies.ts'
import { wellStatus } from './household.ts'
import { lessons, sources } from '../../../shared/guide/content.ts'
import { audits } from '../../../shared/guide/audit.ts'

const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]))

const count = (n: number, one: string, many = one + 's') => n + ' ' + (n === 1 ? one : many)

export type JournalOptions = {
  privateNotes?: boolean
  notes?: Record<string, string>
}

function receipt(entry: Entry) {
  const parts: string[] = []
  if (typeof entry.minutes === 'number') parts.push(entry.minutes + ' min')
  if (typeof entry.cash === 'number')
    parts.push('cash ' + (entry.cash > 0 ? '+' : '') + entry.cash + ' zł')
  if (typeof entry.wh === 'number') parts.push(entry.wh + ' Wh')
  return parts.length ? 'Record · ' + parts.join(' · ') : ''
}

function privateCount(s: State, notes: Record<string, string>) {
  return (
    s.log.filter((entry) => entry.kind === 'private').length +
    Object.values(notes).filter((text) => text.trim()).length
  )
}

function diary(s: State, notes: Record<string, string>, includePrivate: boolean) {
  const days = new Map<number, string[]>()
  const add = (day: number, line: string) => {
    if (!line) return
    const lines = days.get(day) ?? []
    lines.push(line)
    days.set(day, lines)
  }
  for (const entry of s.log) {
    if (entry.kind === 'private' && !includePrivate) continue
    add(entry.day, (entry.kind === 'private' ? 'My note · ' : '') + entry.text)
    for (const line of entry.record ?? []) add(entry.day, line)
    const point = entry.chart?.at(-1)
    if (point)
      add(
        entry.day,
        point.from +
          ' – ' +
          point.to +
          ' · Home food ' +
          Math.round(point.food * 1000) / 10 +
          '% · Garden ' +
          point.minutes +
          ' min · ' +
          (point.stress === null
            ? 'Stress untracked'
            : 'Avg stress ' + Math.round(point.stress * 10) / 10 + '/5') +
          ' · Costs ' +
          point.cost +
          ' zł including bills.',
      )
    add(entry.day, receipt(entry))
  }
  for (const [key, text] of Object.entries(notes)) {
    if (!text.trim() || !includePrivate) continue
    add(Number(key), 'My note · ' + text)
  }
  return [...days].sort(([a], [b]) => a - b)
}

function nextBillDay(s: State) {
  for (let day = s.day; day <= s.day + 40; day++)
    if (new Date(s.start + (day + 1) * 86400000).getUTCDate() === 1) return day
  return s.day
}

function landLines(s: State) {
  const planted = s.beds.filter((bed) => bed.crop)
  const crops = [...new Set(planted.map((bed) => bed.crop!))]
  return [
    ...plotLines(s),
    'Beds marked · ' +
      s.beds.length +
      ' · planted ' +
      planted.length +
      ' · ready to lift ' +
      planted.filter((bed) => bed.ready).length +
      ' · covered or framed ' +
      s.beds.filter((bed) => bed.covered || bed.framed).length +
      '.',
    'Crops in beds · ' + (crops.length ? crops.join(', ') : 'none') + '.',
  ]
}

function taskLines(s: State) {
  const c = s.cfg,
    w = weather(s),
    n = s.world.settings.neighbour,
    tasks: string[] = []
  if (s.intent)
    tasks.push(
      'Next planned task · ' +
        s.intent.label +
        ' · due ' +
        date(s, s.intent.due) +
        ' · ' +
        s.intent.min +
        ' min · ' +
        s.intent.cost +
        ' zł' +
        (s.intent.wh ? ' · ' + s.intent.wh + ' Wh' : ''),
    )
  if (s.near.due >= 0)
    tasks.push('Return a spare part to ' + n + ' by ' + date(s, s.near.due) + '.')
  if (s.promise >= 0) tasks.push('Help ' + n + ' on ' + date(s, s.promise) + '.')
  if (s.due >= 0) tasks.push('Borrowed drill · return by ' + date(s, s.due) + '.')
  if (s.spareDue >= 0) tasks.push(shipment(s) + '.')
  if (s.order >= 0) tasks.push('Boards ordered · delivery due ' + date(s, s.order) + '.')
  return [
    'Season · planting window ' +
      (w.window ? 'open' : 'closed') +
      ' · 17 Apr – ' +
      c.plantingEnd +
      ' May each year' +
      (c.ogorod ? ' · open rows sow in batches of ' + c.rowBatch + ' m².' : '.'),
    ...(c.house
      ? [
          'Heating today · ' +
            w.heat +
            ' fuel bundle' +
            (w.heat === 1 ? '' : 's') +
            ' needed · ' +
            s.fuel +
            ' on hand.',
        ]
      : []),
    ...(tasks.length ? tasks : ['No dated task is recorded.']),
  ]
}

function inputLines(s: State) {
  const t = s.totals,
    plan = growingPlan(s)
  return [
    'On hand · ' +
      stock(s) +
      ' kg food · ' +
      s.water +
      ' L water · ' +
      count(s.fuel, 'fuel bundle') +
      ' · ' +
      count(s.compost, 'compost batch', 'compost batches') +
      ' · ' +
      count(s.boards, 'board') +
      ' · ' +
      count(s.parts, 'spare') +
      ' · ' +
      count(s.jars, 'empty jar') +
      '.',
    'Planting stock lots · ' +
      Object.entries(s.seeds)
        .map(([crop, lots]) => crop + ' ' + lots)
        .join(' · ') +
      '.',
    'Realized since arrival · ' +
      t.bought +
      ' kg purchased · ' +
      t.home +
      ' kg eaten from home · ' +
      t.short +
      ' kg unmet · ' +
      t.harvest +
      ' kg harvested · ' +
      t.seed +
      ' kg kept for seed · ' +
      t.spoiled +
      ' kg lost.',
    'Paid since arrival · ' +
      t.spent +
      ' zł purchases · ' +
      t.paid +
      ' zł bills · ' +
      t.earned +
      ' zł earned · ' +
      s.arrears +
      ' zł still due.',
    'Planning estimate for a year · ' +
      plan.total +
      ' beds · ' +
      plan.rows.map((row) => row.crop + ' ' + row.kg + ' kg · ' + row.beds + ' beds').join(' · ') +
      '. Assumes 12% extra for losses; yields depend on soil and weather.',
    ...yieldLines(s),
  ]
}

function serviceLines(s: State) {
  const c = s.cfg,
    h = s.home,
    t = s.tech,
    lastBattery = h.replacements.at(-1)
  return [
    knownIntervals(s),
    h.test
      ? 'Water sample · sent ' +
        date(s, h.sampleDay) +
        ' · result due in ' +
        h.test +
        ' day' +
        (h.test === 1 ? '' : 's') +
        '.'
      : '',
    h.reportDay >= 0
      ? 'Water report · dated ' + date(s, h.reportDay) + ' · ' + wellStatus(s) + '.'
      : '',
    h.bore ? 'New bore · contractor due in ' + h.bore + ' days.' : '',
    lastBattery
      ? 'Battery replacements · ' +
        h.replacements.length +
        ' · last ' +
        date(s, lastBattery.day) +
        ' · ' +
        lastBattery.cost +
        ' zł · before ' +
        lastBattery.whBefore +
        ' Wh, after ' +
        lastBattery.whAfter +
        ' Wh.'
      : '',
    h.heatPreventive + h.heatBreakdowns
      ? 'Heater care · ' +
        h.heatPreventive +
        ' preventive visits and ' +
        h.heatBreakdowns +
        ' breakdowns · ' +
        h.heatPreventiveSpent +
        ' zł preventive · ' +
        h.heatBreakdownSpent +
        ' zł repairs; dates are in the diary receipts.'
      : '',
    h.guardFits.length
      ? 'Voltage guard · last fitted ' +
        date(s, h.guardFits.at(-1)!.day) +
        ' · ' +
        h.guardFits.length +
        ' fitting' +
        (h.guardFits.length === 1 ? '' : 's') +
        ' · ' +
        h.guard +
        ' protected events left.'
      : '',
    t.runs >= 0
      ? 'Drip lines · ' +
        (t.retired ? 'retired' : t.life ? t.life + ' hose passes left' : 'stopped or worn out') +
        ' · ' +
        t.repairs +
        ' repairs · ' +
        t.replacements +
        ' replacements' +
        (c.dripLife > 0 ? '.' : ' · wear is off in this diary.')
      : '',
    'Service dates are recorded only when the diary has them; the counts above are not predicted failure dates.',
  ].filter(Boolean)
}

function billLines(s: State) {
  const c = s.cfg,
    h = s.home,
    t = s.totals
  return [
    'Amounts and intervals here come from the diary settings; they are estimates, not observed bills.',
    'Monthly bill · ' +
      c.bill +
      ' zł · charged on the last day of each month · next ' +
      date(s, nextBillDay(s)) +
      '.',
    'Backup heat · ' +
      t.backupGridWh / 1000 +
      ' kWh direct mains at ' +
      c.backupGrosz +
      ' gr/kWh extra · ' +
      t.backupBilled +
      ' zł included in bills.',
    'Bills realized · ' +
      t.billed +
      ' zł billed · ' +
      t.paid +
      ' zł paid · ' +
      s.arrears +
      ' zł still due.',
    ...(c.upkeep && !h.toilet
      ? [
          'Sealed tank pump-out · ' +
            c.truckCost +
            ' zł a visit · ' +
            (h.monthly
              ? 'booked every 30 days' +
                (h.next >= 0 ? ' · next booked day ' + date(s, h.next) : '')
              : 'booked when the ' + c.wasteCapacity + ' L tank fills') +
            '.',
        ]
      : []),
    ...(h.toilet
      ? [
          'Composting toilet · ' +
            c.toiletService +
            ' zł a container service · every ' +
            c.toiletLimit +
            ' person-days · used ' +
            h.toiletUse +
            '/' +
            c.toiletLimit +
            '.',
        ]
      : []),
    ...(c.house
      ? [
          'Heater service · ' +
            c.heatService +
            ' zł after ' +
            c.heatLife +
            ' cold nights · ' +
            h.heatLeft +
            ' cold nights left.',
        ]
      : []),
    ...(c.well && h.result === 'treated'
      ? [
          'Filter cartridge · ' +
            c.cartridgeCost +
            ' zł after ' +
            c.filterLife +
            ' L · ' +
            h.life +
            ' L left.',
        ]
      : []),
  ]
}

function assumptionLines(s: State) {
  const t = s.totals
  const keys = [...new Set([...s.read, ...s.read.flatMap((id) => lessonById.get(id)?.refs ?? [])])]
  const readAudits = keys.flatMap((key) => {
    const audit = audits[key]
    return audit
      ? [
          'Guide assumption · ' + key + ' · ' + audit.assumption,
          'Next check · ' + audit.nextObservation,
        ]
      : []
  })
  const lastUnknown = s.consultations.at(-1)?.unknown ?? []
  return [
    'Model assumptions · prices, yields, shelf lives, service intervals, travel and repair times are game estimates set in the settings below, not measurements.',
    unknownCosts(),
    s.years.length
      ? 'Annual evidence · ' +
        s.years.length +
        ' year' +
        (s.years.length === 1 ? '' : 's') +
        ' recorded; see the annual figures and the diary.'
      : 'Annual evidence · none yet; the first annual comparison comes after 365 completed days.',
    t.short + t.thirst + t.cold
      ? 'Realized shortages so far · ' +
        t.short +
        ' kg food · ' +
        t.thirst +
        ' L water · ' +
        t.cold +
        ' cold nights.'
      : 'Realized shortages so far · none recorded.',
    ...(s.estimate && s.estimate.eaten === undefined
      ? [
          'Open check · a food count on ' +
            date(s, s.estimate.day) +
            ' still needs its gifts and waste reconciled.',
        ]
      : []),
    ...(s.arrears ? ['Open bill · ' + s.arrears + ' zł still due.'] : []),
    ...readAudits,
    ...lastUnknown.map((line) => 'Last AI answer still open · ' + line),
    ...(s.read.length
      ? []
      : ['No guide lesson read yet; no source assumption has been checked in this diary.']),
    audits.tools.bookStatus,
    audits.tools.seminarStatus,
  ]
}

function sourceLines(s: State) {
  const read = s.read.flatMap((id) => {
    const lesson = lessonById.get(id)
    return lesson ? [lesson] : []
  })
  const lines: string[] = []
  if (!read.length) lines.push('Read · no guide lesson yet.')
  else {
    lines.push(
      'Read · ' +
        read.length +
        ' guide lesson' +
        (read.length === 1 ? '' : 's') +
        ' · applied in a chore · ' +
        s.applied.length +
        '.',
    )
    for (const lesson of read) {
      const refs = lesson.refs.flatMap((key) => {
        const source = sources[key]
        return source ? [source] : []
      })
      lines.push(
        'Read · ' +
          lesson.title +
          ' · book pp. ' +
          lesson.pages.join(', ') +
          ' · ' +
          (refs.length
            ? refs.map(([name, url]) => name + ' · ' + url).join(' · ')
            : 'no external source attached') +
          (s.applied.includes(lesson.id) ? ' · applied in a chore' : ''),
      )
    }
    lines.push(
      'References · page numbers and links are references, not independently checked text.',
    )
  }
  if (s.course.saved || s.course.skills.length)
    lines.push(
      'Course · ' +
        (s.course.saved ? 'saved offline' : 'not saved') +
        ' · ' +
        s.course.skills.length +
        ' case' +
        (s.course.skills.length === 1 ? '' : 's') +
        ' solved' +
        (s.course.skills.length ? ' · file numbers ' + s.course.skills.join(', ') : '') +
        ' · file numbers are stable course references.',
    )
  return lines
}

export function journal(s: State, options: JournalOptions = {}) {
  const includePrivate = options.privateNotes ?? true
  const notes = options.notes ?? {}
  const privateTotal = privateCount(s, notes)
  const lines = diary(s, notes, includePrivate)
  const sections = (title: string, body: readonly string[]) =>
    '## ' + title + '\n\n' + body.join('\n\n')
  const parts = [
    [
      '# ' + s.world.settings.village + ' · ' + date(s),
      (s.debug ? 'Debug copy · not the main diary.\n\n' : '') +
        'Local export · created from this diary only; nothing is uploaded.',
      'Covers ' +
        date(s, 0) +
        ' – ' +
        date(s) +
        ' · ' +
        s.day +
        ' completed days since arrival · seed ' +
        s.world.seed +
        '.',
      'Readable diary · this Markdown is for reading and printing. It does not reload. Reloading needs the separate playable save from “Export playable save”.',
      'Cost of export · none. Exporting and reading this file spend no simulated time or money.',
      privateTotal
        ? includePrivate
          ? 'Private notes · included below, marked “My note”, in this local file and in the separate playable save.'
          : 'Private notes · not included in this readable export (' +
            privateTotal +
            ' omitted). The separate playable save still contains them.'
        : 'Private notes · none recorded.',
    ].join('\n\n'),
    sections('Balances · realized counters', review(s)),
    sections('Household · ' + count(s.cfg.people, 'resident'), [
      ...indexLines(s),
      ...(s.day ? nutritionLines(s).slice(0, 6) : ['No completed meals yet.']),
      'Purchased · ' +
        s.totals.bought +
        ' kg since arrival. High stress · ' +
        s.mind.highDays +
        ' days.',
      s.day
        ? 'Peak garden work · ' +
          Math.round(peakWeek(s.field.minutes) / 6) / 10 +
          ' h over up to seven days in the last ' +
          s.coverage.days.length +
          ' days.'
        : 'No work history yet.',
    ]),
    sections('Land', landLines(s)),
    sections('Seasonal tasks and dates', taskLines(s)),
    sections('Inputs and stores', inputLines(s)),
    sections('Equipment service and dated commitments', serviceLines(s)),
    sections('Recurring bills and services · from settings', billLines(s)),
    sections('Assumptions still unresolved', assumptionLines(s)),
    sections(
      'Annual figures · realized',
      s.years.length
        ? s.years.map(
            (year) =>
              'Through ' +
              date(s, year.day - 1) +
              ' · ' +
              year.stats.home +
              ' kg from home · ' +
              year.stats.spent +
              ' zł purchased to date',
          )
        : ['No annual figure yet; the first annual comparison comes after 365 completed days.'],
    ),
    sections(
      'Seasons · realized',
      s.seasons.length
        ? s.seasons.flatMap((season) => period(s, season))
        : ['No season has closed yet.'],
    ),
    sections('Sources and lesson references', sourceLines(s)),
    sections('My settings and assumptions', [
      'Settings used · these values drive costs, yields, intervals and limits in this diary. They are model assumptions, not measurements.',
      ...Object.entries(s.cfg).map(([key, value]) => labels[key as keyof Config] + ' · ' + value),
    ]),
    '## Diary · chronological, newest last' +
      (lines.length
        ? '\n\n' +
          lines
            .map(([day, entries]) => '### ' + date(s, day) + '\n\n' + entries.join('\n\n'))
            .join('\n\n')
        : '\n\nNo diary entries yet.'),
  ]
  return parts.join('\n\n') + '\n'
}
