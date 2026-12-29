import { course, emptyDesk, study, studyChoices, type Study } from '../../../shared/learning/desk.ts'

export type Choice = {
  id: string
  label: string
  minutes: number
  blocked?: string
  group?: string
}
export type Page = {
  readings?: number[]
  title: string
  status: string
  facts: string[]
  log: string[]
  actions: Choice[]
  left: number
  summary: string[]
}
export function menu(left: number) {
  const actions: Choice[] = []
  function offer(id: string, label: string, minutes = 0, blocked?: string, group?: string) {
    actions.push({
      id,
      label,
      minutes,
      group,
      blocked: blocked || (minutes > left ? minutes - left + ' min short' : undefined),
    })
  }
  function take(id: string) {
    const choice = actions.find((a) => a.id === id)
    if (!choice || choice.blocked) throw Error('Unavailable choice ' + id)
    return choice.minutes
  }
  return { actions, offer, take }
}
export const weeks = {
  steady: 'Reliable signal',
  signal: 'No signal after Monday',
  power: 'Wednesday blackout',
  update: 'Wednesday update fails',
}
const orders = [0, 38, 54, 47, 62]
export function assistant(site: keyof typeof weeks, path: string[]) {
  let day = 0,
    left = 120,
    rest = 0,
    spent = 0,
    jobs = 0,
    paper = false,
    planned = false,
    packed = false
  let desk = emptyDesk()
  const log = ['Four neighbours need potatoes this week. I have tonight to prepare.']
  for (let i = 0; i <= path.length; i++) {
    const done = day === 5
    const power = site !== 'power' || day !== 2
    const network = (site !== 'signal' || day === 0) && !(site === 'update' && day === 2)
    const { actions, offer, take } = menu(left)
    const kg = orders[day]
    const bagCount = Math.ceil(kg / 5)
    const service = studyChoices(desk, { power, network })
    if (!done) {
      if (day > 0 && !planned) {
        offer(
          'cloud',
          'Ask online · 6 zł',
          10,
          !power ? 'No power' : !network ? 'No signal' : undefined,
        )
        offer(
          'local',
          'Ask offline',
          10,
          !power
            ? 'No power'
            : desk.model === 'ready'
              ? undefined
              : desk.model === 'maintenance'
                ? 'Repair needed'
                : desk.model === 'downloaded'
                  ? 'Test first'
                  : 'Install first',
        )
        if (paper) offer('sheet', 'Use my paper table', 20)
        offer('manual', 'Work it out by hand', 35)
      }
      if (planned && !packed) offer('pack', 'Fill the bags for pickup', 55)
      const group = day ? 'Maintain my tools' : undefined
      for (const id of ['download', 'test', 'backup', 'restore', 'repair'] as const) {
        if (service.includes(id)) offer(id, course[id][0], course[id][1], undefined, group)
      }
      if (!paper) offer('paper', 'Make a paper table for 5 kg bags', 30, undefined, group)
      offer(
        'next',
        day === 4
          ? 'Finish the week'
          : day && !packed
            ? 'Skip this pickup and rest'
            : 'Keep the remaining time free',
      )
    }
    if (i === path.length) {
      return {
        jobs,
        rest,
        spent,
        left,
        actions,
        log,
        title: done
          ? 'Friday · Looking back'
          : day
            ? kg + ' kg to pack in 5 kg bags'
            : 'What will save time this week?',
        status: done
          ? 'Week complete'
          : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'][day] +
            ' · ' +
            left +
            ' min left',
        facts: done
          ? []
          : [
              (!power ? 'No power' : network ? 'Online' : 'No signal') +
                ' · Local model ' +
                desk.model +
                (desk.backup ? ' · Backup saved' : ''),
              day
                ? packed
                  ? 'Pickup complete'
                  : (planned ? bagCount + ' bags needed · ' : '') + 'Packing takes 55 min'
                : 'Tue–Fri · 90 min per evening, including 55 min to pack',
            ],
        summary: done
          ? [
              jobs + ' of 4 pickups completed. ' + spent + ' zł spent.',
              rest + ' minutes free across five evenings.',
              'Planning and setup took ' + (480 - rest - jobs * 55) + ' minutes.',
            ]
          : [],
      }
    }
    const id = path[i]
    left -= take(id)
    if (id === 'next') {
      rest += left
      if (day && !packed) log.push('I missed the pickup. The potatoes stayed in the shed.')
      day++
      left = day === 5 ? 0 : 90
      planned = packed = false
      if (day === 2 && site === 'update' && desk.model === 'ready')
        desk = { ...desk, model: 'maintenance' }
      if (day < 5)
        log.push(
          day === 2 && site === 'update'
            ? 'The internet is down. ' +
                (desk.model === 'maintenance'
                  ? 'The update broke my local model.'
                  : 'I still have the order on paper.')
            : site === 'power' && day === 2
              ? 'The laptop has no power.'
              : !power
                ? 'The lights came back.'
                : 'Today’s order arrived on paper.',
        )
    } else if (id === 'paper') {
      paper = true
      log.push('I wrote down how many 5 kg bags I need for each weight range.')
    } else if (id === 'pack') {
      packed = true
      jobs++
      log.push('The neighbour took all ' + kg + ' kg. I can stop for tonight.')
    } else if (['manual', 'sheet', 'local', 'cloud'].includes(id)) {
      planned = true
      if (id === 'cloud') spent += 6
      log.push(
        { manual: 'My calculation', sheet: 'My table', local: 'Offline AI', cloud: 'Online AI' }[
          id
        ] +
          ' · ' +
          kg +
          ' ÷ 5 = ' +
          kg / 5 +
          '. Round up to ' +
          bagCount +
          ' bags.',
      )
    } else {
      const [updated, message] = study(desk, id as Study)
      desk = updated
      log.push(message)
    }
  }
  throw Error('Incomplete week')
}

