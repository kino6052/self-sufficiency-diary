import { play } from './model.ts'
import {
  type Config,
  type Site,
  type Stage,
  preset,
  stages,
  sites,
  labels,
  keys,
  limits,
  validate,
} from './settings.ts'

const start = document.body.dataset.game as Stage
const menu = document.querySelector('select')!
const main = document.querySelector('main')!
const status = document.querySelector('#status')!
const prefix = 'garden-v1-' + start + '-'
type Session = { config: Config; path: string[]; note: string }
let current: Session
const sessions = new Map<string, Session>()
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const el = document.createElement(tag)
  el.textContent = text
  el.className = cls
  parent.append(el)
  return el
}
function save() {
  sessions.set(menu.value, current)
  try {
    localStorage.setItem(prefix + menu.value, JSON.stringify(current))
    localStorage.setItem(prefix + 'selected', menu.value)
    status.textContent = 'Saved in this browser'
  } catch {
    status.textContent = 'Session only'
  }
}
function load() {
  const id = menu.value as Site
  let saved = sessions.get(id)
  if (!saved) {
    try {
      const data = localStorage.getItem(prefix + id)
      if (data) {
        const s: Session = JSON.parse(data)
        play(s.config, start, s.path)
        saved = s
      }
    } catch {
      status.textContent = 'Could not load this save'
    }
  }
  current = saved ?? { config: preset(id), path: [], note: '' }
  render()
}
function settings() {
  const panel = add(main, 'details')
  add(panel, 'summary', 'Names and scenario settings')
  const form = add(panel, 'form')
  const inputs = new Map<keyof Config, HTMLInputElement>()
  let group: HTMLElement = form
  for (const key of keys) {
    const c = current.config
    if (key === 'soilA' || key === 'demand' || key === 'testMin') {
      group = add(form, 'details')
      add(
        group,
        'summary',
        key === 'soilA'
          ? 'Plot and weather · spoilers'
          : key === 'demand'
            ? 'Household and seed records · spoilers'
            : 'Time costs',
      )
    }
    const label = add(group, 'label', labels[key])
    const input = add(label, 'input')
    inputs.set(key, input)
    const value = c[key]
    if (typeof value === 'number') {
      input.type = 'number'
      const [min, max] = limits(key)
      input.min = String(min)
      input.max = String(max)
      input.required = true
    } else if (typeof value === 'boolean') input.type = 'checkbox'
    else {
      input.required = true
      input.maxLength = 48
    }
  }
  function fill(c: Config) {
    for (const [k, input] of inputs) {
      input.value = String(c[k])
      input.checked = c[k] === true
    }
  }
  fill(current.config)
  const restore = add(form, 'button', 'Fill with original settings')
  restore.type = 'button'
  restore.onclick = () => fill(preset(menu.value as Site))
  add(form, 'small', 'Starting again replaces this scenario’s progress and notes.')
  const error = add(form, 'p')
  error.setAttribute('role', 'alert')
  add(form, 'button', 'Start with these settings', 'primary').type = 'submit'
  form.onsubmit = (e) => {
    e.preventDefault()
    const config = Object.fromEntries(
      Array.from(inputs, ([k, input]) => [
        k,
        input.type === 'number'
          ? input.valueAsNumber
          : input.type === 'checkbox'
            ? input.checked
            : input.value.trim(),
      ]),
    ) as Config
    try {
      validate(config)
    } catch (err) {
      error.textContent = (err as Error).message
      return
    }
    restart(config)
  }
}
function restart(config: Config) {
  if (
    (current.path.length || current.note) &&
    !confirm('Replace this scenario’s progress and notes?')
  )
    return
  current = { config, path: [], note: '' }
  save()
  render()
}
function render() {
  const p = play(current.config, start, current.path)
  const c = current.config
  document.title = document.querySelector('h1')!.textContent = stages[p.stage]
  document.body.dataset.game = p.stage
  document.querySelector('#time')!.textContent =
    c.player + ' · ' + c.place + ' · ' + p.minutes + ' min · ' + p.spent + ' zł spent'
  main.replaceChildren()
  const box = add(main, 'aside')
  box.setAttribute('aria-live', 'polite')
  if (!p.done) {
    add(box, 'strong', p.title)
    add(box, 'p', p.log.at(-1)!)
    for (const fact of p.facts) add(box, 'small', fact)
  } else {
    add(box, 'strong', p.summary[0])
    for (const line of p.summary.slice(1)) add(main, 'p', line)
  }
  for (const a of p.actions) {
    const b = add(main, 'button', a.label, a.id === 'next' ? 'primary' : '')
    if (a.minutes) add(b, 'small', a.minutes + ' min')
    b.onclick = () => {
      current.path.push(a.id)
      save()
      render()
    }
  }
  if (p.history.length) {
    const ledger = add(main, 'details')
    add(ledger, 'summary', 'Time and spending')
    for (const item of p.history) {
      if (item.id === 'next') continue
      add(ledger, 'p', item.label)
      add(
        ledger,
        'small',
        stages[item.stage] + ' · ' + item.minutes + ' min · ' + item.spent + ' zł',
      )
    }
  }
  const diary = add(main, 'details')
  add(diary, 'summary', 'Diary and my notes')
  for (const line of p.log) add(diary, 'p', line)
  const note = add(add(diary, 'label', 'What would I change?'), 'textarea')
  note.value = current.note
  note.oninput = () => {
    current.note = note.value
    save()
  }
  settings()
  const info = add(main, 'details')
  add(info, 'summary', 'Simulation assumptions')
  add(
    info,
    'p',
    'All quantities are fictional. Plot potential is a game variable, not a laboratory test. Each harvest is rounded down to whole kilograms before pooling. The spare bed opens in week one. A surviving second crop supplies one seed lot. Records establish identity only.',
  )
  add(
    info,
    'p',
    'Starting mid-season uses the preset harvest potential. Continue from soil to carry earlier decisions forward. The clock totals work minutes separately from garden weeks.',
  )
  scrollTo(0, 0)
}
for (const [id, name] of Object.entries(sites)) add(menu, 'option', name).value = id
try {
  const saved = localStorage.getItem(prefix + 'selected')
  if (saved && Object.hasOwn(sites, saved)) menu.value = saved
} catch {}
menu.onchange = () => {
  load()
  save()
}
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => restart(current.config)
load()
