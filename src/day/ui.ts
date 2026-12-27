import {
  act,
  begin,
  clock,
  days,
  available,
  outlook,
  preview,
  primary,
  labels,
  options,
  priorities,
  retrospective,
  run,
  starts,
  when,
  type Start,
  type State,
  type Action,
} from './model.ts'

const menu = document.querySelector('select')!
const main = document.querySelector('main')!
const status = document.querySelector('#status')!
type Weekend = { state: State; notes: Record<number, string> }
const sessions = new Map<Start, Weekend>()
let weekend: Weekend
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const e = document.createElement(tag)
  e.textContent = text
  e.className = cls
  parent.append(e)
  return e
}
function save() {
  const { state, notes } = weekend
  sessions.set(state.start, weekend)
  try {
    localStorage.setItem('weekend-v1-' + state.start, JSON.stringify({ path: state.path, notes }))
    localStorage.setItem('weekend-start', state.start)
    status.textContent = 'Saved in this browser'
  } catch {
    status.textContent = 'This session only'
  }
}
function open(start: Start) {
  menu.value = start
  weekend = sessions.get(start) ?? { state: begin(start), notes: {} }
  if (!sessions.has(start)) {
    try {
      const data = JSON.parse(localStorage.getItem('weekend-v1-' + start) ?? 'null')
      if (data) weekend = { state: run(start, data.path), notes: data.notes }
    } catch {
      status.textContent = 'Save unavailable'
    }
  }
  save()
  render()
}
function choose(id: Action) {
  weekend.state = act(weekend.state, id)
  save()
  render()
}
function diary(parent: Element, p: State, day: number) {
  for (const entry of p.entries.filter((e) => e.day === day)) {
    add(parent, 'small', clock(entry.time))
    add(parent, 'p', entry.text)
  }
}
function render() {
  const { state: p, notes } = weekend
  const start = starts[p.start]
  main.replaceChildren()
  document.querySelector('#date')!.textContent = days[p.day - 1] + ' · ' + clock(p.time)
  document.querySelector('#focus')!.textContent = p.finished
    ? 'Sunday evening · Looking back'
    : p.focus
      ? 'My priority · ' + priorities[p.focus]
      : 'What needs doing today?'
  if (!p.finished) {
    const latest = add(main, 'aside')
    latest.id = 'latest'
    latest.setAttribute('aria-live', 'polite')
    add(latest, 'p', p.entries.at(-1)!.text)
    for (const line of outlook(p)) add(latest, 'strong', line)
  }
  if (p.finished) {
    add(main, 'h3', 'What came of the weekend')
    for (const line of retrospective(p)) add(main, 'p', line)
    const keys = Object.keys(starts) as Start[]
    const next = keys[(keys.indexOf(p.start) + 1) % keys.length]
    add(main, 'button', 'Open another weekend · ' + starts[next].name, 'primary').onclick = () =>
      open(next)
  } else {
    if (p.deferred.length)
      add(main, 'small', 'Set aside today · ' + p.deferred.map((id) => priorities[id]).join(', '))
    add(
      main,
      'small',
      'Day ends at 20:00' + (p.fatigue >= 5 ? ' · Fatigue adds 50% to work time' : ''),
    )
    const choices = available(p)
    const allowed = options(p)
    function list(section: Element, items: Action[]) {
      for (const id of items) {
        const title = id === 'research' && p.reads ? 'Read another garden plan' : labels[id]
        const button = add(section, 'button', title)
        button.disabled = !allowed.includes(id)
        add(button, 'small', preview(p, id))
        button.onclick = () => choose(id)
      }
    }
    const grid = add(main, 'div', '', 'grid')
    const left = add(grid, 'section'),
      right = add(grid, 'section')
    const groups: { title: string; ids: Action[] }[] = []
    function group(section: Element, title: string, items: Action[]) {
      const ids = items.filter((id) => choices.includes(id))
      const visible = ids.filter((id) => primary(p, id))
      if (visible.length) {
        add(section, 'h2', title)
        list(section, visible)
      }
      const other = ids.filter((id) => !primary(p, id))
      if (other.length) groups.push({ title, ids: other })
    }
    group(left, p.focus ? 'Reconsider' : 'One priority', [
      'question',
      'defer',
      'reopen',
      'focusGarden',
      'focusLoan',
      'focusBoxes',
      'focusRest',
    ])
    group(left, 'Find out', ['ask', 'forecast', 'walk'])
    group(right, 'Work', ['return', 'pickup', 'shelter', 'replace', 'trial', 'research', 'build'])
    group(right, 'Time off', ['lunch', 'novel', 'call', 'film'])
    if (groups.length) {
      const more = add(main, 'details')
      add(more, 'summary', 'Other choices · priorities, work and rest')
      for (const group of groups) {
        add(more, 'h2', group.title)
        list(more, group.ids)
      }
    }
    const end = add(
      main,
      'button',
      p.day === 3 ? 'Close the weekend →' : labels.close + ' →',
      'primary',
    )
    const warning = preview(p, 'close')
    if (warning) add(end, 'small', warning)
    end.onclick = () => choose('close')
  }
  const label = add(main, 'label')
  add(label, 'h2', 'My note · ' + days[p.day - 1])
  const note = add(label, 'textarea')
  note.rows = 2
  note.placeholder = 'What can wait?'
  note.value = notes[p.day] ?? ''
  note.oninput = () => {
    notes[p.day] = note.value
    save()
  }
  for (let d = p.day; d >= 1; d--) {
    const earlier = add(main, 'details')
    add(earlier, 'summary', days[d - 1] + ' · Diary')
    diary(earlier, p, d)
    if (d !== p.day && notes[d]) add(earlier, 'p', notes[d], 'entry')
  }
  const inspect = add(main, 'details')
  add(inspect, 'summary', 'Inspect assumptions · includes spoilers')
  add(
    inspect,
    'p',
    'Ania needs the wheelbarrow ' +
      (start.due === null ? 'next week' : when(start.due)) +
      '. ' +
      (start.rain === null ? 'No rain this weekend.' : 'Rain arrives ' + when(start.rain) + '.') +
      ' Finishing exactly on time counts.',
  )
  add(
    inspect,
    'p',
    'Fatigue ' +
      p.fatigue +
      '/10. At 5 or more, errands, research and garden work take 50% longer. Choosing a priority saves 10 minutes on related work. Switching away adds 15. A night removes four points. These are invented rules for this exercise.',
  )
  add(
    inspect,
    'p',
    'The clock runs from 09:00 to 20:00. Background meals and ordinary chores are abstracted. Activities finish without interruption, even if a deadline passes. There is no productivity score.',
  )
  scrollTo(0, 0)
}
for (const [id, data] of Object.entries(starts)) add(menu, 'option', data.name).value = id
menu.onchange = () => open(menu.value as Start)
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (!confirm('Clear this weekend’s decisions and notes?')) return
  const start = weekend.state.start
  weekend = { state: begin(start), notes: {} }
  save()
  render()
}
let initial: Start = 'rush'
try {
  const last = localStorage.getItem('weekend-start')
  if (last && Object.hasOwn(starts, last)) initial = last as Start
} catch {}
open(initial)
