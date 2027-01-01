import { independence, pauseProjects } from './independence.ts'
import { limitingFactor } from './growingPlan.ts'
import { percent } from './nutrition.ts'
import { land } from './ogorod.ts'
import { foodGoal, gardenAim, gardenLock, nextSeason, returnNote } from './returns.ts'
import { date, type State } from './state.ts'

const round = (n: number) => Math.round(n * 10) / 10
export function gardenAimInfo(s: State) {
  const c = s.cfg,
    desired = gardenAim.bedsPerPerson * c.people,
    orchard = land(s).orchard,
    rows = c.ogorod ? (s.plot.trial || c.rowsM2) * c.people : 0,
    needed = c.homeM2 + desired * c.bedM2 + rows + orchard
  return {
    food: Math.min(c.enoughPercent, foodGoal(s)) / 100,
    desiredBeds: desired,
    allowedBeds: Math.min(c.plotLimit, desired),
    needed,
    fits: c.propertyM2 >= needed,
    limited: c.plotLimit < desired,
    free: land(s).remaining,
    limit: limitingFactor(s),
  }
}
export function gardenDecision(s: State) {
  const c = s.cfg,
    aim = gardenAimInfo(s),
    food = independence(s).shares.food ?? 0,
    per = s.beds.length / c.people,
    pause = pauseProjects(s),
    limit = aim.limit.factor,
    lastNote = s.years.length >= 2 ? returnNote(s.years) : '',
    diminishing = /diminishing returns|No gain in food coverage/i.test(lastNote),
    review = s.garden.review > s.day ? s.garden.review : nextSeason(s),
    locked = gardenLock(s),
    emptyBed = s.beds.map((b, i) => (!b.crop && i > 0 ? i : -1)).at(-1) ?? -1
  let action: 'hold' | 'shrink' | 'expand' = 'hold'
  let reason = ''
  if (food < aim.food - 1e-9) {
    if (pause) reason = pause
    else if (diminishing)
      reason =
        'Last year’s extra garden hours did not add food coverage; I’ll hold before trying another bed.'
    else if (limit === 'none' && s.beds.length < c.plotLimit) {
      action = 'expand'
      reason =
        'Homegrown food is ' +
        percent(food) +
        ', below the ' +
        percent(aim.food) +
        ' aim; another bed fits inside the land, water, labour, storage and cash limits.'
    } else reason = aim.limit.line
  } else if (per > gardenAim.bedsPerPerson + 1e-9)
    reason =
      'Homegrown food is ' +
      percent(food) +
      ', at the ' +
      percent(aim.food) +
      ' aim, with ' +
      round(per) +
      ' beds per person; that is above the ' +
      gardenAim.bedsPerPerson +
      '-bed aim.' +
      (emptyBed >= 0 ? ' One empty bed can be retired.' : '')
  else if (diminishing)
    reason =
      'Food coverage stayed at ' +
      percent(food) +
      ' while the garden took more hours; extra beds are not buying more food.'
  else
    reason =
      'Homegrown food is ' +
      percent(food) +
      ' and ' +
      round(per) +
      ' beds per person is within the ' +
      gardenAim.bedsPerPerson +
      '-bed aim; no more beds are needed.'
  if (per > gardenAim.bedsPerPerson + 1e-9 && emptyBed >= 0) action = 'shrink'
  else if (per > gardenAim.bedsPerPerson + 1e-9) action = 'hold'
  return {
    action,
    reason: reason.replace(/\.$/, ''),
    food,
    beds: s.beds.length,
    perPerson: per,
    review,
    reviewDate: date(s, review),
    aim,
    pause,
    diminishing,
    locked,
    emptyBed,
  }
}
export function gardenDecisionLines(s: State) {
  const d = gardenDecision(s),
    aim = d.aim
  return [
    'Garden scale · aim ' +
      foodGoal(s) +
      '% homegrown food · ' +
      gardenAim.bedsPerPerson +
      ' beds per person',
    'Now · ' +
      d.beds +
      ' beds (' +
      round(d.perPerson) +
      '/person) · ' +
      percent(d.food) +
      ' homegrown food',
    '20-bed aim · ' +
      (aim.fits
        ? 'fits the plot'
        : 'does not fit: ' + aim.needed + ' m² needed, ' + aim.free + ' m² free') +
      (aim.limited ? ' · configured limit ' + s.cfg.plotLimit + ' beds' : ''),
    'Next constraint · ' + aim.limit.line,
    'Suggested · ' + d.action + ' · ' + d.reason + '.',
    'Reconsider · ' +
      d.reviewDate +
      (d.locked ? ' · holding as planned until then' : '') +
      ' · the next action stays yours.',
  ]
}
