import { generate, configure, fields, bounds, keys, type World, type Settings } from '../../../shared/world/generate.ts'
import { winter, plan, pantryLabels } from './pantry.ts'
import { equipment, kitchenLabels } from './kitchen.ts'
import { stages, type Stage } from './model.ts'
import { landscape } from '../../../shared/world/map.ts'

import { bees, linked, training, courseLabels } from './bees.ts'
import { defaults, labels, type Care } from './rota.ts'
const start = document.body.dataset.game as Stage | 'rota' | 'bees' | 'kitchen' | 'pantry'
const simulate = (s: Save) =>
  start === 'bees'
    ? bees(s.world, s.path, s.care, s.course)
    : start === 'rota'
      ? linked(s.world, s.path, s.care, s.course)
      : winter(s.world, start, s.path, s.machine, s.pantry)
const menu = document.querySelector('select')!
menu.setAttribute('aria-label', 'Saved worlds')
const main = document.querySelector('main')!
const status = document.querySelector('#status')!
const prefix = 'world-v1-' + start
type Save = {
  pantry?: typeof plan
  machine?: typeof equipment
  course?: typeof training
  care?: Care
  world: World
  path: string[]
  note: string
}
let slots: Save[] = []
let index = 0
const run = () => slots[index]
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const e = document.createElement(tag)
  e.textContent = text
  e.className = cls
  parent.append(e)
  return e
}
function panel(parent: Element, title: string) {
  const d = add(parent, 'details')
  add(d, 'summary', title)
  return d
}
function save() {
  try {
    localStorage.setItem(prefix, JSON.stringify({ index, slots }))
    status.textContent = 'Saved in this browser'
  } catch {
    status.textContent = 'Session only'
  }
}
function create(
  world: World,
  care?: Care,
  course?: typeof training,
  machine?: typeof equipment,
  pantry?: typeof plan,
) {
  slots.push({ world, care, course, machine, pantry, path: [], note: '' })
  index = slots.length - 1
  render()
}
function settings(w: World) {
  const box = panel(main, 'Names and simulation settings')
  const form = add(box, 'form')
  let group: HTMLElement = form
  const groups: Partial<Record<keyof Settings, string>> = {
    ready: 'Compost and travel · spoilers',
    earlyYear: 'Orchard',
    width: 'Access',
    hours: 'Power and equipment · spoilers',
    checkMin: 'Time costs',
  }
  const inputs = new Map<keyof Settings, HTMLInputElement>()
  const care = { ...(run().care ?? defaults) }
  const course = { ...(run().course ?? training) }
  const learning = start === 'rota' || start === 'bees'
  const machine = { ...(run().machine ?? equipment) }
  const harvest = ['kitchen', 'orchard', 'compost'].includes(start)
  const pantry = { ...(run().pantry ?? plan) }
  if (harvest || start === 'pantry') {
    const options = panel(form, 'Winter fruit')
    for (const k of Object.keys(pantryLabels) as (keyof typeof plan)[]) {
      if (k === 'opening' && start !== 'pantry') continue
      const input = add(add(options, 'label', pantryLabels[k]), 'input')
      input.type = 'number'
      input.min = ['monthly', 'price'].includes(k) ? '1' : '0'
      input.max = '10000'
      input.required = true
      input.value = String(pantry[k])
      input.oninput = () => (pantry[k] = input.valueAsNumber)
    }
  }
  if (harvest) {
    const options = panel(form, 'Harvest week')
    for (const k of Object.keys(kitchenLabels) as (keyof typeof equipment)[]) {
      const input = add(add(options, 'label', kitchenLabels[k]), 'input')
      input.type = 'number'
      input.min = k === 'occupied' ? '0' : '1'
      input.max = k === 'occupied' ? '100000' : '10000'
      input.required = true
      input.value = String(machine[k])
      input.oninput = () => (machine[k] = input.valueAsNumber)
    }
  }
  if (learning) {
    const options = panel(form, 'Apprenticeship')
    for (const k of Object.keys(courseLabels) as (keyof typeof training)[]) {
      const input = add(add(options, 'label', courseLabels[k]), 'input')
      input.type = 'number'
      input.min = '1'
      input.max = k === 'weeks' ? '52' : '10000'
      input.required = true
      input.value = String(course[k])
      input.oninput = () => (course[k] = input.valueAsNumber)
    }
    const times = panel(form, 'Time costs in minutes')
    for (const k of Object.keys(care) as (keyof Care)[]) {
      const input = add(add(times, 'label', labels[k]), 'input')
      input.type = 'number'
      input.min = '1'
      input.max = '10000'
      input.required = true
      input.value = String(care[k])
      input.oninput = () => (care[k] = input.valueAsNumber)
    }
  }
  for (const k of keys) {
    if (
      start === 'pantry' &&
      ![
        'player',
        'village',
        'river',
        'neighbour',
        'grower',
        'trip',
        'checkMin',
        'helpMin',
      ].includes(k)
    )
      continue
    if (
      start === 'kitchen' &&
      ![
        'player',
        'village',
        'neighbour',
        'grower',
        'river',
        'earlyTree',
        'lateTree',
        'yieldKg',
        'capacity',
        'trip',
        'helpMin',
        'helpKg',
        'checkMin',
        'pickMin',
      ].includes(k)
    )
      continue
    if (learning && !['player', 'village', 'river', 'neighbour', 'grower', 'helpMin'].includes(k))
      continue
    if (start !== 'pantry' && start !== 'kitchen' && groups[k]) group = panel(form, groups[k]!)
    const label = add(
      group,
      'label',
      start === 'kitchen'
        ? ((
            {
              capacity: 'Winter store · kg',
              helpKg: 'Shared per pickup · kg',
              checkMin: 'Handover · min',
            } as Partial<Record<keyof Settings, string>>
          )[k] ?? fields[k])
        : fields[k],
    )
    const input = add(label, 'input')
    const v = w.settings[k]
    input.value = String(v)
    input.required = true
    if (typeof v === 'number') {
      const [lo, hi] = bounds(k)
      input.type = 'number'
      input.min = String(lo)
      input.max = String(hi)
    } else input.maxLength = 48
    inputs.set(k, input)
  }
  add(form, 'small', 'Keeps the terrain and weather. Your original world stays in the list.')
  const error = add(form, 'p')
  error.setAttribute('role', 'alert')
  add(form, 'button', 'Start a custom copy', 'primary').type = 'submit'
  form.onsubmit = (e) => {
    e.preventDefault()
    const changes = Object.fromEntries(
      Array.from(inputs, ([k, input]) => [
        k,
        input.type === 'number' ? input.valueAsNumber : input.value.trim(),
      ]),
    )
    try {
      const custom = configure(w, changes)
      if (harvest && machine.occupied > custom.settings.capacity)
        throw Error('Already used space exceeds storage capacity.')
      create(
        custom,
        learning ? care : undefined,
        learning ? course : undefined,
        harvest ? machine : undefined,
        harvest || start === 'pantry' ? pantry : undefined,
      )
    } catch (err) {
      error.textContent = (err as Error).message
    }
  }
}
function render() {
  const { world: w, path, note } = run()
  const c = w.settings
  const p = simulate(run())
  menu.replaceChildren()
  slots.forEach(
    (s, i) => (add(menu, 'option', i + 1 + ' · ' + s.world.settings.village).value = String(i)),
  )
  menu.selectedIndex = index
  document.querySelector('h1')!.textContent = document.title =
    p.stage === 'pantry'
      ? 'Fruit Through Winter'
      : p.stage === 'kitchen'
        ? 'Harvest Week'
        : p.stage === 'bees'
          ? 'Before the First Hive'
          : p.stage === 'rota'
            ? 'A Weekend Away'
            : stages[p.stage]
  document.querySelector('#time')!.textContent =
    c.player + ' · ' + p.minutes + ' min · ' + p.spent + ' zł'
  main.replaceChildren()
  const map = panel(main, c.village + ' · Map and history')
  map.append(landscape(w))
  add(
    map,
    'small',
    'River ' +
      c.river +
      ' · 1 Home · 2 Orchard · 3 Greenhouse · 4 Shop · 5 ' +
      c.grower +
      ' · 6 ' +
      c.neighbour,
  )
  const past = panel(map, 'The last ten years')
  for (const event of w.history)
    add(past, 'p', -event.year + (event.year === -1 ? ' year' : ' years') + ' ago · ' + event.event)
  add(
    past,
    'small',
    'Route · ' +
      w.distance +
      ' tiles · Damaged sections · ' +
      w.rough +
      ' · Round trip to shop · ' +
      c.trip +
      ' min',
  )
  const box = add(main, 'aside')
  box.setAttribute('aria-live', 'polite')
  if (!p.done) {
    add(box, 'strong', p.title)
    add(box, 'p', p.log.at(-1)!)
    for (const f of p.facts) add(box, 'small', f)
  } else {
    add(box, 'strong', p.summary[0])
    for (const s of p.summary.slice(1)) add(box, 'p', s)
  }
  if (p.stage === 'pantry' && p.rows.length) {
    const ledger = panel(main, 'Monthly fruit ledger')
    for (const row of p.rows) {
      add(ledger, 'p', row.month + ' · ' + row.open + ' kg → ' + row.close + ' kg')
      add(
        ledger,
        'small',
        row.used +
          ' used · ' +
          row.lost +
          ' lost · ' +
          row.traded +
          ' traded · ' +
          row.bought +
          ' bought · ' +
          row.gap +
          ' unmet',
      )
    }
  }
  if (p.stage === 'kitchen' && !p.done) {
    if (!path.length || path.at(-1) === 'kitchen') {
      const guess = panel(main, 'My prediction')
      const form = add(guess, 'form')
      const input = add(
        add(form, 'label', 'How many of the ' + p.harvest + ' kg will I store?'),
        'input',
      )
      input.type = 'number'
      input.required = true
      input.min = '0'
      input.max = String(p.harvest)
      add(form, 'button', 'Write it down').type = 'submit'
      form.onsubmit = (e) => {
        e.preventDefault()
        path.push('forecast:' + input.valueAsNumber)
        render()
      }
    }
    const sheet = panel(main, 'Fruit ledger · ' + p.harvest + ' kg this week')
    add(
      sheet,
      'p',
      p.stored +
        ' kg stored · ' +
        p.eaten +
        ' eaten · ' +
        p.given +
        ' shared · ' +
        p.lost +
        ' lost',
    )
    add(sheet, 'small', p.queue + ' kg waiting · ' + p.future + ' kg still to come')
  }
  if (p.stage === 'rota') {
    const sheet = panel(main, 'My week · morning / evening')
    for (const line of p.lines) add(sheet, 'p', line)
    for (const detail of p.details) add(sheet, 'small', detail)
  }
  const extras = document.createElement('details')
  add(extras, 'summary', 'Other plans')
  for (const a of p.actions) {
    const other = p.stage === 'bees' && ['buy', 'consult', 'rest', 'wait'].includes(a.id)
    const b = add(other ? extras : main, 'button', a.label, a.id === 'next' ? 'primary' : '')
    if (a.minutes) add(b, 'small', a.minutes + ' min')
    b.onclick = () => {
      path.push(a.id)
      render()
    }
  }
  if (extras.childElementCount > 1) main.append(extras)
  const gen = panel(main, 'New world · Seed ' + w.seed)
  const form = add(gen, 'form')
  const seed = add(add(form, 'label', 'World seed'), 'input')
  seed.required = true
  seed.maxLength = 80
  seed.value = w.seed
  add(form, 'small', 'Reuse a seed for the original landscape. A new run keeps the previous save.')
  add(form, 'button', 'Generate a new world', 'primary').type = 'submit'
  form.onsubmit = (e) => {
    e.preventDefault()
    if (seed.value.trim()) create(generate(seed.value))
  }
  const diary = panel(main, 'Diary and my notes')
  for (const line of p.log) add(diary, 'p', line)
  const text = add(add(diary, 'label', 'What should I remember?'), 'textarea')
  text.value = note
  text.oninput = () => {
    run().note = text.value
    save()
  }
  if (p.history.length) {
    const ledger = panel(main, 'Time and spending')
    for (const a of p.history)
      if (a.id !== 'next' || start === 'rota')
        add(ledger, 'p', a.label + ' · ' + a.minutes + ' min · ' + a.spent + ' zł')
  }
  main.append(gen)
  settings(w)
  const info = panel(main, 'Simulation assumptions')
  add(
    info,
    'p',
    p.stage === 'pantry'
      ? 'This tracks fruit only, in kilograms of incoming fruit. The winter budget is separate. Shop purchases and exchanges go directly to meals.'
      : p.stage === 'kitchen'
        ? 'Each load takes the same time. Older fruit goes first. The queue limit is a game rule, not food safety guidance. All amounts count kilograms of incoming fruit.'
        : p.stage === 'bees'
          ? 'A planning exercise. The grower teaches on free Saturday mornings. Rain delays travel. Calls reveal availability. AI uses only your diary.'
          : start === 'rota'
            ? 'A desk rehearsal only. Two visits per day are fictional. Check actual care requirements locally. The planner fills the most visits first, then minimises helper time.'
            : 'This fictional village is generated from the seed. Place names are invented. Terrain and past storms affect travel. Seasonal yields vary by year. Earlier chapters carry into later ones when played together.',
  )
  add(
    info,
    'p',
    p.stage === 'pantry'
      ? 'Storm losses, demand and prices are fictional. Time renews monthly. A neighbour can exchange surplus once per month if their calendar permits.'
      : p.stage === 'kitchen'
        ? 'Picking time is booked once. Chores reduce daily time. The orchard capacity is the total store for this week. Fruit left on Sunday stays unallocated.'
        : p.stage === 'bees'
          ? 'Fictional times and prices. Two lessons and a conversation unlock more study. They do not qualify you to keep bees. Only the last rota favour carries over.'
          : start === 'rota'
            ? 'Each visit needs a round trip. Rain, bridge damage and other commitments use up time. Each helper used earns one favour. Time includes projected work once you keep a plan.'
            : 'The orchard planting deadline is a household plan. The irrigation and circulation exercises share one outage. The output estimate scales with available energy and ignores equipment wear and biology. Figures are game assumptions.',
  )
  save()
  scrollTo(0, 0)
}
try {
  const saved = JSON.parse(localStorage.getItem(prefix) ?? 'null')
  if (saved && saved.slots[saved.index]) {
    for (const s of saved.slots) simulate(s)
    slots = saved.slots
    index = saved.index
  }
} catch {
  status.textContent = 'Could not read saves'
}
menu.onchange = () => {
  index = menu.selectedIndex
  render()
}
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (!confirm('Clear this run and its notes?')) return
  run().path = []
  run().note = ''
  render()
}
if (slots.length) render()
else create(generate(start === 'rota' ? 'spring 2' : 'Lublin-17'))
