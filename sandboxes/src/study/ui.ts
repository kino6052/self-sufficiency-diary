import { project, rooms, pace, starts, alone, houses, review, years } from './life.ts'
import { learn, practice, automate, benches, jugs, setups } from './water.ts'
import { morning, outages } from './morning.ts'
import { archive, assistant, gardens, weeks, type Page } from './model.ts'
import { season, seasons } from '../season/model.ts'
import { month, homes } from '../season/month.ts'

function game<K extends string>(
  title: string,
  scenarios: Record<K, string>,
  play: (key: K, path: string[]) => Page,
  assumptions: string,
) {
  return {
    title,
    names: Object.entries<string>(scenarios),
    play: (id: string, path: string[]) => play(id as K, path),
    assumptions,
  }
}
const games = {
  project: game(
    'The Unnecessary Project',
    rooms,
    project,
    'The shop refunds an uncut kit. The new rack holds four crates. The two evenings already spent planning cannot be recovered. All prices and durations are fictional.',
  ),
  pace: game(
    'The Exhausted Homesteader',
    starts,
    pace,
    'Five evenings, one activity each. Rushing adds strain. A check or a night off reduces it. At high strain, errors accumulate until inspection. These are fictional work rules.',
  ),
  alone: game(
    'Living Alone',
    houses,
    alone,
    'One evening plan per day. A phone call or visit counts as company. These fictional characters miss company after different stretches alone. An invitation only arranges a future meeting.',
  ),
  annual: game(
    'The Annual Review',
    years,
    review,
    'Two fictional seasons. Yield per bed stays constant. Gifts and storage losses may change. Hours refer to the modelled bed work only. The first prediction stays in the diary.',
  ),
  learn: game(
    'Learning from Scratch',
    benches,
    learn,
    'Two 45-minute sessions. The outline, video and AI are simulated. The target is for an empty-cup exercise. Both outlets have constant flow during each run.',
  ),
  practice: game(
    'The Missing Skill',
    jugs,
    practice,
    'This is a timing exercise with a fictional jug. Each attempt includes setup and cleanup. Flow stays constant within a round. A demonstration completes a round with help.',
  ),
  automate: game(
    'Automate or Do It Myself?',
    setups,
    automate,
    'Six weekly blocks. Setup and repair are separate from running the timer. A check catches a missed delivery early enough for a full hand round. Prices and faults are fictional. No resale value or crop yield is modeled.',
  ),
  dependencies: game(
    'My Dependency Map',
    outages,
    morning,
    'The pump and router use grid power. The phone is charged. Both phone and router use cellular service. One can waters the trays once. The same outage is replayed for comparison.',
  ),
  assistant: game(
    'My AI Homestead Assistant',
    weeks,
    assistant,
    'Both assistants are simulated. Each gives the same arithmetic. Online use costs 6 zł per order. A local model needs power and an offline test. A snapshot protects against a failed update. Pickups cannot roll over.',
  ),
  archive: game(
    'My Second Brain',
    { detour: gardens.detour.name, near: gardens.near.name, same: gardens.same.name },
    archive,
    'The assistant searches the garden library. Private notes stay separate. The measured route includes slack. Hose costs 4 zł per metre. You can order at closing time.',
  ),
  season: game(
    'A Complete Potato Season',
    seasons,
    season,
    'Fictional plots, yields and dates. Summer care compresses several visits. Both seed lots perform alike. We count only lifted potatoes. Losses are applied before allocating a four-month supply. A reserve has no guarantee of planting quality.',
  ),
  month: game(
    'The First Thirty Days',
    homes,
    month,
    'One priority per evening. Everyday work is already covered. Prices and dates are fictional. Food arrives on credit if cash runs out. One translation job is available. The garden is a trial, with no harvest this month.',
  ),
}
const mode = document.body.dataset.game as keyof typeof games
const { title, names, play, assumptions } = games[mode]
const menu = document.querySelector('select')!
const main = document.querySelector('main')!
const status = document.querySelector('#status')!
const prefix = mode + '-v1-'
document.title = document.querySelector('h1')!.textContent = title
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const el = document.createElement(tag)
  el.textContent = text
  el.className = cls
  parent.append(el)
  return el
}
type Session = { path: string[]; note: string }
const sessions = new Map<string, Session>()
let session: Session
function page() {
  return play(menu.value, session.path)
}
function save() {
  sessions.set(menu.value, session)
  try {
    localStorage.setItem(prefix + menu.value, JSON.stringify(session))
    localStorage.setItem(prefix + 'selected', menu.value)
    status.textContent = 'Saved in this browser'
  } catch {
    status.textContent = 'Session only'
  }
}
function open() {
  session = sessions.get(menu.value) ?? { path: [], note: '' }
  if (!sessions.has(menu.value))
    try {
      const value = localStorage.getItem(prefix + menu.value)
      if (value) {
        session = JSON.parse(value)
        page()
      }
    } catch {
      session = { path: [], note: '' }
    }
  render()
}
function render() {
  const p = page()
  save()
  document.querySelector('#time')!.textContent = p.status
  for (const [i, id] of ['nearCup', 'farCup'].entries()) {
    const height = (p.readings?.[i] ?? 0) * 0.14
    const cup = document.getElementById(id)!
    cup.setAttribute('height', String(height))
    cup.setAttribute('y', String(79 - height))
  }
  main.replaceChildren()
  const box = add(main, 'aside')
  box.setAttribute('aria-live', 'polite')
  add(box, 'strong', p.title)
  if (p.actions.length) add(box, 'p', p.log.at(-1)!)
  for (const fact of p.facts) add(box, 'small', fact)
  for (const line of p.summary) add(main, 'p', line)
  let group: HTMLDetailsElement | undefined
  for (const a of p.actions) {
    if (a.group && !group) {
      group = add(main, 'details')
      add(group, 'summary', a.group)
    }
    const b = add(
      a.group ? group! : main,
      'button',
      a.label,
      a.id === 'next' || (mode === 'dependencies' && ['test', 'repeat'].includes(a.id))
        ? 'primary'
        : '',
    )
    if (a.blocked || a.minutes) add(b, 'small', a.blocked ?? a.minutes + ' min')
    b.disabled = !!a.blocked
    b.onclick = () => {
      session.path.push(a.id)
      render()
    }
  }
  if (!p.actions.length) {
    const [id, name] = names[(menu.selectedIndex + 1) % names.length]
    add(main, 'button', 'Open ' + name + ' →', 'primary').onclick = () => {
      menu.value = id
      open()
    }
  }
  const diary = add(main, 'details')
  add(diary, 'summary', 'Diary and my notes')
  for (const line of p.log) add(diary, 'p', line)
  const text = add(add(diary, 'label', 'What would I do differently?'), 'textarea')
  text.value = session.note
  text.oninput = () => {
    session.note = text.value
    save()
  }
  const info = add(main, 'details')
  add(info, 'summary', 'Simulation assumptions')
  add(info, 'p', assumptions)
  scrollTo(0, 0)
}
for (const [id, name] of names) add(menu, 'option', name).value = id
menu.onchange = open
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (!confirm('Restart this scenario and clear its notes?')) return
  session = { path: [], note: '' }
  render()
}
try {
  const saved = localStorage.getItem(prefix + 'selected')
  if (names.some(([id]) => id === saved)) menu.value = saved!
} catch {}
open()
