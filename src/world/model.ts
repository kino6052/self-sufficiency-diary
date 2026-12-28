import { validate, type World } from './generate.ts'
export const stages = {
  compost: 'The Compost Pile',
  orchard: 'The Five-Year Orchard',
  access: 'The Accessible Garden',
  glass: 'The Automated Greenhouse',
  aqua: 'Aeroaquaponics',
}
export type Stage = keyof typeof stages
const sequence = Object.keys(stages) as Stage[]
export function orchardWindows(world: World, year: number, trees: string, delay = 0) {
  const c = world.settings
  const potential = Math.floor((c.yieldKg * (world.years[year - 1] ?? 0)) / 100)
  const early = year >= c.earlyYear + delay ? potential : 0
  const late = year >= c.lateYear + delay ? potential : 0
  return trees === 'split'
    ? [early, late]
    : trees === 'early'
      ? [2 * early, 0]
      : trees === 'late'
        ? [0, 2 * late]
        : [0, 0]
}
export function play(world: World, start: Stage, path: string[]) {
  const c = world.settings
  validate(c)
  let stage = start,
    done = false,
    spent = 0,
    minutes = 0,
    delay = 0,
    trees = '',
    fruit = 0,
    lost = 0,
    grown = 0
  let unreachable = 0,
    visit = c.visitMin + c.walk,
    remaining = c.battery,
    gapWh = 0,
    output = 0
  let ventGap = 0,
    needed = 0
  const annual: { year: number; kg: number; kept: number }[] = []
  const history: { stage: Stage; id: string; label: string; minutes: number; spent: number }[] = []
  const log: string[] = []
  const seen = new Set<string>()
  const enter = () =>
    log.push(
      {
        compost:
          'I promised myself I’d start the orchard by week ' +
          c.deadline +
          '. Is my batch ready in time?',
        orchard: delay
          ? 'I missed planting season. The trees will start a year later.'
          : 'Two tree spaces. My kitchen handles ' + c.capacity + ' kg per picking window.',
        access: 'Can I tend the whole bed without stepping into it?',
        glass: 'The grid is down. The vents and circulation system share one battery.',
        aqua:
          'I have ' +
          remaining +
          ' Wh left for circulation. Should I keep the whole system running?',
      }[stage],
    )
  enter()
  for (let i = 0; i <= path.length; i++) {
    const actions: { id: string; label: string; minutes: number; spent: number }[] = []
    const offer = (id: string, label: string, min = 0, cost = 0) =>
      actions.push({
        id,
        label: label + (cost ? ' · ' + cost + ' zł' : ''),
        minutes: min,
        spent: cost,
      })
    const facts: string[] = [],
      summary: string[] = []
    const year = annual.length + 1
    const windows = orchardWindows(world, year, trees, delay)
    const gross = windows[0] + windows[1]
    const kept = (capacity: number) =>
      Math.min(windows[0], capacity) + Math.min(windows[1], capacity)
    const title = {
      compost: 'Wait for the pile or bring in material?',
      orchard: trees ? 'Year ' + year + ' · Can I use the crop?' : 'Which two trees?',
      access: 'How much can I reach?',
      glass: 'How should I open the vents?',
      aqua: 'What can the remaining energy cover?',
    }[stage]
    if (done) {
      summary.push(
        {
          compost: delay ? 'The orchard has to wait a year.' : 'The orchard can start this season.',
          orchard: fruit + ' kg used · ' + lost + ' kg lost over five years.',
          access: unreachable + ' cm out of reach · ' + visit + ' min per visit.',
          glass: ventGap
            ? 'Vents lost power · ' + ventGap + ' Wh short.'
            : 'I kept the vents open.',
          aqua: output + ' kg of ' + c.crop + ' in this modelled cycle.',
        }[stage],
      )
      if (stage === 'orchard')
        summary.push('Usable kg by year · ' + annual.map((r) => r.kept).join(' / '))
      if (stage === 'access' && seen.has('both') && c.path < c.needPath)
        summary.push('The cart could not use the second path.')
      if (stage === 'glass' || stage === 'aqua')
        summary.push(remaining + ' Wh left in the shared battery.')
      if (stage === 'aqua')
        summary.push(
          !seen.has('defer')
            ? gapWh + ' Wh of circulation demand unmet.'
            : 'I postponed the cycle and avoided its external inputs.',
        )
      const next = sequence[sequence.indexOf(stage) + 1]
      if (next) offer('next', 'Continue to ' + stages[next])
    } else if (stage === 'compost') {
      facts.push('Plan · ' + c.required + ' L · Cart holds ' + c.cart + ' L')
      if (!seen.has('inspect')) offer('inspect', 'Check the batch record', c.checkMin)
      if (!seen.has('route')) offer('route', 'Check the crossing with ' + c.neighbour, c.checkMin)
      offer('wait', 'Wait for my own batch')
      const available = seen.has('inspect') && c.ready <= c.deadline ? c.batch : 0
      const buy = Math.max(0, c.required - available)
      if (buy)
        offer(
          'buy',
          'Collect ' + buy + ' L from the shop',
          Math.ceil(buy / c.cart) * c.trip,
          buy * c.price,
        )
    } else if (stage === 'orchard') {
      if (!trees) {
        facts.push(
          'First crop · ' +
            c.earlyTree +
            ' year ' +
            (c.earlyYear + delay) +
            ' · ' +
            c.lateTree +
            ' year ' +
            (c.lateYear + delay),
        )
        offer('split', 'One of each · separate picking windows', c.plantMin, 2 * c.treeCost)
        offer('early', 'Two · ' + c.earlyTree, c.plantMin, 2 * c.treeCost)
        offer('late', 'Two · ' + c.lateTree, c.plantMin, 2 * c.treeCost)
      } else {
        facts.push(gross + ' kg ready · ' + kept(c.capacity) + ' kg fit my kitchen')
        offer(
          'pick',
          gross ? 'Pick and process alone' : 'Leave the trees to grow',
          gross ? c.pickMin : 0,
        )
        const extra = kept(c.capacity + c.helpKg) - kept(c.capacity)
        if (extra && !world.visits[year - 1])
          facts.push(c.grower + ' is busy with another harvest.')
        if (extra && world.visits[year - 1])
          offer(
            'help',
            'Work with ' + c.grower + ' · save ' + extra + ' kg more',
            c.pickMin + c.helpMin,
          )
      }
    } else if (stage === 'access') {
      facts.push('Bed ' + c.width + ' cm · reach ' + c.reach + ' cm · path ' + c.path + ' cm')
      if (!seen.has('test')) offer('test', 'Try the route with a loaded cart', c.checkMin)
      if (!seen.has('tools'))
        offer('tools', 'Keep tools at the bed · save ' + c.walk + ' min per visit', c.layoutMin)
      offer('single', 'Keep one approach')
      offer('both', 'Add a second approach', c.layoutMin)
      offer('narrow', 'Narrow bed to my reach and clear the path', 2 * c.layoutMin)
    } else if (stage === 'glass') {
      facts.push(
        c.hours + ' h outage · ' + remaining + ' Wh stored',
        'Vents ' + c.vent + ' W · Circulation ' + c.pump + ' W',
      )
      if (!seen.has('audit')) offer('audit', 'Compare both loads', c.checkMin)
      offer('manual', 'Check the vents by hand', visit)
      offer('auto', 'Use a controller and battery', c.setupMin, c.timer)
    } else {
      facts.push(
        c.pump + ' W for ' + c.hours + ' h · ' + remaining + ' Wh left',
        'Full cycle · ' + c.outputKg + ' kg before interruptions',
      )
      if (!seen.has('audit')) offer('audit', 'Calculate the energy gap', c.checkMin)
      offer('full', 'Run full system', c.setupMin, c.kit + c.inputs)
      offer(
        'small',
        'Run a half-size trial',
        Math.ceil(c.setupMin / 2),
        Math.ceil((c.kit + c.inputs) / 2),
      )
      offer('defer', 'Leave the system off this cycle')
    }
    if (i === path.length)
      return {
        stage,
        done,
        title: done ? stages[stage] : title,
        log,
        actions,
        history,
        facts,
        summary,
        spent,
        minutes,
        delay,
        annual,
        windows,
        fruit,
        grown,
        lost,
        unreachable,
        visit,
        remaining,
        gapWh,
        ventGap,
        output,
      }
    const id = path[i]
    const a = actions.find((a) => a.id === id)
    if (!a) throw Error('Unavailable action ' + id)
    minutes += a.minutes
    spent += a.spent
    history.push({ ...a, stage })
    seen.add(id)
    switch (id) {
      case 'next':
        stage = sequence[sequence.indexOf(stage) + 1]
        seen.clear()
        done = false
        enter()
        break
      case 'inspect':
        log.push('The batch record predicts ' + c.batch + ' L in week ' + c.ready + '.')
        break
      case 'route':
        log.push(
          c.neighbour +
            ' estimates ' +
            c.trip +
            ' minutes per return trip across the ' +
            c.river +
            '.',
        )
        break
      case 'wait':
      case 'buy':
        delay = id === 'wait' && (c.batch < c.required || c.ready > c.deadline) ? 1 : 0
        log.push(
          id === 'buy'
            ? a.label + ' · ' + a.minutes + ' min travelling.'
            : 'I waited. ' + c.batch + ' L became available in week ' + c.ready + '.',
        )
        done = true
        break
      case 'early':
      case 'late':
      case 'split':
        trees = id
        log.push(
          'I planted ' +
            (id === 'split' ? 'one of each tree' : id === 'early' ? c.earlyTree : c.lateTree) +
            '.',
        )
        break
      case 'pick':
      case 'help': {
        const usable = kept(c.capacity + (id === 'help' ? c.helpKg : 0))
        annual.push({ year, kg: gross, kept: usable })
        grown += gross
        fruit += usable
        lost += gross - usable
        log.push(
          'Year ' +
            year +
            ' · ' +
            usable +
            ' kg used, ' +
            (gross - usable) +
            ' kg left unprocessed.',
        )
        done = year === world.years.length
        break
      }
      case 'test':
        log.push(
          'My cart needs ' +
            c.needPath +
            ' cm. ' +
            (c.path < c.needPath ? 'I cannot use the far path.' : 'The far path is open.'),
        )
        break
      case 'tools':
        log.push('I moved the tools. I can skip the walk back to the house.')
        break
      case 'single':
      case 'both':
      case 'narrow': {
        const accessible = id === 'both' && c.path >= c.needPath ? 2 : 1
        unreachable = id === 'narrow' ? 0 : Math.max(0, c.width - accessible * c.reach)
        visit = c.visitMin + (seen.has('tools') ? 0 : c.walk) + (unreachable ? c.visitMin : 0)
        log.push(a.label + ' · ' + unreachable + ' cm still out of reach.')
        if (id === 'both' && accessible === 1)
          log.push('The second path was too narrow for the cart.')
        done = true
        break
      }
      case 'audit':
        log.push(
          stage === 'glass'
            ? 'Both loads need ' + (c.vent + c.pump) * c.hours + ' Wh.'
            : 'Full system shortfall · ' + Math.max(0, c.pump * c.hours - remaining) + ' Wh.',
        )
        break
      case 'manual':
      case 'auto': {
        const demand = id === 'auto' ? c.vent * c.hours : 0
        ventGap = Math.max(0, demand - remaining)
        remaining = Math.max(0, remaining - demand)
        log.push(a.label + ' · ' + remaining + ' Wh left.')
        done = true
        break
      }
      case 'full':
      case 'small':
      case 'defer': {
        const share = id === 'defer' ? 0 : id === 'small' ? 0.5 : 1
        needed = Math.ceil(c.pump * c.hours * share)
        gapWh = Math.max(0, needed - remaining)
        const supplied = needed - gapWh
        remaining -= supplied
        output = Math.floor(c.outputKg * share * (needed ? supplied / needed : 1))
        log.push(a.label + ' · ' + supplied + ' Wh supplied out of ' + needed + ' Wh.')
        done = true
        break
      }
    }
  }
  throw Error('Invalid run')
}
