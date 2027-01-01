import { drinkNeed, potable, utilityNeed, wellOpen } from './reserves.ts'
import { wellLine, wellStatus, wellReportDays } from './household.ts'
import { notes } from './backyard.ts'
import { fieldHint } from './fieldwork.ts'
import { surplus } from './pantry.ts'
import { shipment } from './supplies.ts'
import { serviceDue } from './maintenance.ts'
import { lessons } from '../../../shared/guide/content.ts'
import { date, stock, weather, type State } from './state.ts'
import type { Action } from './actions.ts'

// Consult observed balances and commitments. The private fault roll never enters this function.
function decision(s: State) {
  const w = weather(s),
    c = s.cfg,
    h = s.home
  let id = 'priority',
    text = 'Leave part of the day open. Choose one small check.'
  if (
    c.well &&
    h.result === 'clear' &&
    h.reportDay >= 0 &&
    s.day - h.reportDay > wellReportDays
  ) {
    id = 'water'
    text =
      'The passed water report is older than ' +
      wellReportDays +
      ' days. Send a fresh sample before relying on it.'
  } else if (c.upkeep && (potable(s) < drinkNeed(s) || (c.well && !wellOpen(s)))) {
    id = 'water'
    text =
      wellLine(s) +
      ' · ' +
      potable(s) +
      ' L drinking water left. Reserve ' +
      drinkNeed(s) +
      ' L for tonight.'
  } else if (!s.pump && c.well) {
    id = 'water'
    text =
      s.diagnosed && s.needsPart && !s.parts
        ? (shipment(s) || 'I need a spare.') +
          ' Water left · ' +
          s.water +
          ' L. Check tonight’s needs first.'
        : s.diagnosed
          ? 'Use your pump service record before buying parts.'
          : 'The pump stopped. Check its record before spending a spare.'
  } else if (s.water < utilityNeed(s)) {
    id = 'water'
    text = 'I count a ' + (utilityNeed(s) - s.water) + ' L gap tonight, before irrigation.'
  } else if (s.promise === s.day || s.due === s.day) {
    id = 'promises'
    text = 'You have a commitment due today. Reserve time before starting a new task.'
  } else if (stock(s) < c.people * 2) {
    id = 'gap'
    text =
      c.shop && s.cash >= c.foodPrice
        ? 'Less than two days of food remain. Allow ' + w.trip + ' min for the shop.'
        : c.shop
          ? 'Food is low. Check whether a paid job leaves time for the shop.'
          : 'No shop nearby. Check whether ' + s.world.settings.neighbour + ' can trade.'
  } else if (s.fuel < w.heat) {
    id = 'heat'
    text = 'Tonight needs ' + w.heat + ' bundles. You have ' + s.fuel + '.'
  } else if (s.field.issue) {
    id = 'wilt'
    text = fieldHint(s)
  } else if (s.mode === 'home' && surplus(s).length) {
    id = 'storage'
    const risk = surplus(s).reduce((n, x) => n + x.kg, 0)
    text =
      risk +
      ' kg of tomatoes may spoil. ' +
      s.jars +
      ' empty jars. A batch takes ' +
      c.jarMin +
      ' min and ' +
      c.jarFuel +
      ' fuel. Keep ' +
      w.heat +
      ' fuel for tonight.'
  } else if (serviceDue(s)) {
    id = 'water'
    text =
      s.pump +
      ' pump runs left. ' +
      (s.parts
        ? 'Early service takes ' + c.serviceMin + ' min and one shared spare.'
        : 'No spare on the shelf. Check your water reserve.')
  } else if (s.storeLeft) {
    id = 'storage'
    text =
      'The store needs ' +
      s.storeLeft +
      ' min by hand. Finish before putting away new roots or beans. The drill can go back.'
  } else if (!w.grid) {
    id = 'power'
    text =
      'Off grid. After this session, ' +
      (s.charge - c.laptopWh) +
      ' Wh remain. One pump run needs ' +
      c.pumpWh +
      ' Wh.'
  } else if (s.beds.some((b) => b.ready)) {
    id = 'storage'
    text =
      'Check the store before lifting the crop. It has room for ' + (c.storage - stock(s)) + ' kg.'
  } else if (s.beds.some((b) => b.crop && !b.wet)) {
    id = 'wilt'
    text = 'The bed looks dry. Compare a manual visit and the valve before investing.'
  } else if (w.window && s.beds.some((b) => !b.crop)) {
    id = 'potato'
    text =
      'One bed is enough for a first trial. Your planting window closes on ' +
      c.plantingEnd +
      ' May.'
  }
  const prior = s.consultations.at(-1)
  if (prior?.topic === 'water' && c.well) {
    const current = wellPending(s)
    const countdown =
      prior.status.startsWith('Sample at the lab') && current.startsWith('Sample at the lab')
    if (prior.status !== current && !countdown)
      return {
        id: 'water',
        text: 'The well report changed since the last answer. Review what the new result does and does not clear.',
      }
  }
  return { id, text }
}
export function advice(s: State) {
  const { id, text } = decision(s)
  const l = lessons.find((l) => l.id === id)!
  if (s.mode === 'home' && s.cfg.backyard)
    return { id, text: text + ' Backyard · p. ' + (notes[id]?.number ?? l.pages[0]) + '.' }
  return { id, text: text + ' Guide · p. ' + l.pages[0] + '.' }
}

