import {
  actions,
  act,
  begin,
  choices,
  options,
  order,
  price,
  review,
  run,
  sites,
  type Site,
  type State,
} from './model.ts'
const main = document.querySelector('main')!
const menu = document.querySelector('select')!
const status = document.querySelector('#status')!
type Session = { p: State; note: string; buy?: number }
const sessions = new Map<Site, Session>()
let current: Session
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const el = document.createElement(tag)
  el.textContent = text
  el.className = cls
  parent.append(el)
  return el
}
function save() {
  const { p, note, buy } = current
  sessions.set(p.site, current)
  try {
    localStorage.setItem('crate-v1-' + p.site, JSON.stringify({ path: p.path, note, buy }))
    localStorage.setItem('crate-site', p.site)
    status.textContent = 'Saved in this browser'
  } catch {
    status.textContent = 'Session only'
  }
}
function load(site: Site) {
  menu.value = site
  current = sessions.get(site) ?? { p: begin(site), note: '' }
  if (!sessions.has(site))
    try {
      const data = JSON.parse(localStorage.getItem('crate-v1-' + site) ?? 'null')
      if (data) current = { p: run(site, data.path), note: data.note, buy: data.buy }
    } catch {
      status.textContent = 'Save unavailable'
    }
  render()
}
function render() {
  const { p, buy } = current
  save()
  main.replaceChildren()
  const a = p.answer
  document.querySelector('#time')!.textContent =
    buy === undefined
      ? '48 kg of apples · Shop closes in ' + p.left + ' min'
      : 'That evening · Packing the apples'
  const box = add(main, 'aside')
  box.setAttribute('aria-live', 'polite')
  if (buy !== undefined) {
    const [result, ...lines] = review(order(p, buy))
    add(box, 'strong', result)
    for (const line of lines) add(main, 'p', line)
    const keys = Object.keys(sites) as Site[]
    const next = keys[(keys.indexOf(p.site) + 1) % keys.length]
    add(main, 'button', 'Open ' + sites[next].name + ' →', 'primary').onclick = () => load(next)
  } else {
    add(box, 'strong', 'AI suggests buying ' + a.buy + ' crates · ' + a.buy * price + ' zł')
    add(
      box,
      'p',
      '48 kg ÷ ' + a.capacity + ' kg = ' + a.total + ' crates. You have ' + a.count + '.',
    )
    if (p.path.includes('sources') || p.path.includes('ask')) {
      add(
        box,
        'small',
        'Weight from ' +
          (p.used.capacity ? 'your test' : 'catalogue') +
          ' · Count from ' +
          (p.used.count ? 'your count' : 'last autumn'),
      )
    }
    if (p.path.length) add(main, 'p', p.log.at(-1)!)
    if (p.notes.capacity || p.notes.count) {
      const facts = []
      if (p.notes.capacity)
        facts.push(p.notes.capacity + ' kg per crate' + (p.attached.capacity ? ' ✓ attached' : ''))
      if (p.notes.count)
        facts.push(p.notes.count + ' empty' + (p.attached.count ? ' ✓ attached' : ''))
      add(main, 'small', 'My notes · ' + facts.join(' · '))
    }
    add(main, 'h2', 'How many should I buy?')
    const row = add(main, 'div', '', 'line')
    const qty = add(row, 'select')
    qty.setAttribute('aria-label', 'Crates to buy')
    for (let i = 0; i <= 8; i++) add(qty, 'option', String(i)).value = String(i)
    qty.value = String(a.buy)
    const button = add(row, 'button', '', 'primary')
    function update() {
      button.textContent = 'Order ' + qty.value + ' · ' + Number(qty.value) * price + ' zł'
    }
    qty.onchange = update
    update()
    button.onclick = () => {
      current.buy = Number(qty.value)
      render()
    }
    add(main, 'small', '12 zł each · Ordering ends the day')
    add(main, 'h2', 'Check before ordering')
    const allowed = options(p)
    for (const id of choices(p)) {
      const [title, time] = actions[id]
      const b = add(main, 'button', title)
      b.disabled = !allowed.includes(id)
      add(b, 'small', b.disabled ? time - p.left + ' min short' : time ? time + ' min' : 'Free')
      b.onclick = () => {
        current.p = act(p, id)
        render()
      }
    }
  }
  const diary = add(main, 'details')
  add(diary, 'summary', 'Diary and my prediction')
  for (const line of p.log) add(diary, 'p', line)
  const text = add(add(diary, 'label', 'Which number might be wrong?'), 'textarea')
  text.value = current.note
  text.oninput = () => {
    current.note = text.value
    save()
  }
  const info = add(main, 'details')
  add(info, 'summary', 'How this simulation works')
  add(
    info,
    'p',
    'The AI is scripted and runs offline. Each property uses identical crates. One test represents them all. Only attached notes reach the next answer. You can order any whole number from 0 to 8, even at closing time.',
  )
  scrollTo(0, 0)
}
for (const [id, site] of Object.entries(sites)) add(menu, 'option', site.name).value = id
menu.onchange = () => load(menu.value as Site)
document.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
  if (!confirm('Restart this property and clear its notes?')) return
  current = { p: begin(current.p.site), note: '' }
  render()
}
let first: Site = 'small'
try {
  const saved = localStorage.getItem('crate-site')
  if (saved && Object.hasOwn(sites, saved)) first = saved as Site
} catch {}
load(first)
