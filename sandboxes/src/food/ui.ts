import {
  review,
  act,
  begin,
  crops,
  foods,
  harvest,
  homes,
  months,
  need,
  options,
  project,
  run,
  space,
  totals,
  type Action,
  type Home,
  type State,
  type Row,
} from './model.ts'
const main = document.querySelector('main')!
const menu = document.querySelector('select')!
const status = document.querySelector('#status')!
type Page = { state: State; note: string }
const pages = new Map<Home, Page>()
let page: Page
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const el = document.createElement(tag)
  el.textContent = text
  el.className = cls
  parent.append(el)
  return el
}
function persist() {
  const { state, note } = page
  pages.set(state.home, page)
  try {
    localStorage.setItem('pantry-v1-' + state.home, JSON.stringify({ path: state.path, note }))
    localStorage.setItem('pantry-active', state.home)
    status.textContent = 'Saved in this browser'
  } catch {
    status.textContent = 'This session only'
  }
}
function open(home: Home) {
  menu.value = home
  page = pages.get(home) ?? { state: begin(home), note: '' }
  if (!pages.has(home)) {
    try {
      const old = JSON.parse(localStorage.getItem('pantry-v1-' + home) ?? 'null')
      if (old) page = { state: run(home, old.path), note: old.note }
    } catch {
      status.textContent = 'Save unavailable'
    }
  }
  persist()
  render()
  scrollTo(0, 0)
}
function addAction(parent: Element, id: Action, label: string, cls = '') {
  const btn = add(parent, 'button', label, cls)
  btn.disabled = !options(page.state).includes(id)
  btn.onclick = () => {
    page.state = act(page.state, id)
    persist()
    render()
    if (['start', 'next', 'year', 'replan'].includes(id)) scrollTo(0, 0)
  }
  return btn
}
function details(parent: Element, label: string) {
  const d = add(parent, 'details')
  add(d, 'summary', label)
  return d
}
function row(table: Element, values: (string | number)[], head = false) {
  const tr = add(table, 'tr')
  for (const v of values) add(tr, head ? 'th' : 'td', String(v))
}
function chart(parent: Element, rows: Row[]) {
  const bars = rows
    .map((r, i) => {
      const t = totals([r])
      const h = (80 * t.used) / (t.used + t.bought)
      return `<g transform="translate(${i * 30} 0)">
 <title>${months[r.index % 12]} · ${t.used} kg grown, ${t.bought} kg bought</title>
 <rect x="4" y="6" width="23" height="80" rx="2" fill="#d7a37c"/>
 <rect x="4" y="${86 - h}" width="23" height="${h}" fill="#50754a"/>
 <text x="15.5" y="102" text-anchor="middle">${months[r.index % 12].slice(0, 3)}</text></g>`
    })
    .join('')
  parent.insertAdjacentHTML(
    'beforeend',
    `<svg viewBox="0 0 360 110" role="img" aria-label="Monthly household supply by weight" font-family="system-ui" font-size="12" fill="#594e3b">${bars}</svg>`,
  )
  add(parent, 'small', 'Green · garden. Ochre · groceries. Share by weight.')
}
function summary(parent: Element, rows: Row[]) {
  const t = totals(rows)
  const box = add(parent, 'div', '', 'metrics')
  for (const [name, value] of [
    ['Bought', t.bought + ' kg'],
    ['Shop cost', t.cost + ' zł'],
    ['Lost', t.lost + ' kg'],
  ]) {
    const item = add(box, 'div')
    add(item, 'small', name)
    add(item, 'strong', value)
  }
  const pct = (v: number, total: number) => Math.round((v / total) * 100) + '%'
  add(
    parent,
    'p',
    'The garden supplied ' +
      pct(t.kcal, t.totalKcal) +
      ' of the energy and ' +
      pct(t.protein, t.totalProtein) +
      ' of the protein in these four foods.',
  )
}
function breakdown(parent: Element, rows: Row[], label: string) {
  add(parent, 'h2', label)
  const table = add(parent, 'table')
  row(table, ['kg', 'Crop', 'Used', 'Bought', 'Lost', 'Left'], true)
  for (const crop of crops) {
    const f = review(rows, crop)
    row(table, [foods[crop].name, f.harvest, f.used, f.bought, f.lost, f.left])
  }
}
function monthText(r: Row) {
  const t = totals([r])
  if (r.index === 0)
    return 'I carried the groceries home in the rain. I started with empty shelves. A harvest later in the year won’t pay for March.'
  if (t.harvest)
    return (
      'I brought in ' +
      t.harvest +
      ' kg. ' +
      (t.lost
        ? 'I lost ' + t.lost + ' kg to processing, spoilage or a lack of space.'
        : 'Everything fit in storage.')
    )
  if (t.lost)
    return (
      'I cleared ' +
      t.lost +
      ' kg of spoiled food out of the store. I had counted on it lasting longer.'
    )
  if (!t.used) return 'The shelves were empty. The whole basket came from the shop.'
  if (!t.bought) return 'For once I could cross all four foods off the shopping list.'
  return 'I used ' + t.used + ' kg from the garden and bought another ' + t.bought + ' kg.'
}
function render() {
  const s = page.state
  main.replaceChildren()
  const home = homes[s.home]
  const planning = !s.history.length
  const rows = planning ? project(s) : s.history
  const grid = add(main, 'div', '', 'grid')
  const left = add(grid, 'section'),
    right = add(grid, 'section')
  if (planning) {
    add(
      left,
      'aside',
      s.audited
        ? 'I reconciled the cupboards, gifts and kitchen scraps. I’ll plan around what went into meals.'
        : 'I kept a month of grocery receipts. If I grow that much, can I stop buying these four foods?',
    )
    if (!s.audited) addAction(left, 'audit', 'Check the cupboards, gifts and waste')
    add(left, 'h2', space(s) + ' of ' + home.beds + ' beds free · 10 m² each')
    for (const c of crops) {
      const f = foods[c]
      const item = add(left, 'div', '', 'crop')
      const label = add(item, 'div', f.name)
      add(label, 'small', need(s, c) + ' kg / month · ' + harvest(s, c) + ' kg crop')
      const controls = add(item, 'span')
      const dec = addAction(controls, ('-' + c) as Action, '−')
      dec.setAttribute('aria-label', 'Remove ' + f.name)
      add(controls, 'strong', String(s.beds[c]))
      addAction(controls, ('+' + c) as Action, '+').setAttribute('aria-label', 'Add ' + f.name)
    }
    add(
      left,
      'small',
      'Plan repeats each year. Planting area · ' + (home.beds - space(s)) * 10 + ' m².',
    )
    if (s.beds.potato || s.beds.carrot || s.cellar)
      addAction(
        left,
        s.cellar ? 'basic' : 'cellar',
        s.cellar ? 'Use basic shelves instead' : 'Set up cellar storage for roots',
      )
    if (s.beds.tomato || s.preserve)
      addAction(
        left,
        s.preserve ? 'fresh' : 'preserve',
        s.preserve ? 'Keep tomatoes fresh only' : 'Preserve surplus tomatoes',
      )
    add(right, 'h2', 'Year one · ' + (s.audited ? 'meal log' : 'receipt estimate'))
    chart(right, rows.slice(0, 12))
    summary(right, rows.slice(0, 12))
    add(
      right,
      'small',
      'Year two estimate · ' + totals(rows.slice(12)).bought + ' kg purchased after carryover.',
    )
    if (s.previous)
      add(
        right,
        'p',
        'Last run · ' +
          s.previous.bought +
          ' kg bought over two years. Current forecast · ' +
          totals(rows).bought +
          ' kg.',
      )
    addAction(right, 'start', 'Plant and begin March →', 'primary')
    add(
      right,
      'small',
      'Starting fixes the plan for two years and checks actual consumption against the pantry.',
    )
  } else {
    const r = rows.at(-1)!
    const t = totals([r])
    add(left, 'h2', months[r.index % 12] + ' · Year ' + (r.index < 12 ? 1 : 2))
    add(left, 'aside', monthText(r))
    const table = add(left, 'table')
    row(table, ['kg', 'Picked', 'Used¹', 'Bought', 'Lost', 'Left'], true)
    for (const c of crops) {
      const f = r.foods[c]
      row(table, [foods[c].name, f.harvest, f.used, f.bought, f.lost, f.close])
    }
    add(left, 'small', '¹ Used from home stock. Shopping this month · ' + t.cost + ' zł.')
    if (rows.length < 24) {
      addAction(left, 'next', 'Continue to ' + months[rows.length % 12] + ' →', 'primary')
      addAction(left, 'year', 'Finish this growing year')
    }
    addAction(
      left,
      'replan',
      rows.length < 24 ? 'Return to planning and restart March' : 'Revise the plan and compare',
    )
    add(right, 'h2', rows.length > 12 ? 'Year two · monthly supply' : 'Year one · monthly supply')
    const current = rows.slice(r.index < 12 ? 0 : 12)
    chart(right, current)
    add(
      right,
      'h2',
      rows.length === 24 ? 'Two years in the kitchen' : 'Totals from the first March',
    )
    summary(right, rows)
    if (rows.length >= 12) {
      const first = totals(rows.slice(0, 12))
      add(
        right,
        'p',
        'I expected to buy ' +
          s.estimate!.bought +
          ' kg in year one. I bought ' +
          first.bought +
          ' kg.',
      )
      if (rows.length === 24)
        add(
          right,
          'p',
          'Year two needed ' +
            totals(current).bought +
            ' kg from the shop. ' +
            (s.previous ? 'Last run I bought ' + s.previous.bought + ' kg across both years.' : ''),
        )
    }
    const log = details(main, 'Diary · ' + rows.length + ' months')
    for (const history of rows) {
      add(log, 'h2', months[history.index % 12] + ' · Year ' + (history.index < 12 ? 1 : 2))
      add(log, 'p', monthText(history))
    }
  }
  if (planning || rows.length >= 12) {
    const panel = planning ? details(main, 'Compare projected crop balances') : main
    breakdown(panel, rows.slice(0, 12), 'Year one · food balance')
    if (rows.length > 12)
      breakdown(
        panel,
        rows.slice(12),
        'Year two · food balance' + (rows.length < 24 ? ' so far' : ''),
      )
    add(
      panel,
      'small',
      'Used means homegrown food eaten. Left means usable stock at the end of the period. Year two begins with year one’s remaining stock.',
    )
  }
  const basket = details(
    main,
    s.audited ? 'Monthly household food log · kg' : 'Grocery receipts · kg',
  )
  const table = add(basket, 'table')
  row(
    table,
    s.audited ? ['Food', 'Start', 'Buy', 'Left', 'Gifts', 'Waste', 'Ate'] : ['Food', 'Bought'],
    true,
  )
  for (const c of crops) {
    const f = foods[c]
    row(
      table,
      s.audited
        ? [f.name, ...f.basket.map((v) => v * home.people), need(s, c)]
        : [f.name, need(s, c)],
    )
  }
  if (s.audited)
    add(
      basket,
      'small',
      'Opening stock + purchases − closing stock − gifts given − waste. The same month repeats for this exercise.',
    )
  const label = add(main, 'label')
  add(label, 'h2', 'My notes')
  const note = add(label, 'textarea')
  note.rows = 2
  note.value = page.note
  note.placeholder = 'What would I change before planting again?'
  note.oninput = () => {
    page.note = note.value
    persist()
  }
  const info = details(main, 'Inspect yields, storage and food values')
  const values = add(info, 'table')
  row(values, ['Food', 'Pick', 'kg/bed', 'zł/kg', 'kcal/kg', 'Protein¹'], true)
  for (const c of crops) {
    const f = foods[c]
    row(values, [f.name, months[f.month].slice(0, 3), f.yield, f.price, f.kcal, f.protein])
  }
  add(
    info,
    'p',
    '¹ Grams per kg. The food values are rounded practice figures for ingredient weights, including beans weighed dry. The percentages refer only to the logged four-food basket. A complete diet and individual nutritional needs are outside this exercise.',
  )
  add(
    info,
    'p',
    'First year starts empty. Oldest stock goes first. Every shortfall is purchased. A poor harvest yields 65% of the usual crop, rounded down across beds of each type. No substitution between foods.',
  )
  add(
    info,
    'p',
    'Basic shelves hold 80 kg of potatoes and 36 kg of carrots for three months including harvest. The cellar doubles capacity and extends life to nine and six months respectively. Dry beans last 15 months, up to 24 kg. Preserving tomatoes keeps 80% of surplus rounded down, up to 16 kg, for ten months. Fresh surplus is lost.',
  )
  add(
    info,
    'p',
    'All yields, prices and storage outcomes are illustrative. Soil, labor, weather variation, seed, processing costs and cooking changes are omitted.',
  )
}
for (const [id, data] of Object.entries(homes)) add(menu, 'option', data.name).value = id
menu.onchange = () => open(menu.value as Home)
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (!confirm('Clear the plan and notes for this household?')) return
  const home = page.state.home
  page = { state: begin(home), note: '' }
  persist()
  render()
  scrollTo(0, 0)
}
let initial: Home = 'solo'
try {
  const last = localStorage.getItem('pantry-active')
  if (last && Object.hasOwn(homes, last)) initial = last as Home
} catch {}
open(initial)