export type EvidenceItem = {
  kind: 'observation' | 'reference' | 'equipment'
  when: string
  label: string
  value: string
  stale?: boolean
}
export type ConsultOption = Pick<Action, 'id' | 'label' | 'min' | 'cost' | 'block'>
export type NextCheck = {
  id: string
  label: string
  min: number
  cost: number
  preview: string
}
export type Consultation = {
  topic: string
  question: string
  answer: string
  known: EvidenceItem[]
  unknown: string[]
  conflicts: string[]
  next: NextCheck | null
  changed: string[]
  stale: boolean
  status: string
  previous?: { day: number; answer: string }
}

function relevantDocument(s: State, id: string) {
  return s.read.includes(id) || s.course.skills.includes(0)
}

function knownEvidence(s: State, id: string): EvidenceItem[] {
  const c = s.cfg,
    h = s.home,
    w = weather(s),
    today = date(s),
    items: EvidenceItem[] = []
  const push = (
    kind: EvidenceItem['kind'],
    label: string,
    value: string,
    when = today,
    stale = false,
  ) => items.push({ kind, when, label, value, ...(stale ? { stale: true } : {}) })
  push(
    'observation',
    'Water reserve',
    s.water + ' L utility' + (c.upkeep ? ' · ' + potable(s) + ' L drinking' : ''),
  )
  push('observation', 'Pantry now', stock(s) + ' kg')
  if (c.well) {
    push('equipment', 'Pump record', s.pump + ' runs left before service')
    push('equipment', 'Spare on the shelf', s.parts + ' part' + (s.parts === 1 ? '' : 's'))
    if (h.test > 0) {
      const sent = h.sampleDay >= 0 ? h.sampleDay : s.day
      push(
        'observation',
        'Water sample at the lab',
        'sent ' + date(s, sent) + ' · result in ' + h.test + ' d',
        date(s, sent),
      )
    } else if (h.reportDay >= 0)
      push(
        'observation',
        'Water report',
        wellStatus(s) + ' · report dated ' + date(s, h.reportDay),
        date(s, h.reportDay),
        s.day - h.reportDay > wellReportDays,
      )
    if (h.result === 'treated')
      push('equipment', 'Treatment capacity', h.life + ' L left before a new cartridge')
  }
  push('equipment', 'Laptop', s.charge + ' Wh · ' + (w.grid ? 'mains available' : 'grid off'))
  const lesson = lessons.find((l) => l.id === id)
  if (lesson && relevantDocument(s, id))
    push('reference', 'Saved guide', lesson.title + ' · pp. ' + lesson.pages.join(', '))
  return items
}

function unknownEvidence(s: State, id: string): string[] {
  const c = s.cfg,
    h = s.home,
    w = weather(s),
    unknown: string[] = []
  if (id === 'water' && c.well) {
    if (h.test > 0) unknown.push('The new lab result has not arrived.')
    else if (h.result === 'untested')
      unknown.push('No lab test has established whether the water is safe to drink.')
    if (h.result === 'metals' || h.result === 'verify')
      unknown.push('Whether treatment removes the metals still needs a fresh sample.')
    if (h.reportDay >= 0 && s.day - h.reportDay > wellReportDays)
      unknown.push('Whether the old report still describes the water drawn today.')
  } else if (id === 'wilt')
    unknown.push('The patch cause stays hidden until I feel the roots and turn over the leaves.')
  else if (id === 'heat') unknown.push('Whether this cold spell continues.')
  else if (id === 'power') unknown.push('How much charge the next session will leave.')
  else if (id === 'gap') unknown.push('How much of the next shop will still be edible at the end of the week.')
  else if (id === 'promises') unknown.push('Whether today’s work will take the time I expect.')
  else if (id === 'storage') unknown.push('How much of the surplus will spoil before it can be processed.')
  if (!w.signal) unknown.push('No connection is available for an online answer.')
  if (!w.grid && s.charge < c.laptopWh)
    unknown.push('Stored power is below one laptop session.')
  return unknown
}

