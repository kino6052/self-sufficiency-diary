import {
  review,
  act,
  actions,
  begin,
  conditions,
  months,
  options,
  price,
  rate,
  run,
  seasons,
  stock,
  type Action,
  type Scenario,
  type State,
} from './model.ts'
import { channel, lessons, topics } from '../../../shared/learning/desk.ts'
const main = document.querySelector('main')!
const status = document.querySelector('#status')!
const menu = document.querySelector('select')!
type Journal = { state: State; notes: Record<number, string> }
let journal: Journal
const sessions = new Map<Scenario, Journal>()
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const el = document.createElement(tag)
  el.textContent = text
  el.className = cls
  parent.append(el)
  return el
}
function persist() {
  const { state, notes } = journal
  sessions.set(state.scenario, journal)
  try {
    localStorage.setItem('winter-v1-' + state.scenario, JSON.stringify({ path: state.path, notes }))
    localStorage.setItem('winter-active', state.scenario)
    status.textContent = 'Saved in this browser'
  } catch {
    status.textContent = 'This session only'
  }
}
function open(id: Scenario) {
  menu.value = id
  journal = sessions.get(id) ?? { state: begin(id), notes: {} }
  if (!sessions.has(id)) {
    try {
      const data = JSON.parse(localStorage.getItem('winter-v1-' + id) ?? 'null')
      if (data) journal = { state: run(id, data.path), notes: data.notes }
    } catch {
      status.textContent = 'Save unavailable'
    }
  }
  persist()
  render()
}
function details(parent: Element, title: string) {
  const d = add(parent, 'details')
  add(d, 'summary', title)
  return d
}
function render() {
  const { state: s, notes } = journal
  const d = s.desk
  const access = conditions(s)
  const ids = options(s)
  main.replaceChildren()
  document.querySelector('#season')!.textContent = s.finished
    ? 'April · Looking back'
    : months[s.month] + ' · ' + (s.month + 1) + ' of 8'
  const strip = add(main, 'div', '', 'stats')
  for (const label of [
    s.cash + ' zł',
    s.finished ? s.used + ' units used' : s.free + ' min free',
    s.finished ? 'Spring' : s.worked ? 'Work session used' : '1 work session',
  ])
    add(strip, 'span', label)
  const grid = add(main, 'div', '', 'grid')
  const left = add(grid, 'section'),
    right = add(grid, 'section')
  const recent = add(left, 'aside')
  recent.id = 'recent'
  recent.setAttribute('aria-live', 'polite')
  for (const item of s.entries.filter((e) => e.month === s.month)) add(recent, 'p', item.text)
  const show = (id: Action) => ids.includes(id)
  function button(parent: Element, id: Action, cls = '') {
    if (!show(id)) return
    const [name, time] = actions[id]
    const b = add(parent, 'button', name, cls)
    if (time) add(b, 'small', time + ' min')
    if (id === 'order') add(b, 'small', price(s) + ' zł')
    b.onclick = () => {
      journal.state = act(s, id)
      persist()
      render()
    }
  }
  function group(parent: Element, title: string, list: Action[]) {
    if (!list.some(show)) return
    add(parent, 'h2', title)
    for (const id of list) button(parent, id)
  }
  if (!s.finished) {
    add(left, 'h2', 'My AI assistant')
    const box = add(left, 'div', '', 'device')
    add(
      box,
      'p',
      {
        local: 'Running on my laptop',
        online: 'Using the cellular connection',
        unavailable: 'Assistant unavailable',
      }[channel(d, access)],
    )
    add(
      box,
      'small',
      (access.network ? 'Cellular online' : 'No signal') +
        ' · ' +
        (access.grid ? 'Mains power' : access.power ? 'Battery power' : 'Laptop flat'),
    )
    add(box, 'small', 'Local model · ' + d.model + ' · ' + d.index.length + ' indexed records')
    for (const id of ['tutor', 'ask', 'stress', 'worksheet', 'paper'] as const) button(left, id)
    group(left, 'Free time · self-study', [
      'syllabus',
      'saveHeat',
      'saveStock',
      'watchHeat',
      'watchStock',
    ])
    group(left, 'Time off', ['read', 'film'])
    group(right, 'Laptop & knowledge base', [
      'download',
      'test',
      'backup',
      'restore',
      'repair',
      'verify',
      'index',
    ])
    group(right, 'One work session', ['audit', 'count', 'insulate', 'order', 'battery'])
    add(right, 'h2', 'The house')
    add(
      right,
      'p',
      (d.notes.some((note) => note.topic === 'stock')
        ? 'Counted reserve · ' + stock(s) + ' units'
        : 'Starting claim · 70 units, unverified') +
        '. Ordered ' +
        s.ordered +
        ' · used ' +
        s.used +
        ' · emergency ' +
        s.emergency +
        '.',
      'small',
    )
    add(
      right,
      'small',
      'Insulation and cheaper fuel are available through October. Urgent delivery costs 22 zł per missing unit.',
    )
    button(right, 'end', 'primary')
  } else {
    add(right, 'h3', 'What carried me through')
    const first = review(s)
    if (first) {
      add(right, 'h2', 'My first AI estimate · ' + months[first.month])
      add(
        right,
        'p',
        'The assistant expected ' +
          first.estimated +
          ' units from then to spring. I used ' +
          first.actual +
          '. ' +
          (first.sources.includes('heat')
            ? 'It used my heating record.'
            : 'It used a generic heating rate.') +
          (first.changed ? ' I installed insulation after that estimate.' : ''),
      )
      add(
        right,
        'p',
        first.sources.includes('stock')
          ? 'It knew the verified starting inventory.'
          : 'The seller’s figure overstated usable stock by ' +
              (70 - seasons[s.scenario].stock) +
              ' units.',
      )
    }
    add(
      right,
      'p',
      'I started with ' +
        seasons[s.scenario].stock +
        ' usable units and ordered ' +
        s.ordered +
        '. I used ' +
        s.used +
        ' and have ' +
        stock(s) +
        ' left.',
    )
    add(
      right,
      'p',
      s.emergency
        ? 'I bought ' +
            s.emergency +
            ' emergency units across ' +
            s.shortMonths +
            ' months for ' +
            s.emergency * 22 +
            ' zł.'
        : 'I managed without an emergency delivery.',
    )
    add(
      right,
      'p',
      'I spent ' +
        s.studyMinutes +
        ' minutes on study, AI and upkeep, and ' +
        s.restMinutes +
        ' on novels and films. I left the other evenings free.',
    )
    add(
      right,
      'p',
      'I verified ' +
        d.notes.filter((n) => n.verified).length +
        ' records and indexed ' +
        d.index.length +
        '. ' +
        (s.path.includes('worksheet') ? 'The paper worksheet still works without power.' : ''),
    )
    const next = Object.keys(seasons) as Scenario[]
    const id = next[(next.indexOf(s.scenario) + 1) % next.length]
    add(right, 'button', 'Open ' + seasons[id].name + ' →', 'primary').onclick = () => open(id)
  }
  const kb = details(
    main,
    'My library · ' + d.watched.length + ' lessons watched, ' + d.notes.length + ' field notes',
  )
  if (d.syllabus)
    add(
      kb,
      'p',
      'Syllabus · Watch both lessons. Measure the house and shed. Verify the records. Index them. Ask the assistant to compare scenarios and prepare a paper copy.',
    )
  else add(kb, 'p', 'I haven’t saved a syllabus yet. I can stream lessons while I have reception.')
  for (const t of topics) {
    add(kb, 'h2', lessons[t].title)
    add(
      kb,
      'small',
      (d.saved.includes(t) ? 'Cached' : 'Streaming only') +
        ' · ' +
        (d.watched.includes(t) ? 'Watched' : 'Unwatched'),
    )
    if (d.watched.includes(t)) add(kb, 'p', lessons[t].text)
    const note = d.notes.find((n) => n.topic === t)
    if (note)
      add(
        kb,
        'p',
        (t === 'heat'
          ? 'Original house rate · ' + note.value + ' units per step'
          : 'Initial usable stock · ' + note.value + ' units') +
          ' · ' +
          (d.index.includes(t)
            ? 'Verified and indexed'
            : note.verified
              ? 'Verified, pending indexing'
              : 'Needs verification'),
      )
  }
  add(kb, 'small', d.backup ? 'Working model snapshot saved.' : 'No model snapshot.')
  const label = add(main, 'label')
  add(label, 'h2', 'Personal note · ' + months[s.month])
  const note = add(label, 'textarea')
  note.rows = 2
  note.placeholder = 'Which assumption should I check next?'
  note.value = notes[s.month] ?? ''
  note.oninput = () => {
    notes[s.month] = note.value
    persist()
  }
  add(
    main,
    'small',
    'Personal notes stay separate. The assistant uses only verified field records added to its index.',
  )
  const log = details(main, 'Diary & consultations')
  for (let m = 0; m <= s.month; m++) {
    add(log, 'h2', months[m])
    for (const e of s.entries.filter((e) => e.month === m)) add(log, 'p', e.text)
    if (notes[m]) add(log, 'p', notes[m]).style.overflowWrap = 'anywhere'
  }
  const info = details(main, 'Inspect assumptions · spoilers')
  const site = seasons[s.scenario]
  add(
    info,
    'p',
    'The AI, model files, videos and downloads are simulated locally. Consultations use authored rules. No online calls, real downloads or background processing occur.',
  )
  add(
    info,
    'p',
    'Current rate ' +
      rate(s) +
      ' units per cold step. Actual reserve ' +
      stock(s) +
      ' units. Ordinary monthly steps from August are 0, 0, 1, 2, 3, 4, 3, 2. January adds ' +
      site.cold +
      '. Unknowns default to four units per step and the seller’s estimate.',
  )
  add(
    info,
    'p',
    'Each month represents a few discretionary hours. An emergency delivery takes one hour next month. A negative budget records unpaid costs. Other heating details and household finances are abstracted. These invented units cannot size a real heating system.',
  )
  recent.scrollTop = recent.scrollHeight
  scrollTo(0, 0)
}
for (const [id, site] of Object.entries(seasons)) add(menu, 'option', site.name).value = id
menu.onchange = () => open(menu.value as Scenario)
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (!confirm('Restart this winter and clear its notebook?')) return
  const scenario = journal.state.scenario
  journal = { state: begin(scenario), notes: {} }
  persist()
  render()
}
let initial: Scenario = 'valley'
try {
  const id = localStorage.getItem('winter-active')
  if (id && Object.hasOwn(seasons, id)) initial = id as Scenario
} catch {}
open(initial)
