import {
  act,
  begin,
  choices,
  ending,
  fit,
  frames,
  run,
  sites,
  unused,
  volume,
  type Action,
  type Site,
  type State,
} from './model.ts'
import { plan } from './plan.ts'

const main = document.querySelector('main')!
const menu = document.querySelector('select')!
const status = document.querySelector('#status')!
type Page = { state: State; notes: string }
const pages = new Map<Site, Page>()
let page: Page
let piece = 0
let mark = 0

function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = cls
  parent.append(node)
  return node
}
function persist() {
  const site = page.state.site
  pages.set(site, page)
  try {
    localStorage.setItem(
      'bed-v1-' + site,
      JSON.stringify({ path: page.state.path, notes: page.notes }),
    )
    localStorage.setItem('bed-active', site)
    status.textContent = 'Saved in this browser'
  } catch {
    status.textContent = 'This session only'
  }
}
function openSite(site: Site) {
  menu.value = site
  page = pages.get(site) ?? { state: begin(site), notes: '' }
  if (!pages.has(site)) {
    try {
      const saved = JSON.parse(localStorage.getItem('bed-v1-' + site) ?? 'null')
      if (saved) page = { state: run(site, saved.path), notes: saved.notes }
    } catch {
      status.textContent = 'Save unavailable'
    }
  }
  piece = 0
  mark = 0
  persist()
  render()
  scrollTo(0, 0)
}
function choose(id: Action) {
  page.state = act(page.state, id)
  mark = 0
  if (id.startsWith('cut:') || id === 'board') {
    const actions = choices(page.state)
    piece = page.state.pieces.findIndex((_, i) =>
      actions.some((a) => a.startsWith('cut:' + i + ':')),
    )
  }
  persist()
  render()
  document.querySelector('aside')?.scrollIntoView({ block: 'nearest' })
}
function button(parent: Element, id: Action, title: string, detail = '', cls = '') {
  const item = add(parent, 'button', title, cls)
  if (detail) add(item, 'small', detail)
  item.onclick = () => choose(id)
  return item
}
function bench(root: Element, s: State, actions: Action[]) {
  add(root, 'h2', 'Stock · choose a piece')
  s.pieces.forEach((length, i) => {
    const row = add(root, 'button', '', 'stock')
    add(row, 'i').style.width = length / 18 + '%'
    add(row, 'span', '#' + (i + 1) + ' · ' + length + ' mm')
    if (i === piece && mark) {
      const line = add(row, 'em')
      line.style.cssText =
        'position:absolute;top:3px;bottom:3px;border-left:3px dashed #822f1e;left:' +
        mark / 18 +
        '%'
    }
    const usable = actions.some((id) => id.startsWith('cut:' + i + ':'))
    row.disabled = !usable
    row.setAttribute('aria-pressed', String(i === piece && usable))
    add(
      row,
      'span',
      !usable ? (length < 450 ? 'Scrap' : 'Keep') : i === piece ? 'Selected' : 'Select',
    )
    row.onclick = () => {
      piece = i
      mark = 0
      render()
    }
  })
  const cuts = actions.filter((id) => id.startsWith('cut:' + piece + ':'))
  if (!cuts.length) return
  add(root, 'h2', 'Mark piece ' + (piece + 1) + ' · mm')
  const marks = add(root, 'div', '', 'marks')
  for (const id of cuts) {
    const mm = Number(id.split(':')[2])
    const option = add(marks, 'button', String(mm))
    option.setAttribute('aria-pressed', String(mark === mm))
    option.onclick = () => {
      mark = mm
      render()
    }
  }
  if (mark) {
    const knows = s.path.includes('kerf') || s.sawdust > 0
    add(
      root,
      'small',
      knows
        ? 'After cutting, ' + (s.pieces[piece] - mark - 3) + ' mm will remain.'
        : 'The pencil mark is reversible. The cut is permanent.',
    )
    button(
      root,
      `cut:${piece}:${mark}`,
      'Cut piece ' + (piece + 1) + ' at ' + mark + ' mm',
      '8 min',
      'primary cut',
    )
  } else add(root, 'small', 'Choose a mark to preview a cut.')
}
function render() {
  const s = page.state
  const actions = choices(s)
  const result = ending(s)
  main.replaceChildren()
  if (!s.path.length)
    add(
      main,
      'p',
      'I sketched a 1,200 × 600 mm bed. Two boards, four sides. It looked easy over breakfast.',
    )
  const stats = add(main, 'div', '', 'stats')
  for (const text of [
    s.minutes + ' min spent',
    s.money + ' zł left',
    s.soil + ' L soil',
    s.sawdust + ' mm lost',
  ])
    add(stats, 'span', text)
  const last = add(main, 'aside')
  last.setAttribute('aria-live', 'polite')
  if (result) {
    add(last, 'h3', result)
    add(
      last,
      'p',
      'I spent ' +
        (36 - s.money) +
        ' zł and made ' +
        s.sawdust / 3 +
        ' cuts. ' +
        (s.path.includes('undoJoints') ? 'I had to dismantle the frame. ' : '') +
        (s.path.includes('board')
          ? 'I needed another board.'
          : 'I stayed with the two original boards.'),
    )
  } else
    add(
      last,
      'p',
      s.log.at(-1) ?? 'I can start cutting, measure the site or spend a few minutes on the plan.',
    )
  const grid = add(main, 'div', '', 'grid')
  const left = add(grid, 'section')
  const right = add(grid, 'section')
  add(left, 'h2', s.joined ? 'Assembled frame' : s.preview ? 'Dry fit' : 'Site plan')
  left.insertAdjacentHTML('beforeend', plan(s))
  if (!result) {
    if (s.joined) {
      if (!fit(s, s.joined))
        add(left, 'p', 'The frame is too big. I need to take it apart before trimming.')
      else if (!actions.includes('fill'))
        add(
          left,
          'p',
          'I’m short by ' +
            (volume(s.joined) - s.soil) +
            ' L. ' +
            (s.money < 12 ? 'I can try a smaller frame or stop here.' : ''),
        )
      else button(left, 'fill', 'Fill the bed · ' + volume(s.joined) + ' L', '30 min', 'primary')
      button(left, 'undoJoints', 'Take the frame apart', '25 min')
    } else {
      for (const f of frames(s)) {
        const label = f.replace('x', ' + ') + ' mm'
        if (actions.includes(`try:${f}`)) button(left, `try:${f}`, 'Dry fit · ' + label, '10 min')
        button(left, `join:${f}`, 'Fasten · ' + label, '30 min', 'primary')
      }
      if (!frames(s).length) add(left, 'small', 'I need two matching rails and two matching ends.')
    }
    if (
      !s.path.includes('joint') ||
      !s.path.includes('plan') ||
      !s.path.includes('measure') ||
      !s.path.includes('kerf')
    )
      add(left, 'h2', 'Before I go further')
    for (const [id, label, time] of [
      ['measure', 'Measure the ground', 10],
      ['joint', 'Sketch a corner joint', 10],
      ['kerf', 'Measure a test cut on scrap', 5],
      ['plan', 'Read about estimating soil', 10],
    ] as const)
      if (actions.includes(id)) button(left, id, label, time + ' min')
    if (s.path.includes('joint')) {
      add(left, 'h2', 'Corner detail · top view')
      left.insertAdjacentHTML(
        'beforeend',
        `<svg viewBox="0 0 355 102" role="img" aria-label="Two 25 mm side rails with a shorter end board between them" fill="#513d2c" font-size="13" font-family="system-ui">
 <g fill="#dbb480" stroke="#896039"><rect x="16" y="10" width="15" height="80"/><rect x="324" y="10" width="15" height="80"/><rect x="31" y="10" width="293" height="15"/></g>
 <path d="M32 43h291m-284-4-7 4 7 4m277-8 7 4-7 4" stroke="#71492c" fill="none"/>
 <text x="177" y="61" text-anchor="middle">End = outside width − 50 mm</text>
 <text x="177" y="81" text-anchor="middle">25 mm per rail</text></svg>`,
      )
    }
    if (!s.joined) bench(right, s, actions)
    add(right, 'h2', 'Supplies')
    if (actions.includes('soil')) button(right, 'soil', 'Buy 25 L of soil · 12 zł', '25 min')
    if (actions.includes('board')) button(right, 'board', 'Buy a 1,800 mm board · 24 zł', '35 min')
    if (!actions.includes('board') && !actions.includes('soil'))
      add(right, 'p', 'I have no budget left for supplies.')
    button(right, 'stop', 'Set the project aside', 'End run')
  } else {
    add(right, 'h2', 'What remained')
    add(right, 'p', 'Soil left over · ' + s.soil + ' L')
    const leftovers = unused(s)
    add(right, 'p', 'Unused pieces · ' + (leftovers.length ? leftovers.join(', ') + ' mm' : 'none'))
    add(right, 'button', 'Try the next site →', 'primary').onclick = () => {
      const ids = Object.keys(sites) as Site[]
      openSite(ids[(ids.indexOf(s.site) + 1) % ids.length])
    }
  }
  const label = add(main, 'label')
  add(label, 'h2', 'My cutting list')
  const note = add(label, 'textarea')
  note.placeholder = 'Which pieces can come from the same board?'
  note.rows = 2
  note.value = page.notes
  note.oninput = () => {
    page.notes = note.value
    persist()
  }
  const diary = add(main, 'details')
  add(diary, 'summary', 'Diary · ' + s.log.length + ' entries')
  for (const text of s.log) add(diary, 'p', text)
  const assumptions = add(main, 'details')
  add(assumptions, 'summary', 'Inspect assumptions · spoilers')
  add(
    assumptions,
    'p',
    'Each 25 mm thick rail runs the full outside length. Ends fit between rails. The frame uses two equal rails of at least 1,000 mm and two equal ends of 450–600 mm. Marks are preset. Every cut consumes 3 mm. A joined frame must be dismantled before more cuts.',
  )
  add(
    assumptions,
    'p',
    'The model assumes square ends, reusable fasteners, a level site and 150 mm of soil, rounded up to whole litres. Costs and times are fictional. It omits tool operation, structural design, drainage and soil settlement.',
  )
}
for (const [id, data] of Object.entries(sites)) add(menu, 'option', data.name).value = id
menu.onchange = () => openSite(menu.value as Site)
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (!confirm('Reset this site, including its cuts and notes?')) return
  const site = page.state.site
  page = { state: begin(site), notes: '' }
  piece = 0
  mark = 0
  persist()
  render()
  scrollTo(0, 0)
}
let initial: Site = 'yard'
try {
  const site = localStorage.getItem('bed-active')
  if (site && Object.hasOwn(sites, site)) initial = site as Site
} catch {}
openSite(initial)