function conflictsIn(s: State): string[] {
  const h = s.home,
    out: string[] = []
  if (h.result === 'treated' && h.life <= 0)
    out.push('The treatment is recorded as passed, but the filter has no capacity left.')
  if (['clear', 'metals', 'failed', 'treated'].includes(h.result) && h.reportDay < 0)
    out.push('A lab result is recorded without the date of its report.')
  if (h.test > 0 && h.result === 'clear')
    out.push('A new sample is pending while the older report still says passed.')
  return out
}

function wellPending(s: State) {
  const h = s.home
  if (h.test > 0) if (h.test > 0) return 'Sample at the lab · ' + h.test + ' d'
  if (h.result === 'untested') return 'No lab report on file'
  return wellStatus(s) + (h.reportDay >= 0 && s.day - h.reportDay > wellReportDays ? ' · report older than ' + wellReportDays + ' d' : '')
}

function statusFor(s: State, id: string) {
  if (id === 'water' && s.cfg.well) return wellPending(s)
  if (id === 'wilt')
    return s.field.issue
      ? 'Wilting · ' + s.field.issue.age + ' d · ' + s.field.issue.beds.length + ' bed(s)'
      : 'No patch'
  if (id === 'heat') return 'Fuel ' + s.fuel + ' · tonight ' + weather(s).heat
  if (id === 'storage') return 'Pantry ' + stock(s) + ' kg · jars ' + s.jars
  if (id === 'power') return (weather(s).grid ? 'Grid on' : 'Grid off') + ' · ' + s.charge + ' Wh'
  if (id === 'gap') return stock(s) + ' kg food'
  if (id === 'promises') return 'Commitment due ' + date(s, s.promise)
  if (id === 'potato') return 'Planting window open'
  return id
}

function answerFor(s: State, id: string) {
  const c = s.cfg,
    h = s.home
  if (id === 'water' && c.well) {
    if (h.test > 0)
      return 'The sample is at the lab. Nothing I do today makes that result arrive sooner. Keep the separate drinking supply.'
    switch (h.result) {
      case 'untested':
        return 'The well is producing water, but no lab report has cleared it. Treat it as not cleared for drinking. Send a sample and use the bought water until the result arrives.'
      case 'clear':
        return s.day - h.reportDay > wellReportDays
          ? 'The old report passed, but it is now older than ' +
              wellReportDays +
              ' days. It no longer describes the water I would draw today. Send a fresh sample.'
          : 'The lab passed the sample dated ' +
              date(s, h.reportDay) +
              '. That clears that sample, not every future draw. Keep the report and retest after a change.'
      case 'metals':
        return 'The lab found metals. Treatment is the next check; the well stays isolated until a treated sample passes.'
      case 'verify':
        return 'Treatment is installed, but no treated sample has passed yet. Retest before drinking from the well.'
      case 'spent':
        return 'The cartridge is exhausted. Replace it and then retest; the well stays isolated meanwhile.'
      case 'failed':
        return 'Treatment did not remove the metals. A new bore is the next check; the old well stays isolated.'
      case 'drilling':
        return 'The bore is underway. Wait for it and then test the new water.'
      case 'dry':
        return 'The bore was dry. Keep the separate drinking supply and decide whether to commission another.'
    }
  }
  if (id === 'wilt')
    return s.field.issue
      ? 'A limp leaf alone does not name the cause. Check below the crust and under the leaves before spending water or labour.'
      : 'The bed looks dry. Compare a hand check with the valve before investing in another watering pass.'
  if (id === 'heat')
    return 'The house needs ' + weather(s).heat + ' bundles tonight and I have ' + s.fuel + '. Plan a check or a purchase before dark.'
  if (id === 'gap')
    return 'Less than two days of food remain. Check the shop trip and the cash it needs before the day fills up.'
  if (id === 'power') return 'The grid is off. Compare remaining charge with the loads I can actually run.'
  return decision(s).text
}

const preferences: Record<string, string[]> = {
  water: [
    'well:test',
    'well:filter',
    'well:replace',
    'well:bore',
    'well:buy',
    'pump',
    'inspect',
    'fix',
    'maintain',
    'part',
    'orderSpare',
    'borrowPart',
    'carry',
  ],
  wilt: ['field:probe', 'field:look', 'field:read', 'field:soak', 'field:drain', 'field:pests'],
  heat: ['wood', 'fuel', 'heat:backup', 'heat:repair'],
  storage: ['preserve', 'store:work', 'store:frame', 'open:', 'jars'],
  power: ['panel', 'power:backup', 'study:restore', 'study:repair', 'study:test'],
  gap: ['shop:potato', 'shop:carrot', 'shop:bean', 'shop:tomato', 'basket', 'work', 'trade'],
  promises: ['help', 'return', 'repayPart', 'promise'],
  potato: ['plant:potato', 'clear', 'soil:'],
  priority: ['think', 'advice', 'soil:', 'clear', 'plant:potato', 'count', 'study:syllabus'],
}

