import { utilityNeed } from './reserves.ts'
import { notes } from './backyard.ts'
import { stream } from '../../../shared/world/generate.ts'
import { withdraw } from './independence.ts'
import type { State } from './state.ts'
import type { Action } from './actions.ts'

const remedies = {
  soak: ['Soak below the crust', 'I soaked the dry roots under the crust.', 'Soaking the roots'],
  drain: [
    'Clear the drainage channel',
    'I cleared the channel and the trapped water drained away.',
    'Clearing the channel',
  ],
  pests: [
    'Remove pests by hand',
    'I removed the insects hiding under the leaves.',
    'Picking off insects',
  ],
}
type Remedy = keyof typeof remedies
type Issue = {
  beds: number[]
  outbreak?: boolean
  cause: Remedy
  probe: boolean
  look: boolean
  tried: Remedy | null
  minutes: number
  litres: number
  age: number
}
export function fieldJournal() {
  return {
    issue: null as Issue | null,
    lastFix: null as Remedy | null,
    studied: false,
    verified: [] as string[],
    verifiedDay: -1,
    transfers: 0,
    transferDays: [] as number[],
    solved: 0,
    mistakes: 0,
    wastedMin: 0,
    wastedWater: 0,
    weedMinutes: 0,
    rowWater: 0,
    frostBeds: 0,
    frostNights: 0,
    damagedRows: 0,
    droughtDays: 0,
    downpourDays: 0,
    spread: 0,
    stalled: 0,
    dryDays: 0,
    events: 0,
    news: '',
    today: 0,
    minutes: [] as number[],
  }
}

export function weeds(s: State) {
  if (!s.cfg.fieldRisks || s.mode !== 'home') return []
  return s.beds
    .filter((b) => b.crop && !b.ready && s.day >= b.weedDue)
    .sort((a, b) => a.weedDue - b.weedDue)
}
export function symptom(s: State) {
  const issue = s.field.issue
  if (!issue) return ''
  if (issue.tried) return 'Wilting leaves · check tomorrow.'
  const where =
    issue.beds.length === 1
      ? 'bed ' + (issue.beds[0] + 1)
      : 'beds ' + issue.beds.map((b) => b + 1).join(', ')
  return 'The leaves hang low. I saw it in ' + where + '.'
}

// Only checked observations may guide the reader or the offline adviser.
function evidence(i: Issue) {
  if (i.look && i.cause === 'pests') return 'pests'
  if (i.probe && i.cause !== 'pests') return i.cause
  return null
}
export function fieldHint(s: State) {
  const i = s.field.issue
  if (!i) return ''
  if (i.tried) return 'Wait for tomorrow’s check before doing more.'
  const clue = evidence(i)
  if (clue) return remedies[clue][0] + '. Check for new growth tomorrow.'
  return i.probe
    ? 'The roots feel normal. Look under the leaves.'
    : 'A limp leaf alone tells me little. I can feel the soil below the crust.'
}

function hoeBatch(s: State, due: ReturnType<typeof weeds>, rain: number) {
  const c = s.cfg
  const setup = s.today.includes('tech:hoe') ? 0 : c.hoeSetup
  const limit = Math.min(6, Math.max(0, Math.floor((s.left - setup) / c.hoeMin)))
  const beds = rain
    ? []
    : due
        .filter((b) => b.row && b.wet < b.texture + 1 + b.organic && s.day - b.weedDue <= 2)
        .slice(0, limit)
  return { beds, min: setup + c.hoeMin * beds.length }
}

