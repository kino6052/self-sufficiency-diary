import { menu } from './model.ts'

export const benches = { even: 'Kitchen bench', uneven: 'Window bench', low: 'Back bench' }
const readings = { even: [200, 200], uneven: [200, 100], low: [100, 100] }
export function learn(site: keyof typeof benches, path: string[]) {
  const [near, far] = readings[site]
  const log = ['Ania’s lesson shows one cup catching 200 mL. Will my two outlets do the same?']
  const seen = new Set<string>()
  let outside = false,
    left = 45,
    free = 0,
    correct = false,
    done = false
  for (let i = 0; i <= path.length; i++) {
    const { offer, take, actions } = menu(left)
    const measured = seen.has('pair')
    const method =
      seen.has('exercise') ||
      seen.has('book') ||
      seen.has('video') ||
      seen.has('ai') ||
      seen.has('single')
    if (!done) {
      if (!outside) {
        if (!seen.has('syllabus')) offer('syllabus', 'Download the course outline', 5)
        if (!seen.has('video') && !seen.has('cache'))
          offer('cache', 'Save the video for tomorrow', 5)
        if (!seen.has('ai')) offer('ai', 'Ask AI for one testable question', 10)
      }
      if (!measured && (!outside || !method)) {
        if (seen.has('syllabus') && !seen.has('exercise'))
          offer('exercise', 'Follow the saved cup exercise', 10)
        if (!seen.has('video'))
          offer(
            'video',
            'Watch the bench demonstration',
            20,
            outside && !seen.has('cache') ? 'No signal' : undefined,
          )
        if (!seen.has('book')) offer('book', 'Read the printed comparison exercise', 15)
      }
      if (!outside) offer('next', 'Stop studying · go to the bench tomorrow')
      else {
        if (!seen.has('single') && !measured && left >= 10)
          offer('single', 'Measure the near outlet', 10)
        if (method && !measured) offer('pair', 'Compare both outlets in one run', 25)
        offer('keep', 'Keep the current run time')
        offer('longer', 'Double the run time')
        offer('inspect', 'Investigate unequal flow')
      }
    }
    const facts = [
      ...(outside ? ['Target · 200 mL at each outlet'] : ['Tomorrow · 45 min outside, no signal']),
      ...(seen.has('cache') && !seen.has('video') ? ['Video saved offline'] : []),
      ...(measured ? [] : seen.has('single') ? ['Near ' + near + ' mL · Far unknown'] : []),
    ]
    if (i === path.length)
      return {
        readings: done || measured ? [near, far] : seen.has('single') ? [near] : [],
        left,
        actions,
        log,
        measured,
        correct,
        facts,
        title: done
          ? 'What did I actually check?'
          : outside
            ? 'What should I change?'
            : 'What is worth learning tonight?',
        status: done
          ? 'Saturday · Looking back'
          : outside && left === 0
            ? 'Saturday · Time to decide'
            : (outside ? 'Saturday' : 'Friday') + ' · ' + left + ' min left',
        summary: done
          ? [
              'Actual run · ' + near + ' mL near, ' + far + ' mL far.',
              correct ? 'My choice matched the readings.' : 'My choice missed the problem.',
              near !== far
                ? 'More time would also double the near cup. Check the uneven flow first.'
                : near === 200
                  ? 'Both cups already met the target.'
                  : 'Both were half full. At steady flow, twice the time meets the target.',
              measured ? 'I compared both outlets.' : 'I decided without comparing both outlets.',
              free + left + ' minutes left for myself.',
            ]
          : [],
      }
    const id = path[i]
    left -= take(id)
    seen.add(id)
    switch (id) {
      case 'exercise':
        log.push(
          'The exercise asks for two cups, one interval and a separate reading for each outlet.',
        )
        break
      case 'syllabus':
        log.push(
          'Course outline · Compare outlets, then try a timer. I only need the first lesson today.',
        )
        break
      case 'cache':
        log.push('I saved the demonstration. Watching it still takes 20 minutes.')
        break
      case 'book':
        log.push('The workbook uses two matching cups for the same interval. I can try that.')
        break
      case 'video':
        log.push(
          'Ania puts a second cup at the far end. She compares both before changing the timer.',
        )
        break
      case 'ai':
        log.push('AI · Does the far end get the same amount in the same time? Test both.')
        break
      case 'next':
        outside = true
        free = left
        left = 45
        log.push('The signal is gone. I have two empty cups and a timer.')
        break
      case 'single':
        log.push('The first cup caught ' + near + ' mL. I still don’t know about the far end.')
        break
      case 'pair':
        log.push('I stopped both cups together. Near ' + near + ' mL, far ' + far + ' mL.')
        break
      default:
        done = true
        correct = id === (near !== far ? 'inspect' : near === 200 ? 'keep' : 'longer')
        log.push('My choice · ' + actions.find((a) => a.id === id)!.label)
    }
  }
  throw Error('Invalid study path')
}

