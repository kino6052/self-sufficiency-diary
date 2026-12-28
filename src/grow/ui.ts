import {
  act,
  begin,
  books,
  choices,
  conditions,
  cost,
  finish,
  labels,
  observe,
  reflection,
  starts,
  weather,
  type Book,
  type Action,
  type Plant,
  type Start,
} from './model.ts'
import { drawing } from './drawing.ts'

const main = document.querySelector('main')!
const status = document.querySelector('#save')!
const room = document.querySelector('select')!
type Save = { actions: Action[]; notes: Record<number, string> }
const sessions = new Map<Start, Save>()
let start: Start = 'sill'
let save: Save
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const e = document.createElement(tag)
  e.textContent = text
  if (cls) e.className = cls
  parent.append(e)
  return e
}
function key() {
  return 'one-seedling-v1/' + start
}
function store() {
  sessions.set(start, save)
  try {
    localStorage.setItem(key(), JSON.stringify(save))
    localStorage.setItem('one-seedling-room', start)
    status.textContent = 'Saved in this browser'
  } catch {
    status.textContent = 'This session only'
  }
}
function history(data: Save) {
  const states = [begin(start)]
  for (const id of data.actions) states.push(act(states.at(-1)!, id))
  return states
}
function openRoom(id: Start) {
  start = id
  room.value = id
  save = sessions.get(id) ?? { actions: [], notes: {} }
  if (!sessions.has(id)) {
    try {
      const stored = JSON.parse(localStorage.getItem(key()) ?? 'null')
      if (stored && Array.isArray(stored.actions) && stored.notes) {
        history(stored)
        save = stored
      }
    } catch {
      status.textContent = 'Save unavailable'
    }
  }
  store()
  render()
}
function decide(action: Action) {
  save.actions.push(action)
  store()
  render()
  if (action === 'night') scrollTo(0, 0)
  else document.querySelector('#last')?.scrollIntoView({ block: 'nearest' })
}
function section(name: string) {
  const details = add(main, 'details')
  add(details, 'summary', name)
  return details
}
function inspect(p: Plant, days: Plant[]) {
  const panel = section('Model details · spoilers')
  add(
    panel,
    'p',
    'Practice values for a fictional seedling. Only temperature uses a physical unit. Reading this panel changes nothing in the pot.',
  )
  const table = add(panel, 'table')
  const values = {
    'Surface moisture': p.surface,
    'Root moisture': p.water,
    'Root condition': p.roots,
    'Nutrient reserve': p.food,
    'Light index': conditions(p).light,
    Health: p.health,
    'New growth': p.growth,
    'Stress remaining': p.stress,
  }
  for (const [name, n] of Object.entries(values)) {
    const row = add(table, 'tr')
    add(row, 'th', name)
    add(row, 'td', String(n))
  }
  add(
    panel,
    'p',
    'Each night a sixth of surface water moves down before uptake. Below 24 or above 83 root moisture damages roots. Heat above 30°C or feed above 85 adds stress. Light and healthy roots drive growth. Reserve below 14 slows it. Rates and weather are invented.',
  )
  add(
    panel,
    'p',
    'A sturdy finish requires 50 growth, 65 health, 55 root condition and no remaining stress. Disease, pests, species differences and real soil chemistry are omitted.',
  )
  const log = add(panel, 'table')
  const header = add(log, 'tr')
  for (const label of ['Night', 'Health', 'Roots', 'Pressures']) add(header, 'th', label)
  for (const day of days.slice(1).reverse()) {
    const row = add(log, 'tr')
    for (const value of [day.day - 1, day.health, day.roots, day.causes.join(', ') || '—'])
      add(row, 'td', String(value))
  }
}
function render() {
  main.replaceChildren()
  const states = history(save)
  const p = states.at(-1)!
  const days = states.filter((s) => !s.today.length)
  const ending = finish(p)
  const hero = add(main, 'div', '', 'hero')
  hero.insertAdjacentHTML('afterbegin', drawing(p))
  const intro = add(hero, 'div')
  add(intro, 'b', ending ? 'Final entry' : 'Morning ' + p.day + ' of 21')
  add(intro, 'h1', 'One seedling')
  if (!ending) {
    add(
      intro,
      'small',
      [weather(p.day).sky, conditions(p).temperature + '°C', p.bright ? 'Window' : 'Room'].join(
        ' · ',
      ),
    )
    add(
      intro,
      'p',
      observe(p) + (p.surface > 35 ? ' The surface looks dark.' : ' The surface looks dry.'),
    )
  } else add(intro, 'p', observe(p))
  const last = add(main, 'aside')
  last.id = 'last'
  last.setAttribute('aria-live', 'polite')
  if (ending) {
    add(last, 'h3', ending)
    add(last, 'p', p.entry)
    const pressures = new Set(days.flatMap((s) => s.causes))
    add(
      last,
      'p',
      pressures.size
        ? 'Looking back, I encountered ' +
            [...pressures].join(', ') +
            '. The inspector records when each appeared.'
        : 'The plant avoided every modeled stressor.',
    )
  } else {
    const takeaways: Record<Book, string> = {
      waterBook: 'Limp leaves can mean dry roots or too much water. I’ll check below the surface.',
      lightBook: 'More light by the window, but it gets hot there. Check the forecast.',
      foodBook: 'Check the roots and read the label before adding any feed.',
    }
    const latest = p.today.at(-1)
    const entry = latest ? (latest in books ? takeaways[latest as Book] : p.entry) : reflection(p)
    add(last, 'p', entry)
    const care = add(main, 'section', '', 'care')
    add(care, 'h2', 'This morning · ' + p.minutes + ' min left')
    const library = section('Field guides')
    if (p.day < 21) add(library, 'small', 'Tomorrow · ' + weather(p.day + 1).sky)
    for (const id of choices(p)) {
      if (id === 'night') continue
      const button = add(id in books ? library : care, 'button', labels[id])
      add(button, 'small', cost[id] + ' min')
      button.onclick = () => decide(id)
    }
    for (const id of p.learned) {
      const details = add(library, 'details')
      add(details, 'summary', books[id][0] + ' · read')
      add(details, 'p', books[id][1])
    }
    if (care.childElementCount === 1) add(care, 'small', 'That’s everything I can do this morning.')
    if (!library.querySelector('button, details'))
      add(library, 'small', 'No time for another guide today.')
    add(
      main,
      'button',
      p.day === 21 ? 'See how the seedling fared →' : 'Finish today →',
      'primary',
    ).onclick = () => decide('night')
  }
  const label = add(main, 'label')
  add(label, 'span', 'My note')
  const note = add(label, 'textarea')
  note.rows = 1
  note.placeholder = 'What do I want to check next?'
  note.value = save.notes[p.day] ?? ''
  function fitNote() {
    note.style.height = 'auto'
    note.style.height = note.scrollHeight + 'px'
  }
  fitNote()
  document.fonts.ready.then(fitNote)
  note.oninput = () => {
    fitNote()
    save.notes[p.day] = note.value
    store()
  }
  const journal = section(
    'Diary · ' + states.length + (states.length === 1 ? ' entry' : ' entries'),
  )
  for (const day of [...days].reverse()) {
    add(journal, 'h3', day.day === 22 ? 'Handover' : 'Day ' + day.day)
    for (const s of states.filter((s) => s.day === day.day)) {
      add(journal, 'small', s.today.length ? labels[s.today.at(-1)!] : 'Morning')
      add(journal, 'p', s.entry)
      if (!s.today.length && s.day > 1 && !finish(s)) add(journal, 'p', reflection(s))
    }
    if (save.notes[day.day]) add(journal, 'aside', save.notes[day.day])
  }
  inspect(p, days)
}
for (const [id, name] of Object.entries(starts)) add(room, 'option', name).value = id
room.onchange = () => openRoom(room.value as Start)
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (confirm('Clear the actions and personal notes for this pot only?')) {
    save = { actions: [], notes: {} }
    store()
    render()
    scrollTo(0, 0)
  }
}
let initial: Start = 'sill'
try {
  const saved = localStorage.getItem('one-seedling-room')
  if (saved && Object.hasOwn(starts, saved)) initial = saved as Start
} catch {}
openRoom(initial)