export function fieldActions(
  s: State,
  rain: number,
  add: (id: string, label: string, min: number, work: Action['work'], why?: string | false) => void,
) {
  const f = s.field,
    i = f.issue,
    c = s.cfg
  const due = weeds(s)
  if (s.tech.rows && due.length) {
    const { beds, min } = hoeBatch(s, due, rain)
    if (beds.length)
      add('tech:hoe', 'Wheel hoe and hand finish · ' + beds.length + ' beds', min, () => {
        for (const b of beds) b.weedDue = s.day + c.weedDays
        f.weedMinutes += min
        s.tech.hoed += beds.length
        return 'I pushed the blade between the rows and pulled weeds beside the stems by hand.'
      })
  }
  if (due.length) {
    const count = Math.min(due.length, 6, Math.max(1, Math.floor(s.left / c.weedMin)))
    add('field:weed', 'Weed ' + count + ' of ' + due.length + ' due', count * c.weedMin, () => {
      for (const b of due.slice(0, count)) b.weedDue = s.day + c.weedDays
      f.weedMinutes += count * c.weedMin
      return (
        'I weeded ' +
        count +
        (count === 1 ? ' bed. ' : ' beds. ') +
        (due.length - count) +
        ' still due.'
      )
    })
  }
  if (!i || i.tried) return
  if (!i.probe)
    add('field:probe', 'Feel below the crust', 5, () => {
      i.probe = true
      return i.cause === 'drain'
        ? 'The surface looked dry. My hole filled with water.'
        : i.cause === 'soak'
          ? 'The top is damp. Under the crust the roots are dry.'
          : 'The soil is moist and crumbly down to the roots.'
    })
  if (!i.look)
    add('field:look', 'Turn over a few leaves', 5, () => {
      i.look = true
      return i.cause === 'pests'
        ? 'Tiny insects cluster underneath. Fresh patches are curling.'
        : 'I found no insects or fresh damage underneath.'
    })
  if (!f.studied)
    add('field:read', 'Read about wilting', 15, () => {
      f.studied = true
      return 'I had assumed drooping meant thirst. Check below the surface for dry roots or trapped water, then look underneath the leaves.'
    })
  for (const id of Object.keys(remedies) as Remedy[]) {
    const litres = id === 'soak' ? i.beds.length * c.bedWater : 0
    const minutes = 10 + i.beds.length * (id === 'pests' ? 10 : 5)
    add(
      'field:' + id,
      remedies[id][0] + (litres ? ' · ' + litres + ' L' : ''),
      minutes,
      () => {
        if (litres) {
          withdraw(s, 'water', litres)
          s.totals.water += litres
          s.totals.irrigated += litres
        }
        i.tried = id
        i.minutes = minutes
        i.litres = litres
        return remedies[id][0] + ' · I’ll check again tomorrow.'
      },
      litres > s.water && 'Need ' + litres + ' L',
    )
  }
}

export function tend(s: State, rain: number, attempt: (id: string, reason?: string) => boolean) {
  const f = s.field,
    i = f.issue
  if (i && !i.tried) {
    // A successful first guess encourages repeating the same fix.
    const guess = f.lastFix ?? 'soak'
    const canWater = s.water >= utilityNeed(s) + i.beds.length * s.cfg.bedWater
    if (!f.studied && !f.mistakes && !i.look && !i.probe && (guess !== 'soak' || canWater))
      attempt(
        'field:' + guess,
        f.lastFix ? 'It worked last time. I skipped the check.' : 'They looked thirsty. I guessed.',
      )
    else {
      if (f.mistakes && !f.studied && s.fatigue < 2)
        attempt('field:read', 'I looked up what I had missed.')
      if (!evidence(i) && !i.probe) attempt('field:probe', 'I checked the roots.')
      if (!evidence(i) && !i.look) attempt('field:look', 'I checked the leaves.')
      const remedy = evidence(i)
      const soakWater = utilityNeed(s) + i.beds.length * s.cfg.bedWater
      if (remedy === 'soak' && s.water < soakWater) {
        if (!attempt('pump', 'I saved enough water for the house first.'))
          while (s.water < soakWater && attempt('carry', 'I carried water for the wilting bed.')) {}
      }
      if (remedy && (remedy !== 'soak' || s.water >= soakWater))
        attempt('field:' + remedy, 'I followed the evidence.')
    }
  }
  const due = weeds(s)
  if (s.tech.rows && due.length) {
    const { beds, min } = hoeBatch(s, due, rain)
    if (
      beds.length &&
      beds[0] === due[0] &&
      min < beds.length * s.cfg.weedMin &&
      s.left >= min + 30 &&
      attempt('tech:hoe', 'The weeds were still small.')
    )
      return
  }
  if (due.length && s.left >= s.cfg.weedMin + 30) attempt('field:weed', 'I went down the rows.')
}

export function growthBlocked(s: State, index: number) {
  const i = s.field.issue
  return !!i && i.beds.includes(index) && i.tried !== i.cause
}