const previews: Record<string, string> = {
  'well:test': 'A dated lab report will replace the guess. Only a passed sample clears that sample.',
  'well:filter': 'Treatment is a next check, not a clearance: a fresh sample must pass.',
  'well:replace': 'A new cartridge still needs a passed retest before the well is usable.',
  'well:bore': 'A new bore can be dry or still fail the lab test. It is not a guarantee.',
  'well:buy': 'Bought drinking water closes tonight’s gap while the well stays unresolved.',
  'field:probe': 'A five-minute root check can reveal dry roots or trapped water.',
  'field:look': 'A five-minute leaf check looks for insects or fresh damage.',
  'field:read': 'A 15-minute reading teaches the routine but does not diagnose this patch.',
  'field:soak': 'This treats one hypothesis. It does not prove the cause and reports tomorrow.',
  'field:drain': 'This treats one hypothesis. It does not prove the cause and reports tomorrow.',
  'field:pests': 'This treats one hypothesis. It does not prove the cause and reports tomorrow.',
  advice: 'An authored answer from the saved evidence; it cannot use hidden facts.',
}

function previewFor(id: string) {
  return previews[id] ?? 'One small check can change the next decision.'
}

function nextFor(s: State, id: string, options: ConsultOption[]): ConsultOption | undefined {
  const prefs = (preferences[id] ?? ['think']).filter((key) => {
    // A pending lab result leaves the test action absent; keep looking for a real next step.
    return true
  })
  for (const key of prefs) {
    const found = options.find(
      (a) =>
        (a.id === key || (key.endsWith(':') && a.id.startsWith(key))) && !a.block,
    )
    if (found) return found
  }
  return undefined
}

export function consult(s: State, options: ConsultOption[] = []): Consultation {
  const { id, text } = decision(s)
  const c = s.cfg
  const known = knownEvidence(s, id)
  const unknown = unknownEvidence(s, id)
  const conflicts = conflictsIn(s)
  const stale =
    !!c.well && s.home.reportDay >= 0 && s.day - s.home.reportDay > wellReportDays
  const picked = nextFor(s, id, options)
  const next: NextCheck | null = picked
    ? { id: picked.id, label: picked.label, min: picked.min, cost: picked.cost, preview: previewFor(picked.id) }
    : null
  const status = statusFor(s, id)
  const answer = answerFor(s, id)
  const prior = [...s.consultations].reverse().find((x) => x.topic === id)
  const changed: string[] = []
  if (prior) {
    if (prior.status !== status) changed.push('Situation now: ' + status + ' (was ' + prior.status + ').')
    const oldNext = prior.next || 'wait'
    const newNext = next?.id || 'wait'
    if (oldNext !== newNext) changed.push('Next check: ' + oldNext + ' → ' + newNext + '.')
    const resolved = prior.unknown.filter((x) => !unknown.includes(x))
    if (resolved.length) changed.push('No longer unknown: ' + resolved.join(' '))
    const raised = unknown.filter((x) => !prior.unknown.includes(x))
    if (raised.length) changed.push('New uncertainty: ' + raised.join(' '))
    if (!changed.length && prior.answer !== answer) changed.push('The answer changed.')
  }
  return {
    topic: id,
    question:
      id === 'water'
        ? 'What do I actually know about the water and pump, and what can clear it?'
        : id === 'wilt'
          ? 'Why are these leaves drooping?'
          : 'What is the next useful check for this household decision?',
    answer: answer || text,
    known,
    unknown,
    conflicts,
    next,
    changed,
    stale,
    status,
    ...(prior ? { previous: { day: prior.day, answer: prior.answer } } : {}),
  }
}

// Store the answer the diary showed, so a later report can be compared with it.
export function remember(s: State, c: Consultation) {
  s.consultations.push({
    day: s.day,
    topic: c.topic,
    answer: c.answer,
    status: c.status,
    next: c.next?.id ?? '',
    unknown: [...c.unknown],
    changed: [...c.changed],
    known: c.known.map((x) => x.kind + ': ' + x.label + ' · ' + x.value),
  })
  if (s.consultations.length > 20) s.consultations.shift()
}