export const jugs = { steady: 'Same jug', slow: 'Lower water level', swap: 'Borrowed jug' }
export function practice(site: keyof typeof jugs, path: string[]) {
  const log = ['Ania counted four seconds for 200 mL. I’m trying it with a measuring jug.']
  let round = 0,
    left = 30,
    independent = 0,
    guided = 0,
    misses = 0,
    sample = 0,
    tries = 0
  for (let i = 0; i <= path.length; i++) {
    const rate = round < 2 || site === 'steady' ? 50 : site === 'slow' ? 25 : 40
    const done = round === 3 || left < 3
    const { offer, take, actions } = menu(left)
    if (!done) {
      if (!sample)
        offer(
          'sample',
          'Measure a two-second sample',
          4,
          left < 7 ? 'Leave 3 min to pour' : undefined,
        )
      if (!tries) offer('demo', 'Let Ania demonstrate this round', 6)
      for (const t of [4, 5, 8]) offer('pour' + t, 'Pour for ' + t + ' seconds', 3)
    }
    const facts = done
      ? []
      : [
          'Target · 200 mL' + (sample ? ' · ' + sample + ' mL in 2 seconds' : ''),
          'Independent ' + independent + ' · Guided ' + guided + ' · Misses ' + misses,
        ]
    if (i === path.length)
      return {
        readings: [sample],
        left,
        actions,
        log,
        independent,
        guided,
        misses,
        facts,
        title: done
          ? 'Could I repeat it alone?'
          : round === 2 && site !== 'steady'
            ? 'Does the old timing still work?'
            : 'When should I stop pouring?',
        status: done ? 'Practice over' : 'Round ' + (round + 1) + '/3 · ' + left + ' min left',
        summary: done
          ? [
              log.at(-1)!,
              independent +
                ' independent pours · ' +
                guided +
                ' demonstrations · ' +
                misses +
                ' misses.',
              round < 3
                ? 'I ran out of practice time.'
                : site === 'steady'
                  ? 'My jug delivered 50 mL each second.'
                  : 'The last flow was ' +
                    rate +
                    ' mL per second. I needed ' +
                    200 / rate +
                    ' seconds.',
              left + ' minutes left.',
            ]
          : [],
      }
    const id = path[i]
    left -= take(id)
    if (id === 'sample') {
      sample = rate * 2
      log.push('My sample caught ' + sample + ' mL in two seconds.')
      continue
    }
    const demo = id === 'demo'
    const seconds = demo ? 200 / rate : Number(id.slice(4))
    const amount = seconds * rate
    const feedback = (demo ? 'Ania' : 'I') + ' poured ' + amount + ' mL in ' + seconds + ' seconds.'
    if (amount !== 200) {
      misses++
      tries++
      log.push(feedback + (amount < 200 ? ' Too little.' : ' Too much.'))
      continue
    }
    if (demo) guided++
    else independent++
    round++
    sample = tries = 0
    log.push(
      feedback +
        (round === 2 && site !== 'steady'
          ? site === 'slow'
            ? ' The water level dropped.'
            : ' Ania handed me another jug.'
          : round < 3
            ? ' I reset the jug.'
            : ''),
    )
  }
  throw Error('Invalid practice path')
}

export const setups = { small: 'Two trays', large: 'Ten trays', fault: 'Ten trays by the gate' }
export function automate(site: keyof typeof setups, path: string[]) {
  const manual = site === 'small' ? 15 : 45
  let week = 1,
    installed = false,
    broken = false,
    known = false,
    minutes = 0,
    cash = 0,
    missed = 0
  const log = ['Six weeks to go. I can keep carrying water or set up the timer.']
  for (let i = 0; i <= path.length; i++) {
    const done = week > 6
    const { offer, take, actions } = menu(120)
    if (!done) {
      if (!installed) offer('install', 'Install the timer · 120 zł', 100)
      if (known) offer('repair', 'Replace the failed part · 20 zł', 30)
      if (installed && !known) {
        offer('auto', 'Trust the timer this week', 2)
        offer('check', 'Check delivery · add a hand round if dry', 8)
      }
      offer('hand', 'Water by hand this week', manual)
    }
    const saved = (week - 1) * manual - minutes
    if (i === path.length)
      return {
        actions,
        log,
        minutes,
        cash,
        missed,
        saved,
        left: 0,
        status: done
          ? 'Six weeks · Looking back'
          : 'Week ' + week + '/6 · ' + minutes + ' min spent · ' + cash + ' zł',
        title: done
          ? 'Did the timer pay back my time?'
          : known
            ? 'Repair or carry water?'
            : installed
              ? 'Check the trays or trust the timer?'
              : 'Is setup worth the time?',
        facts: done
          ? []
          : [
              'By hand · ' + manual + ' min/week · ' + manual * (7 - week) + ' min remaining',
              ...(installed
                ? ['Timer · 2 min/week or 8 min with a check' + (known ? ' · Fault found' : '')]
                : []),
            ],
        summary: done
          ? [
              'By hand · ' +
                manual * 6 +
                ' min. My plan · ' +
                minutes +
                ' min and ' +
                cash +
                ' zł.',
              (saved < 0 ? -saved + ' extra minutes.' : saved + ' minutes saved.') +
                ' Missed deliveries · ' +
                missed +
                '.',
              missed
                ? 'Some time went unused because a tray went dry.'
                : 'Every tray received water.',
              broken
                ? 'The timer still needs repair.'
                : installed
                  ? 'The timer is ready for another week.'
                  : 'I finished without a timer.',
            ]
          : [],
      }
    const id = path[i]
    minutes += take(id)
    if (id === 'install') {
      installed = true
      cash += 120
      log.push('Setup took 100 minutes. I still need to cover this week.')
      continue
    }
    if (id === 'repair') {
      known = broken = false
      cash += 20
      log.push('The timer works again. This week still needs water.')
      continue
    }
    if (site === 'fault' && week === 3 && installed) broken = true
    let line = ''
    if (id === 'hand') line = 'I carried the water myself.'
    else if (broken) {
      known = true
      if (id === 'check') {
        minutes += manual
        line = 'One tray was dry. I spent another ' + manual + ' minutes watering by hand.'
      } else {
        missed++
        line = 'The timer ran. At the end of the week I found a dry tray.'
      }
    } else line = id === 'check' ? 'I saw water reach every tray.' : 'I left the timer running.'
    log.push('Week ' + week + ' · ' + line)
    week++
  }
  throw Error('Invalid automation path')
}
