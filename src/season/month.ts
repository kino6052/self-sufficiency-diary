import { menu } from '../study/model.ts'
export const homes = { plain: 'A quiet move', tight: 'Limited savings', wet: 'The low garden' }
function date(day: number) {
  return day <= 14 ? day + 16 + ' Apr' : day - 14 + ' May'
}
export function month(home: keyof typeof homes, path: string[]) {
  let day = 1,
    cash = home === 'tight' ? 100 : 240,
    low = cash,
    rest = 0,
    emergencies = 0,
    payday = 0,
    visits = 0
  let supplies = false,
    checked = false,
    observed = false,
    planted = false,
    rework = false,
    studied = false
  const log = ['17 Apr · I have one free evening at a time. The first week’s groceries are here.']
  function spend(cost: number) {
    cash -= cost
    low = Math.min(low, cash)
    if (cash < 0) log.push(date(day) + ' · Cash shortfall of ' + -cash + ' zł. I used credit.')
  }
  function finish(free: boolean) {
    if (free) rest++
    if (day === payday) {
      cash += 90
      log.push(date(day) + ' · The client paid 90 zł.')
    }
    if (day === 12) {
      log.push(date(day) + ' · The 140 zł house bill came out.')
      spend(140)
    }
    if (day % 7 === 0) {
      if (!supplies) {
        emergencies++
        log.push(date(day) + ' · An unplanned delivery cost 55 zł. The cupboard is full again.')
        spend(55)
      } else log.push(date(day) + ' · The next week’s groceries are ready.')
      supplies = false
    }
    day++
    if (day === 6)
      log.push(date(day) + ' · Rain all night. I can finally see where water collects.')
    if (day === 15) log.push(date(day) + ' · The garden trial can start. I’m still deciding.')
  }
  for (let i = 0; i <= path.length; i++) {
    const done = day > 30
    const { offer, take, actions } = menu(90)
    const facts: string[] = []
    const due = Math.ceil(day / 7) * 7
    const stop = [6, 12, 15, 30, due, payday].filter((d) => d > day).sort((a, b) => a - b)[0]
    if (!done) {
      if (due <= 28)
        facts.push(
          supplies ? 'Groceries ready' : 'Groceries by ' + date(due) + ' · delivery costs 55 zł',
        )
      if (day <= 12)
        facts.push(checked ? 'House bill · 140 zł on ' + date(12) : 'One unopened bill')
      if (day <= payday) facts.push('90 zł due ' + date(payday))
      if (observed)
        facts.push(
          home === 'wet' ? 'Low patch stays wet · higher patch available' : 'Both plots drained',
        )
      if (!checked && day < 12) offer('bill', 'Check the bill', 10)
      if (!supplies && due <= 28) offer('shop', 'Shop for the coming week · 40 zł', 60)
      if (!payday && day <= 25) offer('work', 'Translate a page · 90 zł in five days', 90)
      if (!observed && day >= 6 && !planted) offer('look', 'Check both plots after rain', 30)
      if (!studied && !planted) offer('study', 'Watch a garden lesson and save a checklist', 45)
      if (day >= 15 && !planted) {
        offer('plant', 'Start a trial by the house · 12 zł', studied ? 45 : 75)
        if (observed) offer('ridge', 'Start on higher ground · 12 zł', studied ? 60 : 90)
      }
      if (rework) offer('move', 'Move the trial uphill · 12 zł', 90)
      if (day % 7 === 6) offer('visit', 'Spend the evening with Ania', 90)
      offer('next', 'Take tonight off')
      if (stop > day + 1 && day !== due && day !== 12 && day !== payday)
        offer('pause', 'Rest until ' + date(stop))
    }
    if (i === path.length)
      return {
        day,
        cash,
        low,
        rest,
        emergencies,
        planted,
        rework,
        actions,
        log,
        facts,
        left: done ? 0 : 90,
        title: done
          ? 'What did I learn this month?'
          : day === due && !supplies
            ? 'Shop tonight or pay for delivery?'
            : 'What deserves this evening?',
        status:
          (done ? '16 May · Month complete' : date(day) + ' · Day ' + day + '/30') +
          ' · ' +
          cash +
          ' zł',
        summary: done
          ? [
              rest +
                ' evenings off · ' +
                visits +
                ' with Ania · ' +
                emergencies +
                ' unplanned deliveries.',
              'Lowest balance · ' +
                low +
                ' zł. ' +
                (low < 0 ? 'I needed credit.' : 'I stayed within my savings.'),
              rework
                ? 'The wet trial needs moving.'
                : planted
                  ? 'The trial is in place. Harvest is still uncertain.'
                  : observed
                    ? 'I mapped the plots and left planting for later.'
                    : 'I left planting open. I still need to check drainage.',
            ]
          : [],
      }
    const id = path[i]
    take(id)
    const note = (line: string) => log.push(date(day) + ' · ' + line)
    switch (id) {
      case 'bill':
        checked = true
        note('I wrote the bill date on the fridge.')
        break
      case 'shop':
        supplies = true
        note('The coming week is covered.')
        spend(40)
        break
      case 'work':
        payday = day + 5
        note('I sent the translation. The money hasn’t arrived yet.')
        break
      case 'look':
        observed = true
        note(
          home === 'wet'
            ? 'Water is standing beside the house. The higher plot drained.'
            : 'Neither plot has standing water.',
        )
        break
      case 'study':
        studied = true
        note('I saved a checklist. It will save 30 minutes on planting day.')
        break
      case 'plant':
      case 'ridge':
        planted = true
        rework = home === 'wet' && id === 'plant'
        note(rework ? 'The low patch failed. I can try again uphill.' : 'The trial is in place.')
        spend(12)
        break
      case 'move':
        rework = false
        note('I started over on higher ground.')
        spend(12)
        break
      case 'visit':
        visits++
        note('Ania brought a film. I laughed until my sides hurt.')
        break
      case 'next':
        note('I put the list away and read my novel.')
        break
      case 'pause':
        note('I left the evenings free until ' + date(stop) + '.')
        while (day < stop) finish(true)
        continue
    }
    finish(id === 'next')
  }
  throw Error('Invalid month')
}
