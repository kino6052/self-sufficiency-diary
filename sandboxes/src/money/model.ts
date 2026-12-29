export const scenarios = {
  steady: { name: 'First autumn', savings: 1350, delay: 1, repair: 6, utilities: 260 },
  slow: { name: 'Late invoices', savings: 720, delay: 3, repair: 5, utilities: 260 },
  lean: { name: 'Thin savings', savings: 500, delay: 2, repair: 4, utilities: 340 },
}
export type Scenario = keyof typeof scenarios
export const actions = {
  inspect: ['Review the appliance records', 1],
  part: ['Order a matching seal · 90 zł', 7],
  swap: ['Accept Ania’s spare seal', 2],
  contract: ['Translate a manual · invoice 480 zł', 12],
  lesson: ['Tutor online · paid 180 zł today', 6],
  store: ['Pick and store orchard fruit', 7],
  rest: ['Spend an evening with friends', 4],
  end: ['Close the week', 0],
} as const
export type Action = keyof typeof actions
export type State = {
  scenario: Scenario
  week: number
  hours: number
  cash: number
  debt: number
  pending: { week: number; amount: number }[]
  known: boolean
  fixed?: 'part' | 'swap' | 'service'
  owed: number
  fruit: number
  fatigue: number
  paidHours: number
  communityHours: number
  freeHours: number
  saved: number
  arrearsWeeks: number
  path: Action[]
  today: Action[]
  entries: { week: number; text: string }[]
  ledger: { week: number; label: string; amount: number }[]
  balances: number[]
  finished: boolean
}
export function begin(scenario: Scenario): State {
  const { savings, delay } = scenarios[scenario]
  return {
    scenario,
    week: 1,
    hours: 16,
    cash: savings,
    debt: 0,
    pending: [],
    known: false,
    owed: 0,
    fruit: 0,
    fatigue: 0,
    paidHours: 0,
    communityHours: 0,
    freeHours: 0,
    saved: 0,
    arrearsWeeks: 0,
    path: [],
    today: [],
    ledger: [],
    balances: [savings],
    finished: false,
    entries: [
      {
        week: 1,
        text:
          'I found ' +
          savings +
          ' zł in the account this morning. After chores I have sixteen hours a week to use as I like. The translation client pays ' +
          delay +
          (delay === 1 ? ' week' : ' weeks') +
          ' after I send an invoice.',
      },
    ],
  }
}
export function options(s: State): Action[] {
  if (s.finished) return []
  const jobs: Action[] = ['lesson', 'contract', 'rest']
  if (!s.known && !s.fixed) jobs.push('inspect')
  if (s.known && !s.fixed) {
    if (s.cash >= 90) jobs.push('part')
    jobs.push('swap')
  }
  if (s.week >= 2 && s.week <= 6 && s.fruit <= 4) jobs.push('store')
  jobs.push('end')
  return jobs.filter((id) => !s.today.includes(id) && actions[id][1] <= s.hours)
}
function expenses(s: State, week: number, fruit: number, actual: boolean) {
  const site = scenarios[s.scenario]
  const food = 110 - (fruit > 0 ? 30 : 0)
  const utilities = week % 4 === 0 ? site.utilities : 0
  const repair = (actual || s.known) && !s.fixed && week === site.repair ? 320 : 0
  return { food, utilities, repair, other: 50, total: food + utilities + repair + 50 }
}
export function bill(s: State) {
  return expenses(s, s.week, s.fruit, false)
}
export function forecast(s: State) {
  const rows = []
  let net = s.cash - s.debt
  for (let week = s.week; week <= 12 && !s.finished; week++) {
    const costs = expenses(s, week, s.fruit - (week - s.week), false)
    const incoming = s.pending.filter((p) => p.week === week).reduce((n, p) => n + p.amount, 0)
    net += incoming - costs.total
    rows.push({ ...costs, week, incoming, net })
  }
  return rows
}
export function act(s: State, id: Action): State {
  if (!options(s).includes(id)) throw Error('Unavailable choice')
  const n: State = {
    ...s,
    path: [...s.path, id],
    today: [...s.today, id],
    hours: s.hours - actions[id][1],
    entries: [...s.entries],
    pending: [...s.pending],
    ledger: [...s.ledger],
    balances: [...s.balances],
  }
  const site = scenarios[s.scenario]
  const note = (text: string) => n.entries.push({ week: n.week, text })
  function post(label: string, amount: number) {
    const net = n.cash - n.debt + amount
    n.cash = Math.max(0, net)
    n.debt = Math.max(0, -net)
    n.ledger.push({ week: n.week, label, amount })
  }
  switch (id) {
    case 'inspect':
      n.known = true
      note(
        'The previous owner marked the freezer seal for replacement by week ' +
          site.repair +
          '. The standing service booking costs 320 zł. I can cancel by fitting a matching seal or taking Ania’s spare. She wants six hours of computer help next week.',
      )
      break
    case 'part':
      post('Freezer seal', -90)
      n.fixed = 'part'
      note(
        'The new seal fits. Seven hours went into finding the right part and getting it in. I cancelled the service visit.',
      )
      break
    case 'swap':
      n.fixed = 'swap'
      n.owed = 6
      note(
        'Ania brought a spare seal. I promised her six hours next week to set up her computer. I crossed the service booking off the calendar.',
      )
      break
    case 'contract': {
      const week = s.week + site.delay
      n.pending.push({ week, amount: 480 })
      n.paidHours += 12
      note(
        'Twelve hours at the laptop. The client confirmed 480 zł for week ' +
          week +
          '. ' +
          (week > 12
            ? 'That falls after this autumn’s accounts close.'
            : 'My bank balance hasn’t moved.'),
      )
      break
    }
    case 'lesson':
      post('Tutoring', 180)
      n.paidHours += 6
      note(
        s.debt
          ? 'The tutoring payment came in. ' +
              Math.min(s.debt, 180) +
              ' zł went straight to overdue bills.'
          : 'I taught two long sessions online. The 180 zł is already in my account.',
      )
      break
    case 'store':
      n.fruit += 4
      note(
        'I filled four spaces in the fruit store. Enough to leave 30 zł of shopping off each of four weekly lists, starting now.',
      )
      break
    case 'rest':
      n.freeHours += 4
      note(
        'I put the accounts away. We made soup and played cards until the last bus. I’d missed this.',
      )
      break
    case 'end': {
      const costs = expenses(s, s.week, s.fruit, true)
      if (costs.repair) {
        n.fixed = 'service'
        note(
          (s.known
            ? 'The planned visit went ahead.'
            : 'A service van at the gate. I’d missed the freezer booking in the old paperwork.') +
            ' The new seal and visit cost 320 zł.',
        )
        post('Booked freezer service', -320)
      }
      post('Groceries', -costs.food)
      post('Regular expenses', -costs.other)
      if (costs.utilities) post('Utilities', -costs.utilities)
      if (n.fruit) {
        n.fruit--
        n.saved += 30
      }
      n.freeHours += s.hours
      n.fatigue = Math.max(
        0,
        Math.min(2, s.fatigue + (s.today.includes('rest') || s.hours >= 4 ? -1 : 1)),
      )
      if (n.debt) n.arrearsWeeks++
      n.balances.push(n.cash - n.debt)
      note(
        'Sunday. Expenses came to ' +
          costs.total +
          ' zł.' +
          (n.debt
            ? ' I carried ' + n.debt + ' zł of unpaid bills forward.'
            : ' I closed the week with ' + n.cash + ' zł.') +
          (s.hours ? ' I left ' + s.hours + ' hours unplanned.' : ''),
      )
      if (s.week === 12) {
        n.finished = true
        break
      }
      n.week++
      n.today = []
      n.hours = 16 - 2 * n.fatigue - n.owed
      if (n.owed) {
        n.communityHours += n.owed
        note('I spent the promised six hours at Ania’s. She can make video calls on her own now.')
        n.owed = 0
      }
      for (const invoice of n.pending.filter((p) => p.week === n.week)) {
        post('Translation paid', invoice.amount)
        note(
          'The ' +
            invoice.amount +
            ' zł translation payment arrived.' +
            (s.debt ? ' It went toward overdue bills first.' : ''),
        )
      }
      n.pending = n.pending.filter((p) => p.week > n.week)
      if (n.week === site.repair && !n.fixed && !n.known) {
        n.known = true
        note(
          'A reminder arrived. The freezer seal needs replacing this week. Service is 320 zł unless I source the part or trade six hours next week for Ania’s spare.',
        )
      }
      if (n.week === 2) note('The orchard fruit is ready. I have through week six to gather it.')
      if (n.week === 7) note('The picking season is over.')
      if (n.fatigue)
        note(
          'I’m still tired from the last few weeks. I’ve set aside ' +
            n.fatigue * 2 +
            ' hours to recover.',
        )
      if (n.debt) note('It’s uncomfortable opening the bank app. How much can I get paid today?')
      else if (n.cash < bill(n).total)
        note(
          'There’s less in the account than I need for Sunday. I’ll check when my invoices clear.',
        )
      break
    }
  }
  return n
}
export function run(scenario: Scenario, path: Action[]) {
  return path.reduce(act, begin(scenario))
}

export function accounts(s: State) {
  let spent = 0,
    collected = 0
  for (const entry of s.ledger) {
    if (entry.amount < 0) spent -= entry.amount
    else collected += entry.amount
  }
  const unpaid = s.pending.reduce((total, item) => total + item.amount, 0)
  return { spent, collected, unpaid, draw: spent - collected }
}
