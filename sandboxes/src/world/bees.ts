import { stream, validate, type World } from '../../../shared/world/generate.ts'
import { calendar, defaults, rota } from './rota.ts'

export const training = { lesson: 45, video: 30, kit: 420, garden: 90, weeks: 6, rest: 60 }
export const courseLabels: Record<keyof typeof training, string> = {
  lesson: 'Supervised lesson · min',
  video: 'Intro video · min',
  kit: 'Equipment · zł',
  garden: 'Base garden work · min',
  weeks: 'Weeks to try',
  rest: 'Movie break · min',
}
type Action = { id: string; label: string; minutes: number; spent: number }
type Previous = ReturnType<typeof rota>
export function linked(w: World, path: string[], care = defaults, course = training) {
  const split = path.indexOf('apprentice')
  const r = rota(w, split < 0 ? path : path.slice(0, split), care)
  if (split < 0) {
    if (r.done && path.at(-1) === 'finish')
      r.actions.push({
        id: 'apprentice',
        label: 'Try a beekeeping course next week',
        minutes: r.owed,
        spent: 0,
      })
    return r
  }
  if (!r.done || path[split - 1] !== 'finish') throw Error('Finish the rota first')
  return bees(w, path.slice(split + 1), care, course, r)
}
export function bees(w: World, path: string[], c = defaults, t = training, prior?: Previous) {
  validate(w.settings)
  for (const k of Object.keys(training) as (keyof typeof training)[])
    if (!Number.isInteger(t[k]) || t[k] < 1 || t[k] > (k === 'weeks' ? 52 : 10000))
      throw Error('Check ' + courseLabels[k])
  const mentor = w.settings.grower
  const log = prior ? [...prior.log] : []
  const history: Action[] = prior ? [...prior.history] : []
  let debt = prior?.owed ?? 0,
    minutes = prior?.minutes ?? 0

  let week = (prior?.week ?? 0) + 1,
    round = 1,
    sessions = 0,
    spent = 0,
    wasted = 0,
    breaks = 0
  let used = 0,
    prepared = false,
    consulted = false,
    confirmed = false,
    travelled = false,
    asked = false,
    rested = false,
    done = false
  const work = stream(w.seed, 'apprentice/garden')
  // Calendar dates remain stable when entering from a later rota week.
  const gardenByWeek = Array.from({ length: week + t.weeks }, () =>
    Math.round((t.garden * (60 + work(81))) / 100),
  )
  const enter = () => {
    const paid = Math.min(debt, c.weekMin)
    if (paid) {
      minutes += paid
      history.push({
        id: 'apprentice',
        label: 'Week ' + week + ' · earlier commitments',
        minutes: paid,
        spent: 0,
      })
    }
    log.push(
      (paid ? 'I gave ' + paid + ' min to earlier commitments. ' : '') +
        (round === 1
          ? 'I nearly bought a kit. Could I even make it to two lessons with ' + mentor + '?'
          : 'A fresh Saturday. I need to check who’s free.'),
    )
  }
  enter()
  for (let i = 0; i <= path.length; i++) {
    const garden = gardenByWeek[week - 1]
    const left = Math.max(0, c.weekMin - garden - debt - used)
    const person = calendar(w, c, true, week)[1]
    const trip = person.cost[5] - c.visit
    const available = person.free[10] && person.budget[5] >= t.lesson
    const need = trip + t.lesson
    const actions: Action[] = []
    function offer(id: string, label: string, min = 0, cost = 0) {
      if (min <= left)
        actions.push({
          id,
          label: label + (cost ? ' · ' + cost + ' zł' : ''),
          minutes: min,
          spent: cost,
        })
    }
    if (!done) {
      if (!prepared) offer('video', 'Watch the course introduction', t.video)
      if (!confirmed && !travelled) offer('confirm', 'Check Saturday with ' + mentor, c.call)
      if (prepared && !travelled && (!confirmed || available))
        offer('travel', 'Go to class · reserve travel and lesson', need)
      if (!consulted) offer('consult', 'Ask ' + w.settings.neighbour + ' about the site', c.brief)
      if (!asked) offer('ai', 'Ask offline AI to check my plan', c.call)
      if (!spent) offer('buy', 'Buy the kit now', c.call, t.kit)
      if (!rested) offer('rest', 'Watch a film', t.rest)
      if (sessions >= 2 && consulted) offer('commit', 'Plan further supervised study')
      offer('next', round === t.weeks ? 'Review the season' : 'Leave the rest of the week free')
      offer('wait', 'Postpone the project')
    }
    const status = travelled
      ? 'Trip complete'
      : confirmed
        ? available
          ? 'Confirmed'
          : 'Unavailable'
        : 'Unconfirmed'
    const facts = [
      left + ' min free · garden reserves ' + garden + ' min',
      'Sat · ' + status + ' · ' + trip + ' min travel + ' + t.lesson + ' min class',
      sessions + ' lessons · ' + (consulted ? 'site discussed' : 'site unchecked'),
    ]
    if (garden + debt > c.weekMin)
      facts.push(garden + debt - c.weekMin + ' min of work will carry over.')
    else if (!travelled && need > left) facts.push('I’m ' + (need - left) + ' min short for class.')
    const summary = [
      path[i - 1] === 'commit'
        ? 'I’ll keep learning with supervision.'
        : path[i - 1] === 'wait'
          ? 'I decided to wait.'
          : 'My season on paper',
      sessions + ' supervised lessons · ' + wasted + ' min lost to missed classes.',
      spent + ' zł spent · no honey income assumed.',
      breaks +
        ' film breaks. ' +
        (!prepared
          ? 'I never started the course.'
          : sessions < 2
            ? 'The video couldn’t replace a teacher.'
            : !consulted
              ? 'I still need to discuss the site.'
              : 'I still need local guidance before keeping bees.'),
    ]
    if (garden + debt > c.weekMin)
      summary.push(garden + debt - c.weekMin + ' min of work still waiting.')
    if (i === path.length)
      return {
        stage: 'bees' as const,
        title: 'Week ' + week + ' · ' + round + ' of ' + t.weeks,
        week,
        garden,
        trip,
        available: confirmed || travelled ? available : undefined,
        sessions,
        left,
        minutes,
        spent,
        actions,
        facts,
        log,
        summary,
        history,
        done,
      }
    const a = actions.find((x) => x.id === path[i])
    if (!a) throw Error('Unavailable choice ' + path[i])
    const actual = a.id === 'travel' && !available ? trip : a.minutes
    minutes += actual
    used += actual
    spent += a.spent
    history.push({ ...a, minutes: actual })
    switch (a.id) {
      case 'video':
        prepared = true
        log.push('I know the terms now. I haven’t tried anything with a teacher.')
        break
      case 'confirm':
        confirmed = true
        log.push(
          mentor +
            (available
              ? ' can teach on Saturday.'
              : ' can’t teach this Saturday. I can save the trip.'),
        )
        break
      case 'travel':
        travelled = true
        if (available) {
          sessions++
          log.push(
            'Lesson ' +
              sessions +
              '. ' +
              mentor +
              ' caught a mistake I hadn’t noticed in the video.',
          )
        } else {
          wasted += trip
          log.push('Nobody was free. I spent ' + trip + ' min getting there and back.')
        }
        break
      case 'consult':
        consulted = true
        log.push(
          w.settings.neighbour +
            ' asked who would cover for me in summer. I hadn’t thought that far.',
        )
        break
      case 'ai':
        asked = true
        log.push(
          'AI · ' +
            (!prepared
              ? 'Start with the introduction.'
              : travelled
                ? 'Record what happened while it’s fresh.'
                : !confirmed
                  ? 'Your diary has no reply from ' + mentor + '. Check before travelling.'
                  : !available
                    ? 'No teacher this week. Keep the time free.'
                    : left - c.call < need
                      ? 'The visit won’t fit after garden work.'
                      : 'Travel and class fit. Keep both in your calendar.'),
        )
        break
      case 'buy':
        log.push('The kit is mine. My calendar hasn’t changed.')
        break
      case 'rest':
        rested = true
        breaks++
        log.push('I made tea and watched a film.')
        break
      case 'next':
        log.push('Week ' + week + ' · ' + left + ' min left free. ' + sessions + ' lessons so far.')
        if (round < t.weeks) {
          debt = Math.max(0, debt + garden - c.weekMin)
          week++
          round++
          used = 0
          confirmed = travelled = asked = rested = false
          enter()
          break
        }
        done = true
        break
      default:
        done = true
        log.push(a.label)
    }
  }
  throw Error('Invalid run')
}
