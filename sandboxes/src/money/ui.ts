import {
  accounts,
  act,
  actions,
  begin,
  bill,
  forecast,
  options,
  run,
  scenarios,
  type Scenario,
  type State,
  type Action,
} from './model.ts'
import { chart } from './chart.ts'
const main = document.querySelector('main')!
const status = document.querySelector('#status')!
const menu = document.querySelector('select')!
type Journal = { state: State; notes: Record<number, string> }
const journals = new Map<Scenario, Journal>()
let journal: Journal
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const el = document.createElement(tag)
  el.textContent = text
  el.className = cls
  parent.append(el)
  return el
}
function persist() {
  const { state, notes } = journal
  journals.set(state.scenario, journal)
  try {
    localStorage.setItem(
      'sundays-v1-' + state.scenario,
      JSON.stringify({ path: state.path, notes }),
    )
    localStorage.setItem('sundays-active', state.scenario)
    status.textContent = 'Saved in this browser'
  } catch {
    status.textContent = 'This session only'
  }
}
function open(id: Scenario) {
  menu.value = id
  journal = journals.get(id) ?? { state: begin(id), notes: {} }
  if (!journals.has(id)) {
    try {
      const data = JSON.parse(localStorage.getItem('sundays-v1-' + id) ?? 'null')
      if (data) journal = { state: run(id, data.path), notes: data.notes }
    } catch {
      status.textContent = 'Save unavailable'
    }
  }
  persist()
  render()
}
function details(parent: Element, title: string) {
  const box = add(parent, 'details')
  add(box, 'summary', title)
  return box
}
function row(table: Element, values: (string | number)[], head = false) {
  const tr = add(table, 'tr')
  for (const v of values)
    add(tr, head ? 'th' : 'td', String(v), typeof v === 'number' && v < 0 ? 'warn' : '')
}
function outlook(s: State) {
  const gap = forecast(s).find((r) => r.net < 0)
  return gap
    ? 'First projected shortfall · week ' + gap.week + ' (−' + -gap.net + ' zł)'
    : 'Known bills covered through week 12'
}
function render() {
  main.replaceChildren()
  const { state: s, notes } = journal
  const totals = accounts(s)
  const plan = forecast(s)
  const costs = bill(s)
  const setup = scenarios[s.scenario]
  const available = options(s)
  add(
    main,
    'div',
    s.finished ? 'End of autumn' : 'Week ' + s.week + ' of 12 · ' + s.hours + ' hours available',
    'stats',
  )
  const grid = add(main, 'div', '', 'grid')
  const left = add(grid, 'section'),
    right = add(grid, 'section')
  const line = add(left, 'div', '', 'balance')
  for (const [label, n] of [
    ['Cash', s.cash],
    ['Invoiced', totals.unpaid],
    ['Overdue', s.debt],
  ] as const) {
    const item = add(line, 'div')
    add(item, 'small', label)
    add(item, 'strong', n + ' zł', label === 'Overdue' && n ? 'warn' : '')
  }
  if (!s.finished) add(left, 'b', outlook(s))
  left.insertAdjacentHTML('beforeend', chart(s))
  add(
    left,
    'small',
    s.finished
      ? 'Sunday balances after unpaid bills · zł'
      : 'Sunday balances · zł. Dashes assume only known bills and confirmed payments. No new work.',
  )
  if (s.week > 1 && !s.finished)
    add(left, 'small', 'Last Sunday · ' + s.balances.at(-1) + ' zł after bills')
  const entry = add(left, 'aside')
  entry.setAttribute('aria-live', 'polite')
  for (const e of s.entries.filter((e) => e.week === s.week)) add(entry, 'p', e.text)
  if (!entry.childElementCount)
    add(
      entry,
      'p',
      'I opened the notebook over breakfast. Last Sunday I had ' +
        s.cash +
        ' zł left. What do I want to keep time for?',
    )
  if (!s.finished) {
    const due = details(left, 'Due this Sunday · ' + costs.total + ' zł')
    const amounts = add(due, 'table')
    row(amounts, ['Groceries', costs.food])
    row(amounts, ['Other regular expenses', costs.other])
    if (costs.utilities) row(amounts, ['Utilities', costs.utilities])
    if (costs.repair) row(amounts, ['Freezer service', costs.repair])
    add(
      left,
      'small',
      'Fruit in store · ' +
        s.fruit +
        ' weeks. Utilities · ' +
        setup.utilities +
        ' zł every fourth week.',
    )
    if (s.owed) add(left, 'small', s.owed + ' hours promised to Ania next week.')
    for (const i of s.pending) add(left, 'small', i.amount + ' zł arriving week ' + i.week)
    function group(title: string, ids: Action[]) {
      const choices = ids.filter((id) => available.includes(id))
      if (!choices.length) return
      add(right, 'h2', title)
      for (const id of choices) {
        const [text, hours] = actions[id]
        const b = add(right, 'button', text, id === 'end' ? 'primary' : '')
        if (hours) add(b, 'small', hours + ' h')
        b.onclick = () => {
          journal.state = act(s, id)
          persist()
          render()
        }
      }
    }
    group('Earn', ['lesson', 'contract'])
    if (available.includes('contract'))
      add(right, 'small', 'Invoice would clear in week ' + (s.week + setup.delay) + '.')
    group('At home', ['inspect', 'part', 'swap', 'store', 'rest'])
    if (available.includes('swap'))
      add(
        right,
        'small',
        'Ania asks for six hours next week. Either seal cancels the service visit.',
      )
    if (available.includes('store')) add(right, 'small', 'Four weeks of fruit save 30 zł per week.')
    const eligible = available.filter((id) => id !== 'end' && id !== 'inspect')
    if (eligible.length) {
      const compare = details(right, 'Preview one choice')
      add(compare, 'small', 'Try a choice against known expenses. This leaves the diary unchanged.')
      for (const id of eligible) {
        const trial = act(s, id)
        const last = forecast(trial).at(-1)!
        add(compare, 'p', actions[id][0])
        add(
          compare,
          'small',
          outlook(trial) +
            '. Final balance ' +
            last.net +
            ' zł. ' +
            trial.hours +
            ' h left this week.',
        )
      }
    }
    group('Sunday · ' + costs.total + ' zł due', ['end'])
    add(
      right,
      'small',
      'Fewer than four unplanned hours without a social evening reduces next week’s available time.',
    )
  } else {
    add(right, 'h3', 'What it took')
    const table = add(right, 'table')
    row(table, ['Opening balance', setup.savings + ' zł'])
    row(table, ['Household costs', totals.spent + ' zł'])
    row(table, ['Earnings received', totals.collected + ' zł'])
    row(table, ['Closing cash less debt', s.cash - s.debt + ' zł'])
    row(table, ['Weeks ending in arrears', s.arrearsWeeks])
    row(table, ['Paid work', s.paidHours + ' h'])
    row(table, ['Time helping Ania', s.communityHours + ' h'])
    row(table, ['Unplanned and social time', s.freeHours + ' h'])
    row(table, ['Shopping avoided', s.saved + ' zł'])
    add(
      right,
      'p',
      totals.draw > 0
        ? 'My expenses exceeded the money I earned and collected by ' + totals.draw + ' zł.'
        : totals.draw < 0
          ? 'I collected ' + -totals.draw + ' zł more than I spent.'
          : 'I collected exactly as much as I spent.',
    )
    add(
      right,
      'p',
      s.fixed === 'swap'
        ? 'The spare seal cost me time with Ania. We can call each other now.'
        : s.fixed === 'part'
          ? 'I fitted the seal myself. That saved 230 zł against the booking.'
          : 'The booked freezer service used 320 zł.',
    )
    for (const i of s.pending)
      add(right, 'p', i.amount + ' zł is still outstanding until week ' + i.week + '.')
    const ids = Object.keys(scenarios) as Scenario[]
    const next = ids[(ids.indexOf(s.scenario) + 1) % ids.length]
    add(right, 'button', 'Open ' + scenarios[next].name + ' →', 'primary').onclick = () =>
      open(next)
  }
  const label = add(main, 'label')
  add(label, 'h2', 'My note · week ' + s.week)
  const note = add(label, 'textarea')
  note.rows = 2
  note.value = notes[s.week] ?? ''
  note.placeholder = 'Which expenses could I avoid next time?'
  note.oninput = () => {
    notes[s.week] = note.value
    persist()
  }
  if (!s.finished) {
    const future = details(main, 'Payment calendar · zł')
    const table = add(future, 'table')
    row(table, ['Week', 'In', 'Food', 'Other', 'Net left'], true)
    for (const r of plan) row(table, [r.week, r.incoming, r.food, r.total - r.food, r.net])
    add(
      future,
      'small',
      'Other includes regular expenses, utilities and any known service booking.',
    )
  }
  const book = details(main, 'Ledger · zł')
  const table = add(book, 'table')
  row(table, ['Week', 'Item', 'Change', 'Balance'], true)
  let balance = setup.savings
  row(table, ['Start', 'Savings', '', balance])
  for (const item of s.ledger) {
    balance += item.amount
    row(table, [item.week, item.label, item.amount, balance])
  }
  const diary = details(main, 'Diary · all weeks')
  for (let week = 1; week <= s.week; week++) {
    add(diary, 'h2', 'Week ' + week)
    for (const e of s.entries.filter((e) => e.week === week)) add(diary, 'p', e.text)
    if (notes[week]) add(diary, 'p', notes[week]).style.overflowWrap = 'anywhere'
  }
  const inspector = details(main, 'Inspect assumptions · spoilers')
  add(
    inspector,
    'p',
    'Fictional prices and hours. The freezer service is scheduled for week ' +
      setup.repair +
      '. Invoices clear at the start of their due week. New income covers unpaid bills first. Shortfalls carry forward without interest or interruption of supplies.',
  )
  add(
    inspector,
    'p',
    'Routine chores are outside the 16-hour budget. A crowded week adds two hours of recovery, up to four. A social evening or four spare hours removes two. The store holds eight weeks of fruit. Jobs are available once a week. Taxes and other emergencies are omitted.',
  )
  scrollTo(0, 0)
}
for (const [id, data] of Object.entries(scenarios)) add(menu, 'option', data.name).value = id
menu.onchange = () => open(menu.value as Scenario)
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (!confirm('Clear the accounts and notes for this autumn?')) return
  const scenario = journal.state.scenario
  journal = { state: begin(scenario), notes: {} }
  persist()
  render()
}
let initial: Scenario = 'steady'
try {
  const saved = localStorage.getItem('sundays-active')
  if (saved && Object.hasOwn(scenarios, saved)) initial = saved as Scenario
} catch {}
open(initial)
