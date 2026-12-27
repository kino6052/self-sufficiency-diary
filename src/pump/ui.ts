import {
  begin,
  act,
  assess,
  available,
  cases,
  checks,
  clock,
  diagnoses,
  observe,
  possible,
  report,
  run,
  type Action,
  type Incident,
  type Cause,
  type State,
} from './model.ts'

const main = document.querySelector('main')!
const menu = document.querySelector('select')!
const status = document.querySelector('#status')!
type Page = { state: State; notes: string; theory: Cause | '' }
const pages = new Map<Incident, Page>()
let page: Page
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const el = document.createElement(tag)
  el.textContent = text
  el.className = cls
  parent.append(el)
  return el
}
function persist() {
  const code = page.state.incident
  pages.set(code, page)
  try {
    localStorage.setItem('tap-v1-' + code, JSON.stringify(page))
    localStorage.setItem('tap-active', code)
    status.textContent = 'Saved locally'
  } catch {
    status.textContent = 'This session only'
  }
}
function open(code: Incident) {
  menu.value = code
  page = pages.get(code) ?? { state: begin(code), notes: '', theory: '' }
  if (!pages.has(code)) {
    try {
      const old = JSON.parse(localStorage.getItem('tap-v1-' + code) ?? 'null')
      if (old) page = { ...old, state: run(code, old.state.path) }
    } catch {
      status.textContent = 'Save unavailable'
    }
  }
  persist()
  render()
  scrollTo(0, 0)
}
function choose(id: Action) {
  page.state = act(page.state, id)
  persist()
  render()
  document.querySelector('#outcome,#recent')?.scrollIntoView({ block: 'nearest' })
}
function render() {
  main.replaceChildren()
  const { state } = page
  const end = report(state)
  const guided = state.path.includes('guide')
  const title = add(main, 'div', '', 'row')
  add(title, 'b', 'Incident ' + state.incident + ' · ' + clock(end?.restored ?? state.minutes))
  add(
    title,
    'small',
    state.path.includes('bridge')
      ? 'Backup arranged'
      : end
        ? 'Service complete'
        : 'Lunch in ' + (180 - state.minutes) + ' min',
  )
  if (end) {
    const box = add(main, 'aside')
    box.id = 'outcome'
    add(box, 'b', 'Service report · ' + end.cost + ' zł')
    add(box, 'h3', diagnoses[end.actual])
    add(box, 'p', end.explanation)
    add(
      box,
      'p',
      end.general
        ? 'I paid 45 zł for a general assessment. It took an extra 35 minutes.'
        : end.supported
          ? 'By the time I called, the evidence ruled out every other cause in this exercise.'
          : end.matched
            ? 'I guessed right. At the time, ' + possible(state).length + ' explanations still fit.'
            : 'I called for the wrong visit. Changing the booking added 90 minutes and 120 zł.',
    )
    add(
      box,
      'p',
      'Water available at ' +
        clock(end.restored) +
        '. ' +
        (end.lunch
          ? state.path.includes('bridge')
            ? 'Ania and I had lunch together. I owe her a container.'
            : 'Lunch is still on.'
          : 'I called Ania to postpone lunch.'),
    )
    const next = cases[(cases.indexOf(state.incident) + 1) % cases.length]
    add(box, 'button', 'Open incident ' + next + ' →').onclick = () => open(next)
  }
  const grid = add(main, 'div', '', 'grid')
  const log = add(grid, 'section')
  log.id = 'evidence'
  add(log, 'h2', 'Kitchen notebook')
  if (!state.path.length) add(log, 'p', 'I’ve never even seen the pump. Is it just this tap?')
  if (state.path.includes('map'))
    log.append(document.querySelector<HTMLTemplateElement>('#map')!.content.cloneNode(true))
  for (const item of observe(state)) {
    const line = add(log, 'p')
    add(line, 'small', clock(item.minute) + ' · ')
    line.append(item.text)
    if (item.minute === state.minutes) line.id = 'recent'
  }
  const label = add(log, 'label')
  add(label, 'h2', 'My notes')
  const notes = add(label, 'textarea')
  notes.rows = 3
  notes.placeholder = 'What would change my mind?'
  notes.value = page.notes
  notes.oninput = () => {
    page.notes = notes.value
    persist()
  }
  const panel = add(grid, 'section')
  if (!end) {
    add(panel, 'h2', 'What can I check?')
    for (const id of available(state)) {
      if (!(id in checks)) continue
      const [name, time] = checks[id as keyof typeof checks]
      const button = add(panel, 'button', name)
      add(button, 'small', time + 'm')
      button.onclick = () => choose(id)
    }
    add(panel, 'h2', 'My working theory')
    add(panel, 'small', 'Select a possibility. Booking a visit ends this incident.')
    const select = add(panel, 'select')
    select.setAttribute('aria-label', 'Working theory')
    select.style.cssText = 'display:block;width:100%;padding:12px 0'
    add(select, 'option', 'I’m unsure').value = ''
    for (const [id, label] of Object.entries(diagnoses)) add(select, 'option', label).value = id
    select.value = page.theory
    const hint = add(panel, 'p')
    const book = add(panel, 'button', '', 'primary')
    function update() {
      const theory = page.theory
      hint.textContent = guided && theory ? assess(state, theory) : ''
      book.textContent = theory
        ? 'Book a targeted visit · 5 min'
        : 'Book a general assessment · 5 min'
    }
    select.onchange = () => {
      page.theory = select.value as Cause | ''
      persist()
      update()
    }
    update()
    book.onclick = () => choose(page.theory || 'general')
    add(
      panel,
      'small',
      'General assessment adds 35 min and 45 zł to service. A mistaken targeted booking adds 90 min and 120 zł.',
    )
  }
  if (guided || end) {
    add(panel, 'h2', end ? 'What I knew when I called' : 'Compare with the notebook')
    for (const [id, label] of Object.entries(diagnoses)) {
      const details = add(panel, 'details')
      add(
        details,
        'summary',
        label + (possible(state).includes(id as Cause) ? ' · fits' : ' · conflicts'),
      )
      add(details, 'p', assess(state, id as Cause))
    }
  }
  const info = add(main, 'details')
  add(info, 'summary', 'Model assumptions')
  add(
    info,
    'p',
    'Each fictional incident has one fault. The five explanations cover every possibility here. All sensors are reliable and refer to the same morning. The supply monitor records incoming power independently. Times, readings and prices are invented. The model leaves out multiple failures, water quality and hands-on repairs.',
  )
}
for (const code of cases) add(menu, 'option', 'Incident ' + code).value = code
menu.onchange = () => open(menu.value as Incident)
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (!confirm('Clear the observations and notes for this incident?')) return
  const code = page.state.incident
  page = { state: begin(code), notes: '', theory: '' }
  persist()
  render()
  scrollTo(0, 0)
}
let initial: Incident = 'A'
try {
  const code = localStorage.getItem('tap-active') as Incident
  if (cases.includes(code)) initial = code
} catch {}
open(initial)
