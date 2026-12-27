import {
  act,
  begin,
  clock,
  days,
  duration,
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
      : 'I haven’t picked a priority yet.'
  const latest = add(main, 'aside')
  latest.id = 'latest'
  latest.setAttribute('aria-live', 'polite')
  diary(latest, p, p.day)
  latest.scrollTop = latest.scrollHeight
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
    if (p.fatigue >= 5)
      add(
        main,
        'p',
        p.fatigue >= 8
          ? 'I’ve read the same sentence three times. Everything is taking longer.'
          : 'I keep losing my train of thought. I need a little longer for things today.',
        'thought',
      )
    const grid = add(main, 'div', '', 'grid')
    const left = add(grid, 'section'),
      right = add(grid, 'section')
    const available = options(p)
    function group(section: Element, title: string, items: Action[]) {
      const visible = items.filter((id) => available.includes(id))
      if (!visible.length) return
      add(section, 'h2', title)
      for (const id of visible) {
        const text = id === 'research' && p.reads ? 'Read another garden plan' : labels[id]
        const button = add(section, 'button', text)
        add(button, 'small', duration(p, id) + ' min')
        button.onclick = () => choose(id)
      }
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
    group(right, 'Do something', [
      'return',
      'pickup',
      'shelter',
      'replace',
      'trial',
      'research',
      'build',
    ])
    group(right, 'Take time', ['lunch', 'novel', 'call', 'film'])
    add(
      right,
      'button',
      p.day === 3 ? 'Close the weekend →' : labels.close + ' →',
      'primary',
    ).onclick = () => choose('close')
    add(right, 'small', 'The day ends at 20:00. Choices that no longer fit disappear.')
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
  for (let d = p.day - 1; d >= 1; d--) {
    const earlier = add(main, 'details')
    add(earlier, 'summary', days[d - 1] + ' · Diary')
    diary(earlier, p, d)
    if (notes[d]) add(earlier, 'p', notes[d], 'entry')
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
