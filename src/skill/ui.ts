import {
  act,
  begin,
  courses,
  labels,
  lesson,
  measure,
  minutes,
  options,
  run,
  stage,
  type Action,
  type Course,
  type State,
} from './model.ts'
import { sketch } from './drawing.ts'

const main = document.querySelector('main')!
const status = document.querySelector('#status')!
const menu = document.querySelector('select')!
type Session = { state: State; notes: string }
const sessions = new Map<Course, Session>()
let session: Session
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = cls
  parent.append(node)
  return node
}
function persist() {
  const { state, notes } = session
  sessions.set(state.course, session)
  try {
    localStorage.setItem('pegs-v1-' + state.course, JSON.stringify({ path: state.path, notes }))
    localStorage.setItem('pegs-site', state.course)
    status.textContent = 'Saved locally'
  } catch {
    status.textContent = 'This session only'
  }
}
function openSite(id: Course) {
  menu.value = id
  session = sessions.get(id) ?? { state: begin(id), notes: '' }
  if (!sessions.has(id)) {
    try {
      const old = JSON.parse(localStorage.getItem('pegs-v1-' + id) ?? 'null')
      if (old) session = { state: run(id, old.path), notes: old.notes }
    } catch {
      status.textContent = 'Save unavailable'
    }
  }
  persist()
  render()
  scrollTo(0, 0)
}
function choose(id: Action) {
  const before = session.state.round
  session.state = act(session.state, id)
  persist()
  render()
  if (session.state.round !== before) scrollTo(0, 0)
  else document.querySelector('aside')?.scrollIntoView({ block: 'nearest' })
}
function render() {
  const p = session.state
  const complete = p.round === 4
  const available = options(p)
  main.replaceChildren()
  add(
    main,
    'p',
    (complete ? 'Set complete' : 'Layout ' + (p.round + 1) + ' of 4') +
      ' · ' +
      p.elapsed +
      ' min · ' +
      stage(p),
    'stats',
  )
  const grid = add(main, 'div', '', 'grid')
  const left = add(grid, 'section')
  const right = add(grid, 'section')
  const m = measure(p)
  const goal = courses[p.course]
  add(left, 'b', 'Target · ' + goal.width + ' × ' + goal.depth + ' cm')
  left.insertAdjacentHTML('beforeend', sketch(p))
  if (p.widths) add(left, 'div', 'D–C ' + m.front + ' cm   ·   A–B ' + m.rear + ' cm', 'tape')
  if (p.diagonals) add(left, 'div', 'D–B ' + m.across + ' cm   ·   C–A ' + m.back + ' cm', 'tape')
  const box = add(left, 'aside')
  box.setAttribute('aria-live', 'polite')
  const last = p.entries.at(-1)!
  const previous = p.entries.at(-2)
  if (previous && last.round !== previous.round && last.time === previous.time)
    add(box, 'p', previous.text)
  add(box, 'p', last.text)
  if (!complete)
    add(
      left,
      'small',
      'Make a rectangle for the garden bed. D and C stay fixed. A and B slide along the rear line in 5 cm steps.',
    )
  function button(parent: Element, id: Action, cls = '') {
    if (!available.includes(id)) return
    const btn = add(
      parent,
      'button',
      id === 'coach' && p.coached ? 'Ask Ania for another hint' : labels[id],
      cls,
    )
    if (minutes[id]) add(btn, 'small', minutes[id] + ' min')
    btn.onclick = () => choose(id)
  }
  if (complete) {
    add(right, 'h3', 'What I learned')
    const results = p.results.slice(-4)
    for (const r of results) {
      add(right, 'h2', 'Layout ' + (r.round + 1) + ' · ' + r.mode + ' · ' + r.time + ' min')
      add(
        right,
        'p',
        (r.failed
          ? r.failed + ' failed ' + (r.failed === 1 ? 'check.' : 'checks.')
          : 'It fit on my first check.') +
          (r.overconfident ? ' I was sure it would fit before it did.' : ''),
      )
    }
    add(
      right,
      'p',
      'The final diagonals matched even with the wrong rear width. I need to check the sides before trusting that shortcut.',
    )
    button(right, 'again', 'primary')
  } else {
    add(right, 'h2', 'Look closer')
    button(right, 'guide')
    if (p.guide) {
      const book = add(right, 'details')
      add(book, 'summary', 'Read the string guide again')
      add(book, 'p', lesson)
    }
    button(right, 'span')
    button(right, 'cross')
    button(right, 'coach')
    if (p.coached) add(right, 'small', 'This layout counts as guided practice.')
    button(right, 'routine', 'primary')
    add(right, 'h2', 'Move 5 cm')
    const arrows = add(right, 'div', '', 'pair')
    for (const id of ['left5', 'right5', 'aLeft', 'aRight', 'bLeft', 'bRight'] as const)
      button(arrows, id)
    add(right, 'h2', 'Will the template fit?')
    if (p.confidence) add(right, 'small', labels[p.confidence])
    else {
      const predictions = add(right, 'div', '', 'pair')
      button(predictions, 'confident')
      button(predictions, 'uncertain')
    }
    button(right, 'check', 'primary')
  }
  const label = add(main, 'label')
  add(label, 'h2', 'My field notes')
  const note = add(label, 'textarea')
  note.rows = 2
  note.placeholder = 'What would I try without help next time?'
  note.value = session.notes
  note.oninput = () => {
    session.notes = note.value
    persist()
  }
  const journal = add(main, 'details')
  add(journal, 'summary', 'Diary · ' + p.entries.length + ' entries')
  for (const item of p.entries) {
    add(journal, 'small', 'Layout ' + (item.round + 1) + ' · ' + item.time + ' min elapsed')
    add(journal, 'p', item.text)
  }
  const inspect = add(main, 'details')
  add(inspect, 'summary', 'Inspect assumptions · reveals the offsets')
  add(
    inspect,
    'p',
    'A offset ' +
      p.left +
      ' cm. B offset ' +
      p.right +
      ' cm. Positive is right. The template requires both offsets to be zero. The rear line is parallel to the front at a fixed depth. The tape rounds to 0.1 cm. Ground slope and string stretch are omitted.',
  )
  add(
    inspect,
    'p',
    'Independent layouts completed here: ' +
      p.independent +
      '. Reading allows diagonal comparisons. Coaching applies to one layout. Two uncoached completions unlock automatic repetition on familiar parallel-sided layouts. Practice records are local to this site.',
  )
}
for (const [id, c] of Object.entries(courses)) add(menu, 'option', c.name).value = id
menu.onchange = () => openSite(menu.value as Course)
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (!confirm('Clear practice and notes for this site?')) return
  const course = session.state.course
  session = { state: begin(course), notes: '' }
  persist()
  render()
  scrollTo(0, 0)
}
let id: Course = 'home'
try {
  const last = localStorage.getItem('pegs-site')
  if (last && Object.hasOwn(courses, last)) id = last as Course
} catch {}
openSite(id)
