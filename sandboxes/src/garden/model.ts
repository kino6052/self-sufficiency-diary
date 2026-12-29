import { stages, validate, type Config, type Stage } from './settings.ts'
export { preset, stages, validate } from './settings.ts'
export function play(c: Config, start: Stage, path: string[]) {
  validate(c)
  const order: Stage[] = ['soil', 'calendar', 'failure', 'seeds']
  let stage = start,
    done = false,
    minutes = 0,
    spent = 0,
    plot = '',
    yieldKg = c.baseKg,
    second = c.secondKg
  let traded = 0,
    bought = 0,
    traced = false,
    lotAvailable = c.secondKg > 0
  let windowResult = ''
  const log: string[] = []
  const history: { stage: Stage; id: string; label: string; minutes: number; spent: number }[] = []
  const seen = new Set<string>()
  const openWeek = c.last + c.clear + 1
  const scale = (kg: number, pct: number) => Math.floor((kg * pct) / 100)
  const entry = () => {
    log.push(
      {
        soil: 'Two plots, one crop. Which patch gets the ' + c.firstCrop + '?',
        calendar:
          'I want ' +
          c.secondCrop +
          ' after ' +
          c.firstCrop +
          '. The bed still needs clearing after the last picking.',
        failure: 'I weighed the harvest. How much is already in the cupboard?',
        seeds: lotAvailable
          ? 'My ' +
            c.secondCrop +
            ' packet and ' +
            c.neighbor +
            '’s look alike. Can I identify mine in spring?'
          : 'No second crop reached harvest. I have no new seed lot.',
      }[stage],
    )
  }
  entry()
  for (let i = 0; i <= path.length; i++) {
    const actions: { id: string; label: string; minutes: number }[] = []
    const facts: string[] = [],
      summary: string[] = []
    function offer(id: string, label: string, time = 0) {
      actions.push({ id, label, minutes: time })
    }
    const harvest = scale(yieldKg, 100 - c.loss) + scale(second, 100 - c.loss)
    const available = harvest + (seen.has('count') ? c.stock : 0)
    const gap = Math.max(0, c.demand - available)
    const supply = harvest + c.stock + traded + bought
    const used = Math.min(c.demand, harvest + c.stock)
    const surplus = Math.max(0, supply - c.demand)
    const winter = seen.has('tag') || seen.has('register') || seen.has('mix')
    const intact = seen.has('register') || (seen.has('tag') && !c.labelLost)
    const title = {
      soil: 'Where should I plant?',
      calendar: 'Can both crops fit?',
      failure: 'How do I fill the gap?',
      seeds: winter ? 'Which packet can I trace?' : 'What should I keep for spring?',
    }[stage]
    if (done) {
      if (stage === 'soil')
        summary.push(
          plot + ' · ' + yieldKg + ' kg expected from ' + c.firstCrop + '.',
          'Plot potential · ' + c.plotA + ' ' + c.soilA + '%, ' + c.plotB + ' ' + c.soilB + '%.',
        )
      if (stage === 'calendar')
        summary.push(c.firstCrop + ' · ' + yieldKg + ' kg expected.', windowResult)
      if (stage === 'failure')
        summary.push(
          harvest +
            ' kg harvested + ' +
            c.stock +
            ' kg stored + ' +
            traded +
            ' kg traded + ' +
            bought +
            ' kg bought.',
          c.demand + ' kg for meals · ' + surplus + ' kg left.',
          !seen.has('count') && c.stock && (bought || traded)
            ? 'I ordered before counting the cupboard.'
            : 'I covered the kitchen target.',
        )
      if (stage === 'seeds')
        summary.push(
          traced
            ? seen.has('replace')
              ? 'A replacement packet has its own documented source.'
              : 'I can link ' + c.lot + ' to my harvest.'
            : seen.has('skip')
              ? 'I left this crop off next year’s plan.'
              : 'The packet’s origin remains unknown.',
        )

      const next = order[order.indexOf(stage) + 1]
      if (next) offer('next', 'Continue to ' + stages[next])
    } else if (stage === 'soil') {
      if (!seen.has('mix') && !seen.has('separate'))
        offer('mix', 'One mixed report · ' + c.testCost + ' zł', c.testMin)
      if (!seen.has('separate'))
        offer('separate', 'Test both plots separately · ' + 2 * c.testCost + ' zł', 2 * c.testMin)
      offer('a', 'Plant at ' + c.plotA)
      offer('b', 'Plant at ' + c.plotB)
    } else if (stage === 'calendar') {
      facts.push(
        'Last picking · week ' + c.last + ' · Sow by week ' + c.deadline,
        c.secondCrop + ' needs ' + c.duration + ' weeks · Season ends after week ' + c.endWeek,
      )
      if (!seen.has('check')) offer('check', 'Check turnaround time', c.checkMin)
      offer('wait', 'Wait for the main bed', c.clearMin)
      offer(
        'early',
        'Clear one week early · lose ' + c.earlyLoss + '% of ' + c.firstCrop,
        c.clearMin,
      )
      offer('move', 'Use the spare bed', c.moveMin)
    } else if (stage === 'failure') {
      facts.push(
        'Harvest · ' + harvest + ' kg of ' + (yieldKg + second) + ' kg expected',
        'Kitchen target · ' + c.demand + ' kg',
      )
      if (!seen.has('count')) offer('count', 'Check the cupboard', c.countMin)
      if (gap && c.tradeKg)
        offer(
          'trade',
          'Help ' +
            c.neighbor +
            ' for ' +
            Math.min(c.tradeKg, gap) +
            ' kg · buy rest for ' +
            Math.max(0, gap - c.tradeKg) * c.price +
            ' zł',
          c.tradeMin,
        )
      offer('shop', gap ? 'Buy ' + gap + ' kg · ' + gap * c.price + ' zł' : 'Use what I have')
    } else if (!winter && lotAvailable) {
      facts.push(c.player + ' · ' + c.lot + ' / ' + c.neighbor + ' · ' + c.otherLot)
      offer('tag', 'Write IDs on envelopes', c.tagMin)
      offer('register', 'Mark inner bags and copy IDs to a ledger', c.registerMin)
      offer('mix', 'Pool the lots')
    } else {
      if (lotAvailable)
        offer('sow', intact ? 'Use my recorded lot' : 'Use a packet of unknown origin')
      offer('replace', 'Buy a documented packet · ' + c.seedPrice + ' zł')
      offer('skip', 'Postpone planting')
    }
    if (i === path.length)
      return {
        stage,
        done,
        title: done ? stages[stage] : title,
        minutes,
        spent,
        history,
        actions,
        log,
        summary,
        facts,
        yieldKg,
        second,
        openWeek,
        harvest,
        used,
        surplus,
        traded,
        bought,
        demand: c.demand,
        traced,
      }
    const id = path[i]
    const choice = actions.find((a) => a.id === id)
    if (!choice) throw Error('Unavailable choice ' + id)
    const before = spent
    const from = stage
    minutes += choice.minutes
    seen.add(id)
    switch (id) {
      case 'next':
        stage = order[order.indexOf(stage) + 1]
        seen.clear()
        done = false
        entry()
        break
      case 'mix':
        if (stage === 'soil') {
          spent += c.testCost
          log.push(
            'Mixed potential · ' +
              (c.soilA + c.soilB) / 2 +
              '%. I cannot assign that result to either plot.',
          )
        } else log.push('Spring · Both lots are mixed. I cannot recover their identities.')
        break
      case 'separate':
        spent += 2 * c.testCost
        log.push(c.plotA + ' · ' + c.soilA + '% potential. ' + c.plotB + ' · ' + c.soilB + '%.')
        break
      case 'a':
      case 'b':
        plot = id === 'a' ? c.plotA : c.plotB
        yieldKg = scale(c.baseKg, id === 'a' ? c.soilA : c.soilB)
        log.push(plot + ' · ' + yieldKg + ' kg forecast.')
        done = true
        break
      case 'check':
        log.push(c.clear + ' whole weeks to clear. First open week · ' + openWeek + '.')
        break
      case 'early':
      case 'wait':
      case 'move': {
        const ready =
          id === 'move' ? 1 : id === 'wait' ? openWeek : Math.max(c.clear + 1, openWeek - 1)
        if (id === 'early') yieldKg = scale(yieldKg, 100 - c.earlyLoss)
        const finish = ready + c.duration - 1
        second = ready <= c.deadline && finish <= c.endWeek ? c.secondKg : 0
        windowResult =
          ready > c.deadline
            ? 'Week ' + ready + ' misses the sowing deadline.'
            : finish > c.endWeek
              ? 'The crop needs until week ' +
                finish +
                ' but the season ends in week ' +
                c.endWeek +
                '.'
              : c.secondCrop + ' · weeks ' + ready + '–' + finish + ' · ' + second + ' kg expected.'
        log.push(choice.label + '. Bed available in week ' + ready + '. ' + windowResult)
        done = true
        break
      }
      case 'count':
        log.push('I found ' + c.stock + ' kg in the cupboard.')
        break
      case 'trade':
      case 'shop':
        traded = id === 'trade' ? Math.min(gap, c.tradeKg) : 0
        bought = gap - traded
        spent += bought * c.price
        lotAvailable = scale(second, 100 - c.loss) > 0
        log.push('I bought ' + bought + ' kg and received ' + traded + ' kg in exchange.')
        done = true
        break
      case 'register':
      case 'tag':
        log.push(
          'Spring · ' +
            (c.labelLost ? 'The outer writing faded. ' : 'The labels survived. ') +
            (id === 'register' ? 'The inner IDs match the ledger.' : 'I have no duplicate.'),
        )
        break
      case 'sow':
      case 'replace':
      case 'skip':
        traced = id === 'replace' || (id === 'sow' && intact)
        if (id === 'replace') spent += c.seedPrice
        log.push(choice.label + '.')
        done = true
        break
    }
    history.push({
      stage: from,
      id,
      label: choice.label,
      minutes: choice.minutes,
      spent: spent - before,
    })
  }
  throw Error('Invalid run')
}