export function closeField(s: State, rain: number, outbreak = false) {
  const f = s.field,
    i = f.issue
  f.minutes.push(f.today)
  if (f.minutes.length > 365) f.minutes.shift()
  f.today = 0
  f.news = ''
  if (i) {
    i.age++
    if (i.tried === i.cause) {
      f.news = remedies[i.cause][1] + ' The leaves lifted.'
      f.lastFix = i.cause
      f.solved++
      // Application is credited separately from reading, downloading or a lucky guess.
      const observed = evidence(i) === i.cause
      const read = f.studied || s.read.includes('wilt')
      if (observed && read) {
        if (!f.verified.includes('wilt')) {
          f.verified.push('wilt')
          f.verifiedDay = s.day
          f.news += ' The guide page is now checked by this outcome.'
        } else if (s.day > f.verifiedDay) {
          f.transfers++
          f.transferDays.push(s.day)
          f.news += ' I applied the lesson to a later patch.'
        }
      }
      f.issue = null
    } else {
      if (i.tried) {
        f.mistakes++
        f.wastedMin += i.minutes
        f.wastedWater += i.litres
        f.news =
          (f.lastFix === i.tried ? 'I repeated the last fix. ' : '') +
          'Still drooping. ' +
          remedies[i.tried][2] +
          ' didn’t work. I spent ' +
          i.minutes +
          ' min' +
          (i.litres ? ' and ' + i.litres + ' L' : '') +
          '. What did I miss?'
        i.tried = null
      }
      i.beds = i.beds.filter((k) => s.beds[k].crop && !s.beds[k].ready)
      if (i.outbreak && i.beds.length && i.age % 2 === 0) {
        const adjacent = s.beds.findIndex(
          (b, k) =>
            b.crop &&
            !b.ready &&
            !i.beds.includes(k) &&
            i.beds.some((index) => Math.abs(index - k) === 1),
        )
        if (adjacent >= 0) {
          i.beds.push(adjacent)
          f.spread++
          f.news += ' Another bed is wilting. ' + symptom(s)
        }
      }
      if (!i.beds.length) {
        f.news =
          'Harvest time. I never resolved the wilting. Next time I’ll check the roots and the leaves.'
        f.issue = null
      } else if (!f.news && i.age === 3) f.news = 'Three days of wilting. I’m losing growing time.'
    }
  }
  if (!s.cfg.fieldRisks || f.issue || f.news) return
  const day = s.day + 1
  const active = s.beds.flatMap((b, k) =>
    b.crop && !b.ready && day - b.planted >= 10 && day - b.planted < b.days - 6 ? [k] : [],
  )
  if (!active.length) return
  const roll = stream(s.world.seed, 'field/patch/' + day)
  if (roll(100) >= s.cfg.patchChance && !outbreak) return
  const start = roll(active.length)
  const beds = active.slice(start, start + (outbreak ? 2 : 6)).filter((k) => k < active[start] + 6)
  const bed = s.beds[beds[0]]
  const risk = roll(100)
  const cause =
    outbreak || risk < 30
      ? 'pests'
      : risk < (rain || bed.texture === 3 ? 85 : 50)
        ? 'drain'
        : 'soak'
  f.issue = {
    beds,
    cause,
    ...(outbreak ? { outbreak } : {}),
    minutes: 0,
    litres: 0,
    age: 0,
    probe: false,
    look: false,
    tried: null,
  }
  f.events++
  f.news = symptom(s)
}

export function wiltMastered(s: State) {
  return s.field.verified.includes('wilt') && s.field.transfers >= 2
}

export function fieldReport(s: State) {
  const f = s.field
  let rolling = 0,
    peak = 0,
    total = 0
  for (const [k, min] of f.minutes.entries()) {
    total += min
    rolling += min - (f.minutes[k - 7] ?? 0)
    peak = Math.max(peak, rolling)
  }
  const hrs = (min: number) => (min / 60).toFixed(1) + ' h'
  const due = weeds(s).length
  return [
    f.minutes.length
      ? 'Last ' +
        f.minutes.length +
        ' days · ' +
        hrs(total) +
        (s.tech.rack || s.cfg.ogorod ? ' in the garden' : ' on the beds')
      : 'No completed field days yet.',
    'Last 7 days · ' + hrs(rolling) + ' · peak week ' + hrs(peak),
    'Today · ' +
      f.today +
      ' min · ' +
      due +
      (due === 1 ? ' bed due for weeding' : ' beds due for weeding'),
    'Since arrival · ' + hrs(f.weedMinutes) + ' weeding',
    f.events +
      (f.events === 1 ? ' wilting patch · ' : ' wilting patches · ') +
      f.solved +
      ' resolved · ' +
      f.mistakes +
      ' mistake' +
      (f.mistakes === 1 ? '' : 's'),
    f.mistakes ? 'Failed attempts · ' + f.wastedMin + ' min · ' + f.wastedWater + ' L' : '',
    f.verified.length
      ? 'Guide checked by my own outcome · p. ' +
        notes.wilt.number +
        ' · ' +
        f.transfers +
        ' later application' +
        (f.transfers === 1 ? '' : 's') +
        (wiltMastered(s) ? ' · mastered' : '')
      : '',
    f.stalled + ' growing days lost across beds to weeds or wilting.',
    symptom(s),
    fieldHint(s),
  ].filter(Boolean)
}
