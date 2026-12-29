import { stream, validate, type World } from '../../../shared/world/generate.ts'

export const defaults = {
  visit: 15,
  call: 5,
  brief: 20,
  pace: 1,
  damage: 6,
  delay: 12,
  capacity: 95,
  weekMin: 300,
}
export type Care = typeof defaults
export const labels: Record<keyof Care, string> = {
  weekMin: 'My weekly time budget',
  visit: 'One visit',
  call: 'Phone call',
  brief: 'Handover',
  pace: 'Travel per tile',
  damage: 'Delay per damaged section',
  delay: 'Rain delay per trip',
  capacity: 'Base daily time per helper',
}
export const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export function calendar(w: World, c: Care, confirmed: boolean, week = 1) {
  const seed = week === 1 ? w.seed : JSON.stringify([w.seed, week])
  const rain = stream(seed, 'rota/rain')
  const wet = days.map(() => rain(4) === 0)
  return [w.places.neighbour, w.places.grower].map((place, id) => {
    const shifts = stream(seed, 'rota/shifts/' + id)
    const conflicts = stream(seed, 'rota/conflicts/' + id)
    const home = w.places.house
    const tiles =
      Math.abs(home.x - place.x) + Math.abs(home.y - w.road) + Math.abs(place.y - w.road)
    const travel = tiles * 2 * c.pace + (id === 1 ? w.rough * c.damage : 0)
    const cost = wet.map((r) => travel + c.visit + (confirmed && r ? c.delay : 0))
    const budget = days.map(() =>
      Math.max(0, c.capacity - shifts(36) + (id === 1 && w.cooperative ? 15 : 0)),
    )
    const free = Array.from({ length: 14 }, () => shifts(5) !== 0)
    const cancelled = free.map((open) => open && conflicts(5) === 0)
    if (confirmed)
      cancelled.forEach((v, k) => {
        if (v) free[k] = false
      })
    return {
      id,
      name: id ? w.settings.grower : w.settings.neighbour,
      cost,
      budget,
      free,
      cancelled,
      travel,
    }
  })
}
// Enumerate morning/evening pairs together so a flexible helper doesn't displace the only evening option.
function plan(people: ReturnType<typeof calendar>, ready: boolean[], home: boolean[]) {
  return days.flatMap((_, d) => {
    if (home[d]) return [2, 2]
    let best = [-1, -1],
      gaps = 2,
      time = 0
    for (const a of [-1, 0, 1])
      for (const b of [-1, 0, 1]) {
        const pair = [a, b]
        if (
          people.some((p) => {
            const count = pair.filter((id) => id === p.id).length
            return (
              count &&
              (!ready[p.id] ||
                count * p.cost[d] > p.budget[d] ||
                pair.some((id, j) => id === p.id && !p.free[d * 2 + j]))
            )
          })
        )
          continue
        const missing = pair.filter((id) => id === -1).length
        const minutes = pair.reduce((sum, id) => sum + (people[id]?.cost[d] ?? 0), 0)
        if (missing < gaps || (missing === gaps && minutes < time)) {
          best = pair
          gaps = missing
          time = minutes
        }
      }
    return best
  })
}
export function rota(w: World, path: string[], c: Care = defaults) {
  validate(w.settings)
  for (const k of Object.keys(defaults) as (keyof Care)[])
    if (!Number.isInteger(c[k]) || c[k] < 1 || c[k] > 10000) throw Error('Check ' + labels[k])
  const asked = [false, false],
    ready = [false, false],
    home = days.map((_, d) => d < 5)
  const log = [
    'I want chickens. Before I say yes, can I spend a weekend away? I’ll try a week on paper.',
  ]
  type Action = { id: string; label: string; minutes: number; spent: number }
  const history: Action[] = []
  let checked = false,
    done = false,
    minutes = 0,
    week = 1,
    debt = 0,
    used = 0
  for (let i = 0; i <= path.length; i++) {
    const people = calendar(w, c, checked, week)
    const assignments = plan(people, ready, home)
    const gaps = assignments.filter((id) => id === -1).length
    const own = assignments.filter((id) => id === 2).length
    const helpers = people.filter((p) => assignments.includes(p.id))
    const owed = helpers.length * w.settings.helpMin
    const names = people.map((p) => p.name)
    const lines = days.map(
      (day, d) =>
        day +
        ' · ' +
        assignments
          .slice(d * 2, d * 2 + 2)
          .map((id) => (id === 2 ? 'me' : (names[id] ?? 'gap')))
          .join(' / '),
    )
    const spare = c.weekMin - used - own * c.visit
    const facts = [
      ...lines.slice(5),
      gaps + ' gaps · ' + own * c.visit + ' min at home · ' + owed + ' min due next week',
      spare < 0 ? -spare + ' min short this week' : spare + ' min spare this week',
    ]
    const details = people
      .filter((p) => asked[p.id])
      .flatMap((p) => [
        p.name + ' · ' + p.travel + ' min round trip',
        ...[5, 6].map((d) => {
          const slots = ['AM', 'PM']
            .map((s, j) =>
              p.free[d * 2 + j] ? s : checked && p.cancelled[d * 2 + j] ? s + ' cancelled' : '',
            )
            .filter(Boolean)
          return (
            days[d] +
            ' · ' +
            (slots.join(', ') || 'busy') +
            ' · ' +
            p.cost[d] +
            ' min per visit / ' +
            p.budget[d] +
            ' free' +
            (p.cost[d] > p.travel + c.visit ? ' · rain' : '')
          )
        }),
      ])
    const actions: Action[] = []
    const offer = (id: string, label: string, min = 0) =>
      actions.push({ id, label, minutes: min, spent: 0 })
    if (done && path[i - 1] === 'finish') offer('next', 'Rehearse another week', owed)
    if (!done) {
      for (const p of people)
        if (!ready[p.id] && (!home[5] || !home[6])) {
          if (used + (asked[p.id] ? c.brief : c.call) > c.weekMin) continue
          if (!asked[p.id]) offer('ask' + p.id, 'Ask ' + p.name + ' about cover', c.call)
          else offer('brief' + p.id, 'Rehearse handover with ' + p.name, c.brief)
        }
      if (!checked) offer('test', 'Check Friday’s replies and weather')
      else {
        for (const d of [5, 6]) if (!home[d]) offer('home' + d, 'Stay home on ' + days[d])
        if (!gaps && spare >= 0) offer('finish', 'Keep this plan', own * c.visit)
      }
      offer('wait', 'Put off getting chickens')
    }
    const summary =
      path[i - 1] === 'wait'
        ? [
            'I’ll wait.',
            gaps + ' gaps. ' + (used - debt) + ' min planning this week.',
            debt ? 'I still gave back ' + debt + ' min from last week.' : 'No favours owed.',
          ]
        : [
            'All 14 visits covered on paper.',
            home.filter((v) => !v).length + ' days away · ' + own * c.visit + ' min of my visits.',
            helpers.length
              ? helpers.map((p) => p.name).join(' and ') + ' · ' + owed + ' min to give back.'
              : 'I covered everything myself.',
            'A clear rota only settles this week.',
          ]
    if (i === path.length)
      return {
        stage: 'rota' as const,
        week,
        owed,
        debt,
        title: 'Week ' + week + (checked ? ' · Friday checks' : ' · Monday · AM / PM'),
        minutes,
        spent: 0,
        history,
        log,
        facts,
        summary,
        done,
        actions,
        gaps,
        assignments,
        lines,
        details,
      }
    const a = actions.find((a) => a.id === path[i])
    if (!a) throw Error('Unavailable choice ' + path[i])
    history.push(a)
    minutes += a.minutes
    used += a.minutes
    const id = Number(a.id.at(-1))
    if (a.id === 'next') {
      week++
      debt = owed
      used = debt
      done = false
      checked = false
      ready.fill(false)
      asked.fill(false)
      home[5] = home[6] = false
      log.push(
        'Week ' +
          week +
          '. ' +
          (debt
            ? 'I gave back ' + debt + ' min to ' + helpers.map((p) => p.name).join(' and ') + '. '
            : '') +
          'New shifts. Who can still help?',
      )
    } else if (a.id.startsWith('ask')) {
      asked[id] = true
      log.push(names[id] + ' sent me free times. We still need to go over access and contacts.')
    } else if (a.id.startsWith('brief')) {
      ready[id] = true
      log.push(
        names[id] +
          ' knows the handover. If I use their help, I owe ' +
          w.settings.helpMin +
          ' min.',
      )
    } else if (a.id === 'test') {
      checked = true
      const after = calendar(w, c, true, week)
      const changes = after.flatMap((p) =>
        asked[p.id]
          ? [5, 6].flatMap((d) =>
              ['AM', 'PM'].flatMap((s, j) =>
                p.cancelled[d * 2 + j] ? [p.name + ' cancelled ' + days[d] + ' ' + s] : [],
              ),
            )
          : [],
      )
      if (after[0].cost.slice(5).some((n) => n > c.visit + after[0].travel))
        changes.push('Rain slows travel')
      log.push(
        changes.length
          ? changes.join('. ') + '.'
          : 'No changes reported. Who can actually be there?',
      )
    } else if (a.id.startsWith('home')) {
      home[id] = true
      log.push('I crossed ' + days[id] + ' off my trip. Both visits are mine.')
    } else {
      done = true
      log.push(
        a.id === 'wait'
          ? 'I’ll wait.'
          : 'Week ' +
              week +
              ' · ' +
              lines.slice(5).join(' · ') +
              '. ' +
              owed +
              ' min due next week.',
      )
    }
  }
  throw Error('Invalid path')
}
