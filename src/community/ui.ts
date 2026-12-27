import {
  act,
  actions,
  begin,
  cost,
  days,
  options,
  report,
  run,
  starts,
  type Action,
  type State,
  type Scenario,
} from './model.ts'
const menu = document.querySelector('select')!
const main = document.querySelector('main')!
const status = document.querySelector('#status')!
type Journal = { state: State; notes: Record<number, string> }
const sessions = new Map<Scenario, Journal>()
let community: Journal
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const e = document.createElement(tag)
  e.textContent = text
  e.className = cls
  parent.append(e)
  return e
}
function save() {
  const { state, notes } = community
  sessions.set(state.scenario, community)
  try {
    localStorage.setItem(
      'community-v1-' + state.scenario,
      JSON.stringify({ path: state.path, notes }),
    )
    localStorage.setItem('community-start', state.scenario)
    status.textContent = 'Saved in this browser'
  } catch {
    status.textContent = 'This session only'
  }
}
function open(start: Scenario) {
  menu.value = start
  community = sessions.get(start) ?? { state: begin(start), notes: {} }
  if (!sessions.has(start)) {
    try {
      const data = JSON.parse(localStorage.getItem('community-v1-' + start) ?? 'null')
      if (data) community = { state: run(start, data.path), notes: data.notes }
    } catch {
      status.textContent = 'Save unavailable'
    }
  }
  save()
  render()
}
function choose(id: Action) {
  community.state = act(community.state, id)
  save()
  render()
}
function render() {
  const { state: p, notes } = community
  main.replaceChildren()
  document.querySelector('#date')!.textContent =
    days[p.day - 1] + ' · ' + (p.done ? 'Looking back' : p.time + ' minutes left')
  document.querySelector('#focus')!.textContent =
    p.spent + ' zł spent · Rack ' + (p.rack ? 'repaired' : 'unfinished')
  const recent = add(main, 'aside')
  recent.id = 'latest'
  recent.setAttribute('aria-live', 'polite')
  const entries = p.entries.filter((e) => e.day === p.day)
  for (const entry of entries) add(recent, 'p', entry.text)
  if (!entries.length)
    add(
      recent,
      'p',
      p.rack
        ? 'I passed the rack on my way in. I like seeing something I fixed myself.'
        : 'The loose rack caught my eye again. Do I have time for it today?',
    )
  recent.scrollTop = recent.scrollHeight
  if (p.done) {
    add(main, 'h3', 'What we can do next time')
    for (const text of report(p)) add(main, 'p', text)
    const ids = Object.keys(starts) as Scenario[]
    const next = ids[(ids.indexOf(p.scenario) + 1) % ids.length]
    add(main, 'button', 'Open ' + starts[next].name + ' →', 'primary').onclick = () => open(next)
  } else {
    const calendar = add(main, 'div')
    if (p.tool === 'borrowed')
      add(
        calendar,
        'small',
        'Ania · Drill ' + (p.late ? 'overdue' : 'due ' + days[p.due - 1]) + ' · 35 min',
      )
    if (p.appointment)
      add(
        calendar,
        'small',
        'Marek · ' + days[p.appointment - 1] + ' · ' + cost(p, 'teach') + ' min to teach',
      )
    if (p.tool === 'borrowed' && p.appointment === p.due && p.due >= p.day) {
      const margin = (p.day === p.due ? p.time : 90) - cost(p, 'teach') - 35
      add(
        calendar,
        'small',
        margin < 0
          ? 'I’m short by ' + -margin + ' minutes if I teach the whole lesson.'
          : 'Both fit with ' + margin + ' minutes to spare.',
      )
    }
    if (p.delivery)
      add(
        calendar,
        'small',
        'Sunday · ' +
          {
            neighbor: 'Shared delivery',
            cart: 'Cart with Ania',
            paid: 'Shop delivery',
            carried: 'Carried home',
          }[p.delivery],
      )
    const choices = options(p)
    const grid = add(main, 'div', '', 'grid')
    const left = add(grid, 'section'),
      right = add(grid, 'section')
    function group(section: Element, title: string, ids: Action[]) {
      const visible = ids.filter((id) => choices.includes(id))
      if (!visible.length) return
      add(section, 'h2', title)
      for (const id of visible) {
        const b = add(section, 'button', actions[id][0])
        add(b, 'small', cost(p, id) + ' min')
        b.onclick = () => choose(id)
      }
    }
    group(left, 'The rack and the drill', [
      'borrow',
      'rent',
      'fix',
      'return',
      'extend',
      'apologise',
    ])
    group(left, 'Sunday’s apples', ['request', 'help', 'paid', 'carry'])
    group(right, 'A call for Marek', ['promise', 'move', 'prepare', 'teach', 'setup', 'retry'])
    group(right, 'Time off', ['tea', 'novel'])
    add(
      right,
      'button',
      p.day === 7 ? 'Close the week →' : 'Leave the evening free →',
      'primary',
    ).onclick = () => choose('end')
    add(right, 'small', 'Each day has 90 free minutes. Choices disappear when they no longer fit.')
  }
  const label = add(main, 'label')
  add(label, 'h2', 'My note · ' + days[p.day - 1])
  const text = add(label, 'textarea')
  text.rows = 2
  text.value = notes[p.day] ?? ''
  text.placeholder = 'What have we actually agreed to?'
  text.oninput = () => {
    notes[p.day] = text.value
    save()
  }
  const log = add(main, 'details')
  add(log, 'summary', 'Diary · all agreements and visits')
  for (let i = 1; i <= p.day; i++) {
    add(log, 'h2', days[i - 1])
    for (const e of p.entries.filter((e) => e.day === i)) add(log, 'p', e.text)
    if (notes[i]) add(log, 'p', notes[i], 'entry')
  }
  const inspect = add(main, 'details')
  add(inspect, 'summary', 'Inspect assumptions · spoilers')
  const site = starts[p.scenario]
  add(
    inspect,
    'p',
    'Ania ' +
      (site.extension ? 'can' : 'cannot') +
      ' extend the loan and ' +
      (site.saturday ? 'is available' : 'is away') +
      ' for the weekend handover. Marek ' +
      (site.reschedule ? 'can' : 'cannot') +
      ' meet on Thursday.',
  )
  add(
    inspect,
    'p',
    'An unresolved late return affects the next loan. Teaching unlocks independent calls. Two days without a visit prompt a lonely diary entry. These are fictional responses, not predictions about real people. AI advice is scripted.',
  )
  scrollTo(0, 0)
}
for (const [id, s] of Object.entries(starts)) add(menu, 'option', s.name).value = id
menu.onchange = () => open(menu.value as Scenario)
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (!confirm('Reset this week and its notes?')) return
  const scenario = community.state.scenario
  community = { state: begin(scenario), notes: {} }
  save()
  render()
}
let initial: Scenario = 'open'
try {
  const id = localStorage.getItem('community-start')
  if (id && Object.hasOwn(starts, id)) initial = id as Scenario
} catch {}
open(initial)