export const gardens = {
  detour: { name: 'Behind the fence', length: 25 },
  near: { name: 'Kitchen garden', length: 10 },
  same: { name: 'Old orchard', length: 15 },
}
export function archive(site: keyof typeof gardens, path: string[]) {
  const length = gardens[site].length
  let left = 40,
    answer = 15,
    source = false,
    measured = false,
    privateNote = false,
    filed = false,
    indexed = false,
    used = false,
    bought = 0
  const log = ['My assistant found a 15 m hose in the notebook. Will it reach the new bed?']
  for (let i = 0; i <= path.length; i++) {
    const { actions, offer, take } = menu(left)
    if (!bought) {
      if (!source) offer('source', 'Open the cited record', 5)
      if (!measured) offer('measure', 'Trace the route with string', 20)
      if (measured && !filed && !privateNote) offer('journal', 'Keep in my private diary')
      if (measured && !filed) offer('file', 'File under Garden → Water → Hose', 5)
      if (filed && !indexed) offer('index', 'Refresh the search index', 5)
      offer('ask', 'Ask AI to search again', 5)
      for (const n of [10, 15, 25]) offer('buy' + n, 'Buy ' + n + ' m · ' + n * 4 + ' zł')
    }
    if (i === path.length) {
      const short = Math.max(0, length - bought),
        extra = Math.max(0, bought - length)
      return {
        actions,
        log,
        left,
        answer,
        short,
        extra,
        title: bought ? 'At the new bed' : 'How much hose should I buy?',
        status: bought ? 'Saturday · Looking back' : 'Saturday · ' + left + ' min before ordering',
        facts: bought
          ? []
          : [
              'AI · ' +
                answer +
                ' m' +
                (used ? ' · Today’s route' : source ? ' · Last April, old bed' : ''),
              ...(measured
                ? [
                    'My route · ' +
                      length +
                      ' m · ' +
                      (indexed
                        ? 'Searchable'
                        : filed
                          ? 'Filed, search still outdated'
                          : privateNote
                            ? 'Private diary'
                            : 'Loose note'),
                  ]
                : []),
            ],
        summary: bought
          ? [
              short
                ? 'The hose stops ' + short + ' m short.'
                : extra
                  ? 'It reaches. I paid ' + extra * 4 + ' zł for ' + extra + ' extra metres.'
                  : 'The hose fits exactly.',
              'I bought ' + bought + ' m for ' + bought * 4 + ' zł. The route is ' + length + ' m.',
              used ? 'The AI cited today’s measurement.' : 'The AI still cited last April’s bed.',
              left + ' minutes left for myself.',
            ]
          : [],
      }
    }
    const id = path[i]
    left -= take(id)
    switch (id) {
      case 'source':
        source = true
        log.push('Last April · 15 m from the tap to the old bed. I moved the bed this spring.')
        break
      case 'measure':
        measured = true
        log.push(
          'Today · I followed the path from tap to new bed. The string measures ' + length + ' m.',
        )
        break
      case 'journal':
        privateNote = true
        log.push('My private diary is outside the assistant’s search. I can still file a copy.')
        break
      case 'file':
        filed = true
        log.push('I kept both dated routes. Search still points to last April.')
        break
      case 'index':
        indexed = true
        log.push('Both routes are searchable. The previous answer hasn’t changed.')
        break
      case 'ask':
        used = indexed
        source = true
        answer = used ? length : 15
        log.push(
          'AI · ' +
            answer +
            ' m from ' +
            (used
              ? 'today’s measurement of the new route.'
              : 'last April’s entry for the old bed.'),
        )
        break
      default:
        bought = Number(id.slice(3))
        log.push('I ordered ' + bought + ' m.')
    }
  }
  throw Error('Incomplete order')
}
