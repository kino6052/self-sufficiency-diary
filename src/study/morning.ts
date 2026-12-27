import { menu } from './model.ts'

export const outages = { grid: 'Grid outage', signal: 'No mobile signal', pump: 'Pump failure' }
const routines = [
  {
    id: 'water',
    name: 'Water trays',
    route: ['pump', 'grid'],
    backup: 'can',
    label: 'Fill a watering can',
    cost: 10,
    fallback: 'Stored water',
  },
  {
    id: 'plan',
    name: 'Read plan',
    route: ['router', 'grid', 'signal'],
    backup: 'copy',
    label: 'Copy the online plan to paper',
    cost: 5,
    fallback: 'Paper plan',
  },
  {
    id: 'phone',
    name: 'Contact Ania',
    route: ['charged phone', 'signal'],
    backup: 'visit',
    label: 'Agree on a morning visit',
    cost: 10,
    fallback: 'Planned visit',
  },
]
export function morning(site: keyof typeof outages, path: string[]) {
  let left = 30,
    tested = false,
    done = false
  const log = ['Every morning I water the trays, read the online plan and call Ania.']
  const seen = new Set<string>()
  const failures = routines.filter((r) => r.route.includes(site))
  const before = failures.map((r) => r.name)
  const uncovered = () => failures.filter((r) => !seen.has(r.backup)).map((r) => r.name)
  for (let i = 0; i <= path.length; i++) {
    const { offer, take, actions } = menu(left)
    const facts: string[] = []
    for (const r of routines) {
      if (!tested && !seen.has(r.id)) offer(r.id, 'Trace · ' + r.name, 5)
      if (tested || seen.has(r.id))
        facts.push(
          r.name + ' · ' + r.route.join(' + ') + (seen.has(r.backup) ? ' → ' + r.fallback : ''),
        )
    }
    if (tested && !done)
      for (const r of routines) {
        if (!seen.has(r.backup)) offer(r.backup, r.label, r.cost)
      }
    if (!done)
      offer(
        tested ? 'repeat' : 'test',
        tested ? 'Replay the same morning' : 'Try the morning without preparation',
      )
    if (i === path.length) {
      const lost = tested ? uncovered() : []
      const summary = done
        ? [
            'Before · ' + before.join(' and ') + ' blocked.',
            lost.length ? 'Still blocked · ' + lost.join(' and ') : 'All three routines worked.',
            'I spent ' + (30 - left) + ' minutes preparing for one morning.',
          ]
        : []
      return {
        actions,
        left,
        summary,
        facts,
        log,
        lost,
        before: tested ? before : [],
        status: outages[site] + ' · ' + left + ' min left',
        title: done
          ? 'What changed?'
          : tested
            ? 'What could I prepare the night before?'
            : 'What stops working?',
      }
    }
    const id = path[i]
    left -= take(id)
    seen.add(id)
    if (id === 'test') {
      tested = true
      log.push('Blocked · ' + before.join(' and ') + '. I can try the same outage again.')
    } else if (id === 'repeat') done = true
    else if (tested) {
      const r = routines.find((r) => r.backup === id)!
      log.push(
        r.fallback +
          ' ready. ' +
          (failures.includes(r)
            ? 'That covers one blocked task.'
            : 'This task already worked during the outage.'),
      )
    } else log.push('I traced the services behind this task. The outage will still happen.')
  }
  throw Error('Incomplete morning')
}
