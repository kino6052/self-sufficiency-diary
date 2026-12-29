import { fieldStudies } from '../../../shared/guide/studies.ts'
import { prompts, chapters, games, lessons, paths, sources, type Lesson } from '../../../shared/guide/content.ts'
import {
  answered,
  studyOrder,
  calculate,
  facets,
  lesson,
  routesFor,
  search,
  tools,
  topics,
  type Facet,
  type Tool,
} from './model.ts'

const article = document.querySelector('article')!
const tree = document.querySelector('#tree')!
const aside = document.querySelector('aside')!
const mode = document.querySelector<HTMLSelectElement>('#mode')!
const query = document.querySelector<HTMLInputElement>('#search')!
const dialog = document.querySelector('dialog')!
const frame = document.querySelector('iframe')!
const practice: Record<string, string> = JSON.parse(
  document.querySelector('#practice')!.textContent!,
)
const key = 'field-guide-v1'
type RecordPage = {
  prediction?: string
  saved?: boolean
  note?: string
  answer?: number
  tried?: boolean
}
let records: Record<string, RecordPage> = {}
let pdf = ''
let local = true
try {
  records = JSON.parse(localStorage.getItem(key) ?? '{}') ?? {}
} catch {
  local = false
}
const id = () => location.hash.slice(1) || 'home'
function add<K extends keyof HTMLElementTagNameMap>(parent: Element, tag: K, text = '', cls = '') {
  const n = document.createElement(tag)
  n.textContent = text
  n.className = cls
  parent.append(n)
  return n
}
function link(p: Element, href: string, title: string, cls = '') {
  const a = add(p, 'a', title, cls)
  a.href = href
  if (!href.startsWith('#')) {
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
  }
  return a
}
function button(p: Element, title: string, click: () => void, cls = '') {
  const b = add(p, 'button', title, cls)
  b.onclick = click
  return b
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(records))
    local = true
  } catch {
    local = false
  }
  const msg = document.querySelector('#saved')
  if (msg)
    msg.textContent = local
      ? 'Saved in this browser'
      : 'Session only · export your notes before closing'
}
function passed(l: Lesson) {
  return answered(l, records[l.id]?.answer ?? -1)
}
function row(p: Element, l: Lesson) {
  const a = link(p, '#' + l.id, l.title, 'row')
  add(a, 'small', l.system + ' · ' + l.project + (passed(l) ? ' · Checked' : ''))
}
function folder(p: Element, label: string, open = false) {
  const d = add(p, 'details')
  d.open = open
  add(d, 'summary', label)
  return d
}
function index() {
  const expanded = new Set(
    [...tree.querySelectorAll<HTMLDetailsElement>('details[open]')].map((d) => d.dataset.path),
  )
  tree.replaceChildren()
  const q = query.value.trim()
  const found = search(q)
  const results = q
    ? lessons.filter(
        (l) =>
          found.includes(l) ||
          [records[l.id]?.note, records[l.id]?.prediction].some((value) =>
            value?.toLowerCase().includes(q.toLowerCase()),
          ),
      )
    : lessons
  const saved = lessons.filter((l) => records[l.id]?.saved)
  function item(p: Element, l: Lesson) {
    const shared = routesFor(l.id).length > 1
    const a = link(
      p,
      '#' + l.id,
      (passed(l) ? '✓ ' : '') + l.title + (shared ? ' ↗' : ''),
      l.id === id() ? 'active' : '',
    )
    a.setAttribute('data-lesson', l.id)
  }
  function group(p: Element, label: string, k: string, active = false) {
    const d = folder(p, label, active || expanded.has(k))
    d.dataset.path = k
    return d
  }
  if (q || mode.value === 'all') results.forEach((l) => item(tree, l))
  else if (mode.value === 'saved') saved.forEach((l) => item(tree, l))
  else if (mode.value === 'tree') {
    const routes = routesFor(id()).map((r) => r.join('/'))
    function branch(p: Element, key: string, path: string) {
      const t = topics[key]
      const node =
        key === 'root'
          ? p
          : group(
              p,
              t.name,
              path,
              routes.some((r) => r === path || r.startsWith(path + '/')),
            )
      for (const child of Object.keys(topics))
        if (topics[child].parents.includes(key)) branch(node, child, path + '/' + child)
      t.entries.forEach((k) => item(node, lesson(k)))
    }
    branch(tree, 'root', 'root')
  } else if (mode.value === 'paths') {
    for (const [name, ids] of Object.entries(paths)) {
      const d = group(tree, name, name, ids.includes(id()))
      ids.forEach((k) => item(d, lesson(k)))
    }
  } else if (mode.value === 'skills') {
    for (const study of fieldStudies)
      link(
        tree,
        '#' + study.id,
        study.chapter + '. ' + study.skill,
        study.id === id() ? 'active' : '',
      )
  } else if (mode.value === 'book') {
    chapters.forEach(([page, name], i) => {
      const d = group(tree, i + 1 + '. ' + name, 'book' + page)
      const matches = inChapter(i)
      link(d, '#chapter-' + i, 'Open chapter guide · p. ' + page)
      matches.forEach((l) => item(d, l))
    })
  } else if (facets.some((f) => f === mode.value)) {
    const facet = mode.value as Facet
    for (const name of new Set(lessons.map((l) => l[facet]))) {
      const list = search('', facet, name)
      const d = group(
        tree,
        name,
        facet + name,
        list.some((l) => l.id === id()),
      )
      list.forEach((l) => item(d, l))
    }
  }
  const count = q
    ? results.length
    : mode.value === 'skills'
      ? fieldStudies.length
      : mode.value === 'saved'
        ? saved.length
        : lessons.length
  document.querySelector('#count')!.textContent =
    count + ' lessons · ' + lessons.filter(passed).length + ' checked · ↗ shared'
  if (!count)
    add(tree, 'p', q ? 'Try a shorter term or clear the search.' : 'Save a lesson to find it here.')
}
function inChapter(i: number) {
  return lessons.filter((l) =>
    l.pages.some((p) => p >= chapters[i][0] && p < (chapters[i + 1]?.[0] ?? 267)),
  )
}
function pageLink(parent: Element, page: number) {
  if (pdf) link(parent, pdf + '#page=' + page, 'p. ' + page)
  else add(parent, 'span', 'p. ' + page)
}
function attach(parent: Element) {
  const label = add(
    parent,
    'label',
    pdf
      ? 'Book connected for this session. Choose another copy'
      : 'Open your copy of The Self-Sufficient Backyard',
  )
  const input = add(label, 'input')
  input.type = 'file'
  input.accept = 'application/pdf'
  input.id = 'file'
  input.onchange = () => {
    const f = input.files?.[0]
    if (!f) return
    if (pdf) URL.revokeObjectURL(pdf)
    pdf = URL.createObjectURL(f)
    const y = document.querySelector('main')!.scrollTop,
      top = scrollY
    render()
    const reading = document.querySelector('#file')?.closest('details')
    if (reading) reading.open = true
    document.querySelector('main')!.scrollTop = y
    scrollTo(0, top)
  }
  add(
    parent,
    'small',
    'Local file only. The PDF stays on your device. Reconnect after a reload. If your viewer ignores the page link, enter the page number manually.',
  )
}
function book(i?: number) {
  link(article, '#home', '← Field guide', 'trail')
  add(article, 'h1', i === undefined ? 'Book index' : chapters[i][1])
  add(
    article,
    'p',
    'Ron and Johanna Melchiore · The Self-Sufficient Backyard (2019). Page references use the 266-page PDF. The chapter labels here are short descriptions.',
  )
  attach(article)
  if (i === undefined) {
    chapters.forEach(([page, title], n) => {
      const matches = inChapter(n)
      const a = link(article, '#chapter-' + n, n + 1 + '. ' + title, 'row')
      add(
        a,
        'small',
        'p. ' +
          page +
          ' · ' +
          fieldStudies[n].skill +
          (matches.length > 1 ? ' · +' + (matches.length - 1) + ' related' : ''),
      )
    })
  } else {
    const links = add(article, 'div', '', 'links')
    pageLink(links, chapters[i][0])
    link(links, '#book', 'All chapters')
    const study = fieldStudies[i]
    add(article, 'h2', 'Chapter ' + (i + 1) + ' · Field study')
    row(article, study)
    add(article, 'p', study.prompt)
    const others = inChapter(i).filter((l) => l.id !== study.id)
    if (others.length) add(article, 'h2', 'Related reading')
    others.forEach((l) => row(article, l))
    const below = add(article, 'div', '', 'links')
    if (i > 0) link(below, '#chapter-' + (i - 1), '← Previous chapter')
    if (i + 1 < chapters.length) link(below, '#chapter-' + (i + 1), 'Next chapter →')
  }
}
function calculator(parent: Element, k: Tool) {
  const tool = tools[k]
  const box = add(parent, 'div', '', 'card')
  add(box, 'h2', 'Try your own numbers')
  const fields = add(box, 'div', '', 'fields')
  const inputs = tool.fields.map((name, i) => {
    const field = add(add(fields, 'label', name), 'input')
    field.type = 'number'
    field.step = 'any'
    field.min = '0'
    field.value = String(tool.defaults[i])
    return field
  })
  const output = add(box, 'p')
  output.setAttribute('aria-live', 'polite')
  function update() {
    const value = calculate(
      k,
      inputs.map((i) => i.valueAsNumber),
    )
    output.textContent =
      value === null || !Number.isFinite(value)
        ? 'Check for missing or inconsistent measurements.'
        : Number(value.toFixed(3)) + ' ' + tool.unit
  }
  inputs.forEach((field) => (field.oninput = update))
  update()
  button(box, 'Copy calculation to notes', () => {
    const note = document.querySelector<HTMLTextAreaElement>('#fieldnote')!
    note.value +=
      (note.value ? '\n' : '') +
      inputs.map((el, i) => tool.fields[i] + ' ' + el.value).join(' · ') +
      ' → ' +
      output.textContent
    note.dispatchEvent(new Event('input'))
    note.closest('details')!.open = true
    note.focus()
  })
}
function openExperiments() {
  frame.onload = null
  frame.srcdoc = practice.experiments.replace(
    '/* shared paper */',
    () => document.querySelector('#paper')!.textContent!,
  )
  dialog.querySelector('span')!.textContent = 'Household experiments'
  document.querySelector('#close')!.textContent = 'Field guide'
  dialog.showModal()
}
function practiceGame(l: Lesson) {
  document.querySelector('#close')!.textContent = 'Back to lesson'
  const lab: Record<string, string> = { usage: 'pantry', potato: 'plot', storage: 'harvest' }
  const experiment = fieldStudies.find((study) => study.id === l.id)?.lab ?? lab[l.id]
  frame.onload = () => {
    if (!dialog.open || l.game !== 'sandboxes' || !frame.contentWindow) return
    const win = frame.contentWindow
    win.document.addEventListener('click', (e) => {
      const a = (e.target as Element).closest('a')
      const target = a?.getAttribute('href')
      if (target?.startsWith('#')) {
        e.preventDefault()
        win.location.hash = target.slice(1)
      }
    })
    if (experiment) win.location.hash = experiment
  }
  frame.srcdoc = practice[l.game].replace(
    '/* shared paper */',
    () => document.querySelector('#paper')!.textContent!,
  )
  dialog.querySelector('span')!.textContent = games[l.game]
  dialog.showModal()
}
function read(l: Lesson) {
  const study = fieldStudies.find((s) => s.id === l.id)
  const record = (records[l.id] ??= {})
  const toolbar = add(article, 'div', '', 'tools')
  link(toolbar, '#home', '← Field guide')
  const mark = button(toolbar, record.saved ? 'Unsave' : 'Save lesson', () => {
    record.saved = !record.saved
    mark.textContent = record.saved ? 'Unsave' : 'Save lesson'
    save()
    index()
  })
  button(toolbar, 'Print', () => window.print())
  add(article, 'h1', l.title)
  if (study)
    link(
      article,
      '#chapter-' + (study.chapter - 1),
      'Chapter ' + study.chapter + ' · ' + study.skill,
      'trail',
    )
  const order = studyOrder(l.id)
  if (order.length) {
    const prereq = folder(article, 'Helpful first · ' + order.length + ' lessons in order')
    order.forEach((k) => row(prereq, lesson(k)))
  }
  add(article, 'p', l.intro)
  if (study) {
    const box = add(article, 'div', '', 'card')
    const label = add(box, 'label', 'Before reading on, what are you assuming?')
    const prediction = add(label, 'textarea')
    prediction.rows = 2
    prediction.placeholder = 'I expect… because…'
    prediction.value = record.prediction ?? ''
    prediction.oninput = () => {
      record.prediction = prediction.value
      save()
    }
    const hint = folder(box, 'Reveal a hidden assumption')
    add(hint, 'p', study.assumption)
  }
  add(article, 'h2', 'Your task')
  add(article, 'p', l.task)
  const method = folder(article, 'Steps and worked example')
  if (l.id === 'storage')
    button(method, 'Short exercise · Four crates in the shed', () =>
      practiceGame({ ...l, game: 'sandboxes' }),
    )
  if (l.id === 'potato')
    button(method, 'Short exercise · A first potato bed', () =>
      practiceGame({ ...l, game: 'sandboxes' }),
    )
  const steps = add(method, 'ol')
  l.steps.forEach((t) => add(steps, 'li', t))
  const box = add(method, 'div', '', 'worked')
  add(box, 'h2', 'Worked example')
  add(box, 'p', l.example)
  if (study) add(method, 'p', study.practice)
  if (Object.hasOwn(tools, l.id)) calculator(article, l.id as Tool)

  const buttons = add(article, 'div', '', 'links')
  button(buttons, 'Practise · ' + games[l.game], () => practiceGame(l), 'primary')
  const done = button(buttons, record.tried ? '✓ Tried it' : 'Mark as tried', () => {
    record.tried = !record.tried
    done.textContent = record.tried ? '✓ Tried it' : 'Mark as tried'
    save()
  })
  const quiz = folder(article, 'Check your understanding')
  add(quiz, 'p', l.question)
  const answers = add(quiz, 'div')
  const feedback = add(quiz, 'p')
  feedback.setAttribute('aria-live', 'polite')
  function show() {
    Array.from(answers.children).forEach(
      (b, i) =>
        (b.className =
          'answer' + (record.answer === i ? (answered(l, i) ? ' correct' : ' wrong') : '')),
    )
    feedback.textContent =
      record.answer === undefined ? '' : passed(l) ? 'Correct. ' + l.why : 'Try again. ' + l.why
  }
  l.answers.forEach((a, i) =>
    button(answers, a, () => {
      record.answer = i
      show()
      save()
      index()
    }),
  )
  show()
  const notes = folder(article, 'My field notes')
  const note = add(notes, 'label', 'What did you notice?')
  const text = add(note, 'textarea')
  text.id = 'fieldnote'
  text.rows = 4
  text.value = record.note ?? ''
  text.placeholder = study
    ? 'What did I observe? Which expectation changed?'
    : 'Date, location, what I observed and what I still need to check…'
  text.oninput = () => {
    record.note = text.value
    save()
  }
  add(
    notes,
    'small',
    local
      ? 'Notes stay in this browser. Export them from My notebook.'
      : 'Session only · export before closing',
  ).id = 'saved'
  const reading = folder(article, 'Book and sources')
  add(reading, 'p', 'The Self-Sufficient Backyard · related reading')
  add(reading, 'p', prompts[l.id])
  const refs = add(reading, 'div', '', 'links')
  l.pages.forEach((p) => pageLink(refs, p))
  link(refs, '#book', 'Chapter index')
  attach(reading)
  if (l.refs.length) add(reading, 'small', 'External references require a connection.')
  for (const ref of l.refs) link(reading, sources[ref][1], sources[ref][0] + ' ↗', 'row')
  add(
    reading,
    'small',
    'Exercises and numbers are original examples. Check local conditions in eastern Poland before applying advice from other regions.',
  )
  const more = folder(article, 'Related lessons and topics')
  for (const r of routesFor(l.id)) {
    const branch = add(more, 'div', '', 'trail')
    for (const k of r.slice(1)) {
      if (branch.childNodes.length) add(branch, 'span', ' › ')
      link(branch, '#topic-' + k, topics[k].name)
    }
  }
  const dependent = lessons.filter((entry) => entry.requires.includes(l.id))
  if (dependent.length) {
    add(more, 'h2', 'Build on this skill')
    dependent.forEach((entry) => row(more, entry))
  }

  for (const k of l.related) if (!dependent.some((entry) => entry.id === k)) row(more, lesson(k))
  if (study && study.chapter < chapters.length)
    link(
      article,
      '#' + fieldStudies[study.chapter].id,
      'Next chapter study → ' + fieldStudies[study.chapter].title,
      'row',
    )
}
function home() {
  add(article, 'div', 'Eastern Poland', 'eyebrow')
  add(article, 'h1', 'My field guide')
  button(article, 'Household experiments · 49–60', openExperiments, 'primary')
  const first = lessons.find((l) => !passed(l))
  const panel = add(article, 'div', '', 'card')
  add(panel, 'h2', first ? 'Up next' : 'All questions checked')
  if (first) link(panel, '#' + first.id, first.title)
  else link(panel, '#notebook', 'Review my field notes')
  add(
    panel,
    'small',
    lessons.filter(passed).length + ' of ' + lessons.length + ' questions answered correctly',
  )
  link(article, '#skills', 'Chapter exercises →', 'row')
  add(article, 'h2', 'Choose a learning path')
  for (const [name, ids] of Object.entries(paths)) {
    const d = folder(article, name + ' · ' + ids.length + ' lessons')
    ids.forEach((k) => row(d, lesson(k)))
  }
  const topicsList = folder(article, 'Browse by topic')
  for (const [k, t] of Object.entries(topics))
    if (t.parents.includes('root')) link(topicsList, '#topic-' + k, t.name, 'row')
  link(article, '#book', 'Book · 17 chapters', 'row')
  add(article, 'small', 'Works offline. Connect your own PDF to read the book.')
}
function notebook() {
  link(article, '#home', '← Field guide', 'trail')
  add(article, 'h1', 'My notebook')
  add(
    article,
    'p',
    'A correct answer records a knowledge check. “Tried it” is your own record of practice.',
  )
  const lines = ['# My field notebook']
  for (const l of lessons) {
    const r = records[l.id]
    if (!r || (!r.saved && !r.tried && !r.prediction && !r.note && r.answer === undefined)) continue
    row(article, l)
    const status = [
      r.saved ? 'Saved' : '',
      passed(l) ? 'Question passed' : 'Review question',
      r.tried ? 'Tried' : '',
    ]
      .filter(Boolean)
      .join(' · ')
    add(article, 'small', status)
    if (r.prediction)
      add(article, 'p', 'I expected · ' + r.prediction).style.whiteSpace = 'pre-wrap'
    if (r.note) add(article, 'p', r.note).style.whiteSpace = 'pre-wrap'
    lines.push(
      '## ' + l.title,
      status,
      r.prediction ? 'My prediction · ' + r.prediction : '',
      r.note ?? '',
      'Book pages ' + l.pages.join(', '),
    )
  }
  if (lines.length === 1)
    add(
      article,
      'p',
      'Open a lesson to save it, answer its question or write your first observation.',
    )
  button(
    article,
    'Export notebook (.md)',
    () => {
      const url = URL.createObjectURL(new Blob([lines.join('\n\n')], { type: 'text/markdown' }))
      const a = document.createElement('a')
      a.download = 'field-notes.md'
      a.href = url
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    },
    'primary',
  )
}
function skills() {
  link(article, '#home', '← Field guide', 'trail')
  add(article, 'h1', 'Chapter skills')
  add(
    article,
    'p',
    'Choose a decision to investigate. Each chapter has a field study, a question to check your reasoning and a related game. Try the activity before marking it as practised.',
  )
  const completed = fieldStudies.filter((study) => records[study.id]?.tried).length
  add(article, 'small', completed + ' of ' + fieldStudies.length + ' field studies tried')
  for (const study of fieldStudies) {
    const a = link(article, '#' + study.id, study.chapter + '. ' + study.skill, 'row')
    add(
      a,
      'small',
      study.title +
        (passed(study) ? ' · Checked' : '') +
        (records[study.id]?.tried ? ' · Tried' : ''),
    )
  }
}
function topic(k: string) {
  const t = topics[k]
  link(article, '#home', '← Field guide', 'trail')
  add(article, 'h1', t.name)
  const above = add(article, 'div', '', 'links')
  for (const id of t.parents) if (id !== 'root') link(above, '#topic-' + id, topics[id].name)
  for (const [child, node] of Object.entries(topics))
    if (node.parents.includes(k)) link(article, '#topic-' + child, node.name, 'row')
  for (const entry of t.entries) row(article, lesson(entry))
}
function render() {
  article.replaceChildren()
  const current = id()
  const match = lessons.find((l) => l.id === current)
  if (match) read(match)
  else if (current === 'skills') skills()
  else if (current === 'book') book()
  else if (current.startsWith('chapter-') && chapters[Number(current.slice(8))])
    book(Number(current.slice(8)))
  else if (current.startsWith('topic-') && Object.hasOwn(topics, current.slice(6)))
    topic(current.slice(6))
  else if (current === 'notebook') notebook()
  else home()
  document.title = article.querySelector('h1')!.textContent + ' · On the land'
  index()
  document.querySelector('main')!.scrollTop = 0
  scrollTo(0, 0)
}
function closeMenu() {
  aside.classList.remove('open')
  document.querySelector('#browse')!.textContent = 'Browse'
}
document.querySelector('#browse')!.addEventListener('click', () => {
  if (aside.classList.contains('open')) closeMenu()
  else {
    aside.classList.add('open')
    document.querySelector('#browse')!.textContent = 'Close'
    query.focus()
  }
})
aside.addEventListener('click', (e) => {
  if ((e.target as Element).closest('a')) closeMenu()
})
mode.onchange = () => {
  query.value = ''
  index()
}
query.oninput = index
document.querySelector('#close')!.addEventListener('click', () => dialog.close())
dialog.onclose = () => {
  frame.onload = null
  frame.removeAttribute('srcdoc')
}
window.onhashchange = () => {
  dialog.close()
  closeMenu()
  render()
}
render()

let printSections: HTMLDetailsElement[] = []
window.addEventListener('beforeprint', () => {
  printSections = Array.from(article.querySelectorAll<HTMLDetailsElement>('details:not([open])'))
  for (const section of printSections) section.open = true
})
window.addEventListener('afterprint', () => {
  for (const section of printSections) section.open = false
  printSections = []
})
