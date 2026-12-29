import {
  act,
  begin,
  claim,
  clock,
  duration,
  inspect,
  missing,
  options,
  places,
  plots,
  properties,
  report,
  run,
  tasks,
  type Action,
  type Place,
  type Property,
  type State,
} from './model.ts'
import { sketch } from './map.ts'

const main = document.querySelector('main')!
const status = document.querySelector('#status')!
const menu = document.querySelector('select')!
type Visit = { state: State; notes: string }
const visits = new Map<Property, Visit>()
let visit: Visit
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = cls
  parent.append(node)
  return node
}
function persist() {
  const { state, notes } = visit
  visits.set(state.property, visit)
  try {
    localStorage.setItem('walk-v1-' + state.property, JSON.stringify({ path: state.path, notes }))
    localStorage.setItem('walk-active', state.property)
    status.textContent = 'Saved in this browser'
  } catch {
    status.textContent = 'This session only'
  }
}
function openProperty(id: Property) {
  menu.value = id
  visit = visits.get(id) ?? { state: begin(id), notes: '' }
  if (!visits.has(id)) {
    try {
      const old = JSON.parse(localStorage.getItem('walk-v1-' + id) ?? 'null')
      if (old) visit = { state: run(id, old.path), notes: old.notes }
    } catch {
      status.textContent = 'Save unavailable'
    }
  }
  persist()
  render()
}
function choose(id: Action) {
  visit.state = act(visit.state, id)
  persist()
  render()
}
function table(parent: Element, s: State, all = false) {
  const facts = all ? inspect(s) : s
  const observed = all ? inspect(s).plots : s.observations
  const grid = add(parent, 'table')
  const head = add(grid, 'tr')
  for (const label of ['Plot', 'AM', 'PM', 'After rain', 'Route']) add(head, 'th', label)
  const sun = (v?: boolean) => (v === undefined ? '—' : v ? 'Sun' : 'Shade')
  for (const plot of plots) {
    if (!all && !s.visited.includes(plot)) continue
    const o = observed[plot]
    const row = add(grid, 'tr', '', s.pin === plot ? 'picked' : '')
    for (const text of [
      places[plot],
      sun(o.am),
      sun(o.pm),
      o.drain === undefined ? '—' : o.drain ? 'Clear' : 'Puddles',
      o.distance ? o.distance + ' m' : '—',
    ])
      add(row, 'td', text)
  }
  add(parent, 'small', 'Hose length · ' + (facts.hose ? facts.hose + ' m' : 'unknown'))
}
function render() {
  const s = visit.state
  main.replaceChildren()
  const result = report(s)
  const available = options(s)
  const walks = available.filter((id): id is Place => id in places)
  add(
    main,
    'div',
    'Day ' +
      s.day +
      ' of 3 · ' +
      clock(s.time) +
      ' · ' +
      places[s.at] +
      (s.tape ? ' · Tape in pocket' : ''),
    'stats',
  )
  const grid = add(main, 'div', '', 'grid')
  const left = add(grid, 'section')
  const right = add(grid, 'section')
  left.insertAdjacentHTML('beforeend', sketch(s, walks))
  for (const node of left.querySelectorAll<SVGGElement>('[data-place]')) {
    node.onclick = () => choose(node.dataset.place as Place)
    node.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        choose(node.dataset.place as Place)
      }
    }
  }
  const entry = add(left, 'aside')
  entry.setAttribute('aria-live', 'polite')
  add(entry, 'p', s.entries.at(-1)!.text)
  if (!result)
    add(
      left,
      'small',
      'I want a trial bed with morning and afternoon sun, no puddles after rain and a hose that reaches.',
    )
  const button = (id: Action, cls = '') => {
    if (!available.includes(id)) return
    const label = id in places ? 'Walk to ' + places[id as Place] : tasks[id as keyof typeof tasks]
    const b = add(right, 'button', label, cls)
    const time = duration(s, id)
    if (time) add(b, 'small', time + ' min')
    b.onclick = () => choose(id)
  }
  if (result) {
    add(right, 'h3', result.deferred ? 'What I left open' : 'Looking back')
    if (result.deferred) {
      add(
        right,
        'p',
        s.pin
          ? 'My pencil mark is still there. I haven’t committed the boards.'
          : 'I left the map without choosing a plot.',
      )
    } else {
      add(right, 'p', result.issues.join(' ') || 'My plot met all three conditions in this trial.')
    }
    if (result.gaps.length)
      add(right, 'p', 'Still unverified when I stopped · ' + result.gaps.join(', ') + '.')
    else if (s.pin)
      add(right, 'p', 'I checked the light twice, the ground after rain and the reach of the hose.')
    const ids = Object.keys(properties) as Property[]
    const next = ids[(ids.indexOf(s.property) + 1) % ids.length]
    add(right, 'button', 'Open ' + properties[next] + ' →', 'primary').onclick = () =>
      openProperty(next)
  } else {
    if (available.some((a) => ['hose', 'tape', 'measure', 'pin'].includes(a))) {
      add(right, 'h2', 'While I’m here')
      for (const id of ['hose', 'tape', 'measure', 'pin'] as const) button(id)
    }
    if (walks.length) add(right, 'h2', 'Follow a path')
    for (const id of walks) button(id)
    if (available.includes('afternoon') || available.includes('tomorrow')) {
      add(right, 'h2', 'Come back later')
      button('afternoon')
      button('tomorrow')
    }
    add(right, 'h2', s.pin ? 'Pencil mark · ' + places[s.pin] : 'No plot marked')
    if (s.pin) {
      const gaps = missing(s, s.pin)
      add(
        right,
        'small',
        gaps.length ? 'Unchecked · ' + gaps.join(', ') : 'All observations recorded',
      )
      button('commit', 'primary')
    }
    button('defer')
  }
  add(main, 'h2', 'My survey')
  if (plots.some((p) => s.visited.includes(p))) table(main, s)
  else add(main, 'small', 'The first plot I visit will go here.')
  add(main, 'p', '“Meadow stays dry.” · ' + claim(s))
  const label = add(main, 'label')
  add(label, 'h2', 'My notes')
  const note = add(label, 'textarea')
  note.rows = 2
  note.placeholder = 'What do I still need to check?'
  note.value = visit.notes
  note.oninput = () => {
    visit.notes = note.value
    persist()
  }
  const diary = add(main, 'details')
  add(diary, 'summary', 'Diary · ' + s.entries.length + ' entries')
  for (const item of s.entries) {
    add(diary, 'small', 'Day ' + item.day + ' · ' + clock(item.time))
    add(diary, 'p', item.text)
  }
  const spoiler = add(main, 'details')
  add(spoiler, 'summary', 'Inspect the property · reveals unvisited plots')
  table(spoiler, s, true)
  add(
    spoiler,
    'p',
    'Two observation windows run from 09:00 to noon and 14:00 to 17:00. Morning and afternoon shade repeat each day. A single shower leaves visible evidence only on day two. Route length includes bends. The map is schematic. These invented observations cannot establish year-round growing conditions or water quality.',
  )
  scrollTo(0, 0)
}
for (const [id, label] of Object.entries(properties)) add(menu, 'option', label).value = id
menu.onchange = () => openProperty(menu.value as Property)
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (!confirm('Clear this property’s map, notes and visits?')) return
  const property = visit.state.property
  visit = { state: begin(property), notes: '' }
  persist()
  render()
}
let id: Property = 'brook'
try {
  const last = localStorage.getItem('walk-active')
  if (last && Object.hasOwn(properties, last)) id = last as Property
} catch {}
openProperty(id)
