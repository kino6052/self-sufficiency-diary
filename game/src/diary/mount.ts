import { album, resetAlbum } from './photo.ts'
import { arrival } from '../simulation/arrival.ts'
import { chart } from './chart.ts'
import { illustrate } from './illustrate.ts'
import { trends } from '../simulation/trends.ts'
import { returnNote } from '../simulation/returns.ts'
import { potable, utilityNeed, capacity } from '../simulation/reserves.ts'
import { headings } from '../needs/generated.ts'
import { wellCases } from '../simulation/household.ts'
import { projectLine } from '../simulation/projects.ts'
import { gardenRisk } from '../simulation/severe.ts'
import { fruitPlan } from '../simulation/orchard.ts'
import { gravityLine } from '../simulation/gravity.ts'
import { tripLengths, tripPlan, firstJob } from '../simulation/away.ts'
import { effort } from '../simulation/effort.ts'
import { mindLines } from '../simulation/mind.ts'
import { notes, readingChoice, bookLessons } from '../simulation/backyard.ts'
import { practiceProgress, reviewPrompt } from '../simulation/practicalSkills.ts'
import { deskReason, noteAge, staleNote } from '../../../shared/learning/desk.ts'
import { audits, searchGuide, sourceLink } from '../../../shared/guide/audit.ts'
import { sources } from '../../../shared/guide/content.ts'
import { symptom, weeds } from '../simulation/fieldwork.ts'
import { largeGarden, balancedGarden, compactGarden } from '../simulation/growingPlan.ts'
import { indexLines, improvements, pauseProjects } from '../simulation/independence.ts'
import { reader } from './reader.ts'
import { shipment } from '../simulation/supplies.ts'
import { debugFields } from '../simulation/debug.ts'
import { reports } from '../simulation/status.ts'
import { condition } from '../simulation/condition.ts'
import { period } from '../simulation/seasons.ts'
import { journal } from '../simulation/journal.ts'
import { sample } from '../simulation/field.ts'
import {
  date,
  begin as household,
  limits,
  labels,
  weather,
  stock,
  type Mode,
  type Config,
  type Settings,
  type State,
} from '../simulation/state.ts'
import { actions, step, priority, review } from '../simulation/engine.ts'
import { seminars } from '../simulation/seminars.ts'
import { lessons } from '../simulation/school.ts'
import {
  ambiguousReader,
  fresh as createSave,
  restore as replay,
  type Save,
} from '../simulation/saves.ts'
import { landscape } from '../../../shared/world/map.ts'
type Collection = {
  begin: typeof household
  scenarios: Record<string, { title: string; days: number; question: string; lesson: string }>
  outcome: (s: State) => string
}
export function mount({
  extension,
  writeEntry,
}: {
  extension?: Collection
  writeEntry?: (article: Element) => void
}) {
  const begin = extension?.begin ?? household
  const scenarios = extension?.scenarios ?? {}
  const fresh = (mode: string, seed: string, settings?: Settings) =>
    createSave(mode, seed, settings, begin)
  const selectedRules = new WeakMap<Save, 1 | 2>()
  function restore(save: Save, kind: 'game' | 'practice') {
    if (kind === 'practice' || !ambiguousReader(save)) return replay(save, kind, begin)
    for (const legacy of [1, 2] as const) {
      let preview: State
      try {
        preview = replay({ ...save, legacy }, kind, begin)
      } catch {
        continue
      }
      if (
        window.confirm(
          'Incomplete settings. Reader ' +
            legacy +
            ' replayed every action. ' +
            date(preview) +
            ' · ' +
            preview.cash +
            ' zł · ' +
            preview.water +
            ' L. Open this result? Cancel to skip.',
        )
      ) {
        selectedRules.set(save, legacy)
        return preview
      }
    }
    throw Error('No recovery selected')
  }
  const main = document.querySelector('main')!
  const drawer = document.querySelector('dialog')!
  const pages = document.querySelector('#pages')!
  document.querySelector<HTMLButtonElement>('#contents')!.onclick = () => {
    book?.pause()
    drawer.showModal()
  }
  document.querySelector<HTMLButtonElement>('#back')!.onclick = () => drawer.close()
  const menu = document.querySelector('select')!
  const heading = document.querySelector('h1')!
  const todayHeader = heading.closest('.line')!
  const clock = document.querySelector('#time')!
  const status = document.querySelector('#status')!
  const practice = !!extension
  const family = practice ? 'practice' : 'game'
  const key = 'on-the-land-' + family + '-v1'
  const title = (mode: Mode) => (mode === 'home' ? 'Aeroaquaponic' : scenarios[mode].title)
  const names = ['home', ...Object.keys(scenarios)] as Mode[]
  const option = (m: Mode) =>
    m === 'home' ? 'My household' : 48 + names.indexOf(m) + ' · ' + title(m)
  function add<K extends keyof HTMLElementTagNameMap>(p: Element, tag: K, text = '', cls = '') {
    const e = document.createElement(tag)
    e.textContent = text
    e.className = cls
    p.append(e)
    return e
  }
  function panel(p: Element, label: string) {
    const d = add(p, 'details')
    add(d, 'summary', label)
    return d
  }
  function button(p: Element, label: string, fn: () => void, small = '', cls = '') {
    const b = add(p, 'button', label, cls)
    b.type = 'button'
    b.onclick = fn
    if (small) add(b, 'small', small)
    return b
  }
  let slots: Save[] = [],
    index = 0,
    guideOpen = false,
    guidePick = '',
    guideQuery = '',
    s: State
  const slot = () => slots[index]
  const book = practice ? null : reader(() => act('book:goal'))
  let readError = false,
    storageUnavailable = false
  function save() {
    if (readError) {
      status.textContent = storageUnavailable
        ? 'Session only · storage unavailable. Export to keep changes.'
        : 'Session only · unreadable saves preserved. Export to keep changes.'
      return
    }
    try {
      localStorage.setItem(key, JSON.stringify({ slots, index }))
      status.textContent = 'Saved on this device'
    } catch {
      status.textContent = 'Session only · export to keep changes'
    }
  }
  function load(save: Save, autoplay = false) {
    const next = restore(save, family)
    slots.push(save)
    index = slots.length - 1
    s = next
    book?.set(autoplay && !s.debug)
    render(save.path.length === 0)
  }
  // Keep an untouched slot when an older diary is continued or edited.
  function writableSlot() {
    const original = slot()
    if (practice || original.rules) return original
    const copy: Save = {
      ...structuredClone(original),
      legacy: selectedRules.get(original) ?? original.legacy,
      rules: 3,
      history: original.path.length,
    }
    index = slots.push(copy) - 1
    return copy
  }
  function act(id: string, recheck?: string) {
    const text = slot().notes[s.day]?.trim()
    const ids = text && !id.startsWith('note:') ? ['note:' + text, id] : [id]
    // Record the transition once, after all previous page boundaries.
    if (
      !practice &&
      id.startsWith('book:') &&
      slot().config.autoProjects === undefined &&
      !s.cfg.autoProjects
    )
      ids.unshift('book:upgrade')
    if (!practice && slot().config.effortStress === undefined && !s.cfg.effortStress)
      ids.unshift('book:effort')
    if (!practice && slot().config.adaptiveStress === undefined && !s.cfg.adaptiveStress)
      ids.unshift('book:adapt')
    if (recheck) ids.push(recheck)
    const day = s.day
    s = ids.reduce(step, s)
    const active = writableSlot()
    delete active.notes[day]
    active.path.push(...ids)
    render(true)
  }
  function download(name: string, text: string) {
    const a = document.createElement('a')
    a.download = name
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  function setup() {
    const box = panel(pages, practice ? 'Choose an experiment' : 'New household')
    const label = add(box, 'label', 'Start with ')
    const mode = add(label, 'select')
    if (practice) {
      for (const m of names.slice(1)) add(mode, 'option', option(m)).value = m
    } else {
      add(mode, 'option', 'My household').value = 'home'
      label.remove()
    }
    mode.value = s.mode
    const prompt = add(box, 'p')
    const seed = add(add(box, 'label', 'Village seed '), 'input')
    seed.value = s.world.seed
    seed.maxLength = 80
    const advanced = panel(box, 'People, property and rules')
    const form = add(advanced, 'form')
    form.onsubmit = (e) => e.preventDefault()
    let edits: Settings = {}
    function refresh() {
      const m = mode.value as Mode
      prompt.textContent =
        m === 'home'
          ? 'A daily diary with no end date.'
          : scenarios[m].question + ' Review after ' + scenarios[m].days + ' days.'
      edits = m === 'home' ? { ...arrival } : {}
      form.replaceChildren()
      const base = begin(m, seed.value.trim() || 'Lublin-17', edits)
      const people = panel(form, 'Village names')
      for (const k of ['neighbour', 'grower', 'village', 'river'] as const) {
        const input = add(add(people, 'label', k), 'input')
        input.maxLength = 48
        input.value = base.world.settings[k]
        input.oninput = () => (edits[k] = input.value.trim())
      }
      let group = people
      for (const k of Object.keys(labels) as (keyof Config)[]) {
        if (headings[k]) group = panel(form, headings[k]!)
        if (k === 'wellCase') {
          const select = add(add(group, 'label', 'Well scenario'), 'select')
          for (const name of wellCases) add(select, 'option', name)
          select.onchange = () => {
            edits.wellCase = select.selectedIndex
          }
          continue
        }
        const v = base.cfg[k]
        const input = add(add(group, 'label', labels[k]), 'input')
        if (typeof v === 'boolean') {
          input.type = 'checkbox'
          input.checked = v
        } else {
          input.value = String(v)
          input.maxLength = 48
          if (typeof v === 'number') {
            const [lo, hi] = limits(k)
            input.type = 'number'
            input.min = String(lo)
            input.max = String(hi)
          }
        }
        input.oninput = () =>
          Object.assign(edits, {
            [k]:
              typeof v === 'boolean'
                ? input.checked
                : typeof v === 'number'
                  ? input.valueAsNumber
                  : input.value.trim(),
          })
      }
    }
    mode.onchange = refresh
    seed.onchange = () => {
      if (seed.value.trim()) {
        const gen = begin(mode.value as Mode, seed.value)
        const inputs = form.querySelectorAll('input')
        ;(['neighbour', 'grower', 'village', 'river'] as const).forEach((k, i) => {
          if (!edits[k]) inputs[i].value = gen.world.settings[k]
        })
      }
    }
    refresh()
    const err = add(box, 'p')
    button(box, 'Start in a new slot', () => {
      try {
        load(fresh(mode.value as Mode, seed.value, edits), true)
      } catch (e) {
        err.textContent = (e as Error).message
      }
    })
    if (!practice) {
      const trial = panel(box, 'Garden plans · 2,000 m²')
      add(
        trial,
        'small',
        'Separate diary · Lublin-18 · one worker. Start with loam, compost, a 600 kg pantry, a large pump and off-grid solar. Allow up to 10 hours a day.',
      )
      const pace = add(trial, 'select')
      pace.setAttribute('aria-label', 'Garden plan')
      add(pace, 'option', 'Open rows · 1 resident · 16 beds')
      add(pace, 'option', 'Open rows · 2 residents · 32 beds')
      add(pace, 'option', 'Protect evenings · up to 60 beds')
      add(pace, 'option', 'Full annual plan · 93 beds')
      const source = add(trial, 'select')
      source.setAttribute('aria-label', 'Well scenario')
      for (const name of [...wellCases, 'Simplified household']) add(source, 'option', name)
      const risks = add(trial, 'select')
      risks.setAttribute('aria-label', 'Seasonal risks')
      for (const [name, value] of [
        ['Seasonal risks · ' + gardenRisk + '% each', gardenRisk],
        ['No extra seasonal events', 0],
        ['Every seasonal risk each year', 100],
      ] as const)
        add(risks, 'option', name).value = String(value)
      const budget = add(trial, 'select')
      budget.setAttribute('aria-label', 'Starting investment')
      for (const label of [
        'Standard budget',
        'Extra 1,500 zł · keep cash',
        'Extra 1,500 zł · spend 1,200 on tools',
      ])
        add(budget, 'option', label)
      const paceLabel = add(trial, 'label', 'Aim for 20 h/week · buy drip lines when affordable')
      const paced = add(paceLabel, 'input')
      paced.type = 'checkbox'
      paced.checked = true
      const fruitLabel = add(trial, 'label')
      const fruitText = add(fruitLabel, 'span')
      const orchard = add(fruitLabel, 'input')
      orchard.type = 'checkbox'
      const soilLabel = add(trial, 'label', 'Rotate rows and compost residues')
      const soilCare = add(soilLabel, 'input')
      soilCare.type = 'checkbox'
      soilCare.checked = true
      function updateBudget() {
        const rows = pace.selectedIndex < 2
        const fruit = fruitPlan(pace.selectedIndex + 1)
        fruitText.textContent =
          'Add ' +
          fruit.appleName +
          ' and currant bushes · ' +
          (fruit.appleArea + fruit.berryArea) +
          ' m² · ' +
          (fruit.appleCost + fruit.berryCost) +
          ' zł'
        soilLabel.style.display = rows ? '' : 'none'
        fruitLabel.style.display = rows ? '' : 'none'
        paceLabel.style.display = rows ? '' : 'none'
        if (rows && budget.selectedIndex === 2) budget.selectedIndex = 0
        budget.options[2].disabled = rows
      }
      pace.onchange = updateBudget
      updateBudget()
      function startGarden(days: number, smartGarden = false) {
        const diary = fresh('home', 'Lublin-18', {
          ...(pace.selectedIndex < 2
            ? compactGarden(pace.selectedIndex + 1)
            : pace.selectedIndex === 2
              ? balancedGarden
              : largeGarden),
          ...(pace.selectedIndex < 2 && orchard.checked ? fruitPlan(pace.selectedIndex + 1) : {}),
          microgreens: true,
          autoProjects: true,
          upkeep: source.selectedIndex < wellCases.length,
          wellCase: source.selectedIndex % wellCases.length,
          seasonChance: Number(risks.value),
          soilCare: soilCare.checked,
          gardenHours: pace.selectedIndex < 2 && paced.checked ? 20 : 0,
          smartGarden,
          ...(budget.selectedIndex ? { cash: 1900 } : {}),
        })
        diary.path = [
          'status:growing',
          ...(diary.config.orchard ? ['status:orchard'] : []),
          ...(budget.selectedIndex === 2 ? ['tech:rows'] : []),
          ...Array(days).fill('book:goalDay'),
        ]
        if (days) diary.path.push('status:balance')
        load(diary, !days)
      }
      button(trial, 'Read from the start', () => startGarden(0))
      button(trial, 'See year three', () => startGarden(365 * 3), 'Replay from arrival')
      button(trial, 'See year ten', () => startGarden(3650), 'Replay 3,650 days')
      add(
        trial,
        'small',
        'Same land with drip lines and a vertical spinach rack. I’ll buy them as I can afford them.',
      )
      button(trial, 'Start with garden tools', () => startGarden(0, true))
      button(trial, 'Year three with garden tools', () => startGarden(1095, true))
    }
  }
  function entryFeed() {
    resetAlbum()
    const feed = add(main, 'section', '', 'entries')
    feed.setAttribute('role', 'feed')
    feed.setAttribute('aria-label', 'Diary entries')
    let first = Math.max(0, s.log.length - 10)
    const older = button(
      feed,
      '↑ Earlier entries',
      () => {
        const anchor = older.nextElementSibling!
        const y = anchor.getBoundingClientRect().top
        const from = Math.max(0, first - 20)
        insert(from, first)
        first = from
        older.hidden = !first
        scrollBy(0, anchor.getBoundingClientRect().top - y)
      },
      '',
      'earlier',
    )
    older.hidden = !first
    function insert(from: number, to: number) {
      const fragment = document.createDocumentFragment()
      for (let i = from; i < to; i++) {
        const entry = s.log[i]
        const article = document.createElement('article')
        article.className = 'entry ' + entry.kind
        article.setAttribute('aria-label', date(s, entry.day) + ' · ' + (i + 1))
        if (i === from || s.log[i - 1].day !== entry.day) {
          if (entry.day === s.day) article.append(todayHeader)
          else add(article, 'h2', date(s, entry.day))
        }
        const text = add(article, 'p')
        if (entry.kind === 'private') add(text, 'em', 'My note · ')
        text.append(practice ? entry.text : illustrate(entry))
        if (!practice && entry.photos?.length) album(article, s, entry.photos)
        if (!practice && entry.chart) chart(article, entry.chart)
        if (entry.record) {
          const detail = panel(article, 'Daily record')
          for (const line of entry.record) add(detail, 'small', line)
        }
        const costs = [
          entry.minutes ? entry.minutes + ' min' : '',
          entry.cash ? (entry.cash > 0 ? '+' : '') + entry.cash + ' zł' : '',
          entry.wh ? entry.wh + ' Wh' : '',
        ].filter(Boolean)
        if (costs.length) add(article, 'small', costs.join(' · '))
        fragment.append(article)
      }
      const next = older.nextElementSibling
      if (next && from < to && s.log[to - 1].day === s.log[to]?.day) {
        next.querySelector('h2')?.remove()
      }
      older.after(fragment)
    }
    insert(first, s.log.length)
    feed.lastElementChild?.setAttribute('aria-live', 'polite')
    return feed
  }
  function writeNote(parent: Element) {
    const diary = panel(parent, 'Write a note')
    const input = add(diary, 'textarea')
    input.placeholder = 'What do I want to remember?'
    input.setAttribute('aria-label', 'My note')
    input.maxLength = 4000
    input.value = slot().notes[s.day] ?? ''
    diary.open = !!input.value
    const submit = button(diary, 'Add to diary', () => act('note:' + input.value.trim()))
    submit.disabled = !input.value.trim()
    input.oninput = () => {
      writableSlot().notes[s.day] = input.value
      submit.disabled = !input.value.trim()
      save()
    }
  }
  function debugPanel() {
    const box = panel(pages, 'Debug mode')
    if (!s.debug) {
      add(box, 'small', 'Try changes in a separate save. Your diary stays here.')
      button(box, 'Open a debug copy', () => {
        const copy = structuredClone(slot())
        copy.path.push('debug:start')
        load(copy)
      })
      return
    }
    box.open = true
    add(box, 'small', 'Debug copy · Switch diaries above to leave. Edits bypass normal costs.')
    const fields = debugFields(s)
    const select = add(box, 'select')
    select.setAttribute('aria-label', 'Debug field')
    for (const [key, [label]] of Object.entries(fields)) add(select, 'option', label).value = key
    const value = add(box, 'input')
    value.setAttribute('aria-label', 'Debug value')
    value.type = 'number'
    value.min = '0'
    value.required = true
    function refresh() {
      const k = select.value as keyof typeof fields
      value.max = String(fields[k][1])
      value.value = String(s[k])
    }
    select.onchange = refresh
    refresh()
    button(box, 'Apply change', () => {
      if (value.reportValidity()) act('debug:' + select.value + ':' + value.valueAsNumber)
    })
    const states = panel(box, 'Inspect simulation')
    const raw = add(states, 'pre')
    const { log, last, ...snapshot } = s
    raw.textContent = JSON.stringify({ ...snapshot, weather: weather(s) }, null, 2)
    const tasks = panel(box, 'Action costs & blockers')
    for (const a of actions(s)) {
      add(
        tasks,
        'small',
        [a.id, a.min + ' min', a.cost + ' zł', a.wh + ' Wh', a.block].filter(Boolean).join(' · '),
      )
    }
  }
  function notebook() {
    const report = panel(pages, 'Review & export')
    for (const line of review(s)) add(report, 'p', line)
    for (const season of [...s.seasons].reverse()) {
      const [when, ...lines] = period(s, season)
      const d = panel(report, when)
      for (const text of lines) add(d, 'p', text)
    }
    for (const y of s.years)
      add(
        report,
        'small',
        'Through ' +
          date(s, y.day - 1) +
          ' · ' +
          y.stats.home +
          ' kg from home · ' +
          y.stats.spent +
          ' zł purchased to date',
      )
    const noteChoice = add(
      add(report, 'label', 'Include my private notes in the readable diary '),
      'input',
    )
    noteChoice.type = 'checkbox'
    noteChoice.checked = true
    add(
      report,
      'small',
      'The readable diary is Markdown for keeping and printing. It does not reload. Export the playable save separately to reload this diary; it always contains your private notes.',
    )
    button(report, 'Export readable diary (.md)', () =>
      download(
        'on-the-land.md',
        journal(s, { privateNotes: noteChoice.checked, notes: slot().notes }),
      ),
    )
    button(report, 'Export playable save (.json)', () =>
      download('on-the-land.json', JSON.stringify(slot())),
    )
    const file = add(add(report, 'label', 'Open a saved copy '), 'input')
    file.type = 'file'
    file.accept = '.json'
    const error = add(report, 'p')
    file.onchange = async () => {
      try {
        const f = file.files?.[0]
        if (f) load(JSON.parse(await f.text()))
      } catch {
        error.textContent = 'Could not replay this save. Your current diary is unchanged.'
      }
    }
  }
  function school() {
    const box = panel(pages, 'Field guide · ' + (s.read.length + s.course.skills.length) + ' read')
    const search = add(box, 'input')
    search.value = guideQuery
    box.open = guideOpen
    search.placeholder = s.mode === 'home' ? 'Search lessons and seminars' : 'Search lessons'
    search.setAttribute('aria-label', 'Search lessons')
    const list = add(box, 'div')
    const home = s.mode === 'home'
    const preferred = home
      ? s.reference && !s.read.includes(s.reference)
        ? s.reference
        : readingChoice(s)?.id
      : scenarios[s.mode].lesson
    function show() {
      list.replaceChildren()
      const extra = home
        ? Object.fromEntries(Object.entries(notes).map(([id, n]) => [id, n.idea + ' ' + n.number]))
        : {}
      const items = searchGuide(search.value, home ? bookLessons : lessons, extra)
      items.sort(
        (a, b) =>
          Number(b.id === guidePick) - Number(a.id === guidePick) ||
          Number(b.id === preferred) - Number(a.id === preferred),
      )
      const matches =
        s.mode === 'home'
          ? seminars.filter((x) =>
              [x.title, x.topic, x.idea, x.question, x.reason, ...x.choices]
                .join(' ')
                .toLowerCase()
                .includes(search.value.toLowerCase()),
            )
          : []
      const book =
        home && items.length
          ? panel(
              list,
              'The Self-Sufficient Backyard · ' + s.read.length + '/' + bookLessons.length,
            )
          : null
      if (book) {
        book.open = true
        add(
          book,
          'small',
          'Offline study · 20 min per lesson. These are game exercises inspired by the book. Search by topic or page number.',
        )
      }
      if (matches.length) {
        const section = panel(list, 'Gardening seminars · ' + s.course.skills.length + '/15 solved')
        section.open = !!search.value
        const options = actions(s)
        function studyButton(p: HTMLElement, id: string) {
          const a = options.find((a) => a.id === id)
          if (a)
            button(
              p,
              id.startsWith('seminar:') && id !== 'seminar:save'
                ? 'Study and try the case'
                : a.label,
              () => act(id),
              a.block || a.min + ' min · ' + a.wh + ' Wh',
            ).disabled = !!a.block
        }
        if (s.cfg.practicalSkills)
          add(
            section,
            'small',
            'Solve a case, do the task and review it the next morning. After ' +
              s.cfg.practiceDays +
              ' reviews on separate days, the task takes about ' +
              s.cfg.practicePercent +
              '% less time.',
          )
        studyButton(section, 'seminar:save')
        for (const x of matches) {
          const done = s.course.skills.includes(x.id)
          const page = panel(section, (done ? '✓ ' : '') + x.id + ' · ' + x.title)
          add(page, 'small', x.topic)
          add(page, 'p', x.idea)
          add(page, 'p', x.question)
          if (done) {
            add(page, 'p', x.choices[x.correct] + '. ' + x.reason)
            if (s.cfg.practicalSkills)
              add(
                page,
                'small',
                'Practise on the land · ' +
                  practiceProgress(s, x.id) +
                  (s.practice.savedByTask[x.id]
                    ? ' · ' + s.practice.savedByTask[x.id] + ' min saved'
                    : ''),
              )
          } else if (s.course.pending === x.id)
            for (const a of options.filter((a) => a.id.startsWith('answer:')))
              studyButton(page, a.id)
          else if (s.course.saved && !s.course.pending) studyButton(page, 'seminar:' + x.id)
        }
      }
      if (!items.length && !matches.length) add(list, 'p', 'No matching notes.')
      for (const l of items) {
        const read = s.read.includes(l.id)
        const page = panel(book ?? list, (read ? '✓ ' : '') + l.title)
        page.open = (guidePick || s.guide.entry) === l.id
        page.ontoggle = () => {
          if (page.open) {
            guidePick = l.id
            s.guide.entry = l.id
            guideQuery = search.value
          } else if (guidePick === l.id) guidePick = ''
        }
        const link = home ? notes[l.id] : undefined
        if (home && l.id === preferred && !read) add(page, 'small', 'Suggested for today')
        if (link && link.idea !== l.intro)
          add(page, 'small', 'p. ' + link.number + ' · ' + link.idea)
        if (link && s.cfg.backyard && s.cfg.practicalSkills)
          for (const skill of link.skills)
            add(page, 'small', 'On the land · ' + practiceProgress(s, skill))
        if (s.applied.includes(l.id)) add(page, 'small', 'Used on this property')
        add(page, 'p', l.intro)
        const ol = add(page, 'ol')
        for (const line of l.steps) add(ol, 'li', line)
        add(
          page,
          'small',
          (home ? 'Related pages · ' : 'The Self-Sufficient Backyard · pp. ') + l.pages.join(', '),
        )
        const audit = audits[l.id]
        if (audit) {
          add(page, 'small', 'Observed · ' + audit.observed)
          add(page, 'small', 'Regional · ' + audit.regional)
          add(page, 'small', 'Game assumption · ' + audit.assumption)
          add(page, 'small', 'Next observation · ' + audit.nextObservation)
          add(page, 'small', 'Book check · ' + audit.bookStatus)
          add(page, 'small', 'Seminar check · ' + audit.seminarStatus)
        }
        for (const key of ('refs' in l ? l.refs : []) as (keyof typeof sources)[]) {
          const source = sources[key]
          const href = sourceLink(key)
          if (source && href) {
            const a = add(page, 'a', 'Source · ' + source[0])
            a.href = href
            a.target = '_blank'
            a.rel = 'noreferrer'
          } else add(page, 'small', 'Source not recorded · ' + key)
        }
        if (!read)
          button(page, 'Study this lesson', () => act('learn:' + l.id), '20 min').disabled =
            s.left < 20
      }
    }
    search.oninput = () => {
      guideQuery = search.value
      show()
    }
    box.ontoggle = () => {
      guideOpen = box.open
      if (box.open) show()
    }
  }
  function balances() {
    const b = panel(pages, 'House, pantry & beds')
    const w = weather(s),
      c = s.cfg
    for (const line of [
      ...(c.upkeep ? [potable(s) + ' L drinking water'] : []),
      ...(s.gravity.beds.length ? [gravityLine(s)] : []),
      s.valve < 0 ? 'No powered valve' : s.valve + ' automatic runs until service',
      s.water +
        ' / ' +
        c.tank +
        ' L · ' +
        utilityNeed(s) +
        ' L needed tonight · ' +
        s.dirt +
        ' wash units',
      s.charge +
        ' / ' +
        capacity(s) +
        ' Wh · ' +
        (w.grid ? 'grid on' : 'grid off') +
        ' · ' +
        (w.signal ? 'signal' : 'offline'),
      s.fuel +
        ' bundles · ' +
        w.heat +
        ' needed tonight · ' +
        (s.insulated ? 'sealed' : 'draughty'),
      s.boards + ' boards · ' + s.parts + ' spares · ' + s.pump + ' pump runs left',
      s.arrears + ' zł due · ' + c.bill + ' zł at month end',
      'Trust ' + s.trust + ' · fatigue ' + s.fatigue + '/5 · ' + s.lonely + ' days since company',
      stock(s) + ' / ' + c.storage + ' kg · ' + c.people + ' kg needed today',
    ])
      add(b, 'p', line)
    if (s.portions) add(b, 'small', s.portions + ' homegrown portions set aside')
    for (const x of s.food)
      add(
        b,
        'small',
        x.crop +
          (x.dried ? ' · dried' : x.release === undefined ? '' : ' in jars') +
          ' · ' +
          x.kg +
          ' kg · ' +
          x.source +
          ' · ' +
          x.lot +
          ' · through ' +
          date(s, x.expires - 1),
      )
    add(
      b,
      'p',
      s.compost +
        ' compost ready · ' +
        s.scraps +
        ' scrap portions' +
        (s.batch ? ' · ' + s.batch + ' mild days left' : ''),
    )
    for (const [i, x] of s.beds.entries()) {
      add(
        b,
        'p',
        'Bed ' +
          (i + 1) +
          ' · ' +
          (x.crop
            ? x.crop + ' · ' + x.lot + ' · ' + (x.ready ? 'ready' : x.wet ? 'damp' : 'dry')
            : x.cleared
              ? 'clear'
              : 'needs clearing'),
      )
      add(
        b,
        'small',
        (x.checked ? sample(x) : 'Soil unchecked') +
          (x.covered ? ' · covered' : x.framed ? ' · framed' : '') +
          (x.previous ? ' · last crop ' + x.previous : ''),
      )
      if (x.crop)
        add(
          b,
          'small',
          (x.ready
            ? 'Lift by ' + date(s, x.planted + x.days + 14)
            : 'Due ' + date(s, x.planted + x.days)) +
            ' · ' +
            x.stress +
            ' stress days' +
            (x.cause ? ' · ' + x.cause : ''),
        )
    }
    for (const [k, v] of Object.entries(s.seeds))
      if (v) add(b, 'small', k + ' · ' + s.seedLots[k as keyof typeof s.seeds])
    const notes = panel(b, 'AI & indexed evidence')
    add(notes, 'p', 'Model · ' + s.desk.model + ' · ' + s.desk.watched.length + ' videos watched')
    const deskNote = deskReason(
      s.desk,
      { network: w.signal, power: w.grid || s.charge >= c.laptopWh },
      s.day,
    )
    if (deskNote) add(notes, 'small', deskNote)
    for (const item of s.desk.notes)
      add(
        notes,
        'small',
        item.topic +
          ' · ' +
          item.value +
          ' · ' +
          date(s, item.day) +
          ' · ' +
          (s.desk.index.includes(item.topic)
            ? 'indexed'
            : item.verified
              ? 'verified'
              : 'unchecked') +
          (staleNote(item, s.day) ? ' · stale ' + noteAge(item, s.day) + ' d' : ''),
      )
    for (const line of s.answers) add(notes, 'p', line)
  }
  const comparisons = new Map([
    [
      'preserves:compare',
      [
        ['preserves:fresh', 'Continue eating fresh', 'Eat fresh'],
        ['preserves:keep', 'Continue saving surplus', 'Save surplus'],
      ],
    ],
    [
      'foodYear:compare',
      [
        ['foodYear:staple', 'Continue potato first', 'Potato first'],
        ['foodYear:varied', 'Continue with a mixed basket', 'Mixed basket'],
      ],
    ],
    [
      'winter:compare',
      [
        ['winter:basic', 'Continue routine only', 'Routine'],
        ['winter:prepare', 'Continue with preparation', 'Prepared'],
      ],
    ],
    [
      'maintenance:compare',
      [
        ['maintenance:early', 'Continue with early service', 'Early service'],
        ['maintenance:late', 'Continue after waiting', 'Wait for failure'],
      ],
    ],
    [
      'supply:compare',
      [
        ['supply:reserve', 'Continue with a reserve', 'Keep a spare'],
        ['supply:wait', 'Continue with later orders', 'Order after diagnosis'],
      ],
    ],
  ])
  const namesByStrategy = new Map(
    [...comparisons.values()].flat().map(([id, , label]) => [id, label]),
  )
  function branchLabel(path: string[]) {
    for (let i = path.length - 1; i >= 0; i--) {
      const label = namesByStrategy.get(path[i])
      if (label) return label + ' · '
    }
    return ''
  }
  function render(written = false) {
    menu.replaceChildren()
    slots.forEach(
      (x, i) =>
        (add(
          menu,
          'option',
          i +
            1 +
            ' · ' +
            (!x?.config ||
            !Array.isArray(x.path) ||
            !x.path.every((id) => typeof id === 'string') ||
            (x.mode === 'home') === practice
              ? 'Recovery copy'
              : (x.path.includes('debug:start') ? 'DEBUG · ' : '') +
                branchLabel(x.path) +
                x.config.player +
                ' · ' +
                (x.mode === 'home' ? x.config.village : title(x.mode))),
        ).value = String(i)),
    )
    menu.selectedIndex = index
    const w = weather(s),
      c = s.cfg
    document.querySelector('#contents')!.textContent = s.debug ? '☰ Debug' : '☰ Notebook'
    heading.textContent = date(s)
    document.title = title(s.mode) + ' · ' + date(s)
    clock.textContent =
      (practice ? w.temp + ' °C · ' + (w.rain ? 'rain' : 'dry') : 'Day ' + (s.day + 1)) +
      ' · ' +
      s.cash +
      ' zł'
    if (drawer.open) drawer.close()
    pages.replaceChildren()
    main.replaceChildren()
    const feed = entryFeed()
    const info = add(main, 'aside')
    info.setAttribute('aria-live', 'polite')
    const scenario = s.mode === 'home' ? null : scenarios[s.mode]
    if (scenario)
      add(
        info,
        'strong',
        scenario.title +
          ' · ' +
          (s.day >= scenario.days ? 'Review' : 'Day ' + (s.day + 1) + ' of ' + scenario.days),
      )

    const today = condition(s)
    if (!practice) {
      const [score, ...detail] = indexLines(s)
      const progress = panel(info, score)
      progress.className = 'condition'
      add(progress, 'small', returnNote(s.years))
      for (const line of detail) add(progress, 'small', line)
      const suggestion = improvements(s, w.window).find((item) =>
        actions(s).some(
          (a) => a.id === item.id && !a.block && (!c.restFirst || a.min + c.quietMin <= s.left),
        ),
      )
      const nextProject = projectLine(s)
      if (nextProject) add(progress, 'small', nextProject)
      else if (suggestion) add(progress, 'small', suggestion.why)
      else if (pauseProjects(s)) add(progress, 'small', pauseProjects(s))
      add(
        progress,
        'small',
        c.restFirst
          ? 'Optional upgrades can wait at ' +
              c.enoughPercent +
              '% per need. Food, water, heat and time off come first.'
          : 'Average local supply over up to 365 days.',
      )
      add(
        progress,
        'small',
        'Food averages four weekly targets. See What I ate for gaps. Power counts electricity used. A dash means no demand.',
      )
      add(
        progress,
        'small',
        'Starting supplies, purchases and exchanges earn no credit. Cash costs stay visible separately.',
      )
      if (s.day) {
        const history = panel(
          info,
          'Progress · food, garden time, ' + (c.mentalLoad ? 'stress and costs' : 'and costs'),
        )
        history.className = 'condition'
        chart(history, trends(s))
      }
      const stats = panel(
        info,
        'Health ' +
          s.health +
          '/5   ·   Fatigue ' +
          s.fatigue +
          '/5   ·   ' +
          (c.mentalLoad ? 'Stress ' + effort(s).now + '/5 · ' : '') +
          today.weather,
      )
      stats.className = 'condition'
      if (c.mentalLoad) for (const line of mindLines(s)) add(stats, 'small', line)
      add(
        stats,
        'small',
        (s.missed.length ? 'Last night I ran short of ' + s.missed.join(' and ') + '. ' : '') +
          'Health tracks immediate shortages of food, water and heat. Check What I ate for nutrition.',
      )
      add(
        stats,
        'small',
        (today.lost ? today.lost + ' min lost to fatigue today. ' : '') +
          'If I stop now, tomorrow’s fatigue is ' +
          today.tomorrow +
          '/5. Leaving 30 min free helps.',
      )
      add(
        stats,
        'small',
        s.water +
          (c.upkeep ? ' L utility · ' + potable(s) + ' L drinking · ' : ' L water · ') +
          stock(s) +
          ' kg food · ' +
          s.fuel +
          ' fuel bundles · ' +
          s.charge +
          ' Wh',
      )
    }
    const weedCount = weeds(s).length
    const due = [
      shipment(s),
      ...today.trouble,
      !practice && s.field.issue && !s.last.includes(symptom(s)) && symptom(s),
      weedCount ? 'Weeding due · ' + weedCount + (weedCount === 1 ? ' bed' : ' beds') : '',
      s.near.due >= 0 ? 'Spare owed · ' + date(s, s.near.due) : '',
      s.near.waiting ? s.world.settings.neighbour + ' needs a spare' : '',
      s.promise === s.day ? 'Help due' : '',
      s.due >= 0 && s.due <= s.day ? 'Return drill' : '',
      w.bill ? 'Bill tonight' : '',
      s.storeLeft ? 'Food store · ' + s.storeLeft + ' min left' : '',
      s.beds.some((b) => b.ready) ? 'Harvest ready' : '',
      s.beds.some((b) => b.covered && b.crop && !b.ready && !b.wet) ? 'Dry under cover' : '',
    ].filter(Boolean)
    if (due.length) add(info, 'small', due.join(' · '), 'trouble')
    if (scenario && s.day >= scenario.days) {
      const result = panel(main, 'What changed?')
      result.open = s.day === scenario.days && !s.today.length
      add(result, 'p', scenario.question)
      add(result, 'p', extension!.outcome(s))
      add(result, 'p', 'The experiment is over. I can keep living here.')
    }
    const choices = practice ? main : add(main, 'section', '', 'choices')
    if (!practice) choices.setAttribute('aria-label', 'Next actions')
    const choicesTitle = add(choices, 'h2', 'What next?', 'choice-title')
    add(choicesTitle, 'small', s.left + ' min left')
    const options = actions(s),
      pick =
        (slot()
          .path.at(-1)
          ?.match(/^away:go(?:Alone)?:/)
          ? firstJob(s)
          : undefined) ?? priority(s)
    function action(p: Element, a: (typeof options)[number], recheck?: string) {
      const cost = [a.min + ' min', a.cost ? a.cost + ' zł' : '', a.wh ? a.wh + ' Wh' : '']
        .filter(Boolean)
        .join(' · ')
      button(p, a.label, () => act(a.id, recheck), a.block || cost).disabled = !!a.block
    }
    const lessonCase = seminars.find((x) => x.id === s.course.pending)
    if (lessonCase) {
      add(choices, 'p', lessonCase.question)
      for (const a of options.filter((a) => a.id.startsWith('answer:'))) action(choices, a)
    }
    const practiceQuestion = reviewPrompt(s)
    if (practiceQuestion) {
      const review = panel(choices, 'Review a garden task')
      review.open = true
      if (!s.last.includes(practiceQuestion) && !practiceQuestion.endsWith(s.last))
        add(review, 'p', practiceQuestion)
      for (const a of options.filter((a) => a.id.startsWith('try:'))) action(review, a)
    }
    const comparison = slot().path.at(-1)
    const tripCheck = /^away:(check|checkAlone):(\d+)$/.exec(comparison ?? '')
    if (!practice && tripCheck) {
      const alone = tripCheck[1] === 'checkAlone'
      const days = Number(tripCheck[2])
      const { blocked, cost } = tripPlan(s, days, alone)
      button(
        choices,
        (alone ? 'Leave alone for ' : 'Leave for ') + days + ' days',
        () => act((alone ? 'away:goAlone:' : 'away:go:') + days),
        blocked || cost + ' zł',
      ).disabled = !!blocked
      const prep = panel(choices, 'Prepare before leaving')
      if (
        c.backyard &&
        !s.read.includes('mulch') &&
        s.beds.some((b) => b.crop && !b.ready && !b.mulch)
      )
        button(
          prep,
          'Study mulch · Backyard p. 114',
          () => act('learn:mulch', comparison),
          '20 min',
        ).disabled = s.left < 20
      for (const a of options) {
        if (
          a.id === 'field:weed' ||
          a.id.startsWith('fruit:pick:') ||
          a.id.startsWith('gravity:') ||
          a.id.startsWith('mulch:') ||
          a.id.startsWith('lift:') ||
          a.id.startsWith('plot:lift:') ||
          ['return', 'help', 'pump', 'service', 'install', 'irrigate', 'tech:run', 'dry'].includes(
            a.id,
          )
        )
          action(prep, a, comparison)
      }
      add(prep, 'small', 'The trip check updates after each task.')
    }
    const paths = comparisons.get(comparison ?? '')
    if (!practice && paths) {
      const when =
        comparison === 'winter:compare' || comparison === 'preserves:compare'
          ? 'in March'
          : comparison === 'foodYear:compare'
            ? 'after one year'
            : 'after 30 days'
      add(choices, 'small', 'Continue ' + when + ' in a new diary. Today stays saved.')
      for (const [strategy, label] of paths) {
        button(choices, label, () => {
          const branch = structuredClone(slot())
          branch.path[branch.path.length - 1] = strategy
          load(branch)
        })
      }
    }
    if (!practice && s.field.issue && !s.field.issue.tried) {
      const patch = panel(choices, 'Look closer · wilting leaves')
      patch.open = true
      for (const a of options)
        if (a.group === 'Field checks' && a.id !== 'field:weed' && a.id !== pick?.id)
          action(patch, a)
    }
    if (pick) action(choices, pick)
    if (s.storeLeft) {
      const work = options.find((a) => a.id === 'store:work')
      if (work && pick?.id !== work.id) action(choices, work)
    }
    const pending = s.intent && s.intent.due <= s.day
    if (pending) {
      if (s.intent!.due < s.day || pick?.id !== s.intent!.id)
        add(choices, 'small', 'Still on my list · ' + s.intent!.label)
      const row = add(choices, 'div', '', 'plan-links')
      button(row, 'Move to tomorrow', () => act('later'))
      button(row, 'Cross it off', () => act('drop'))
    }
    const consult = options.find((a) => a.id === 'advice')
    if (
      pick?.id !== 'advice' &&
      consult &&
      !consult.block &&
      s.mode === 'home' &&
      !s.today.includes('advice')
    )
      action(choices, consult)
    if (s.today.at(-1) === 'advice' && s.reference && !s.read.includes(s.reference) && s.left >= 20)
      button(choices, 'Read the suggested page', () => act('learn:' + s.reference), '20 min')
    if (!practice) {
      const report = panel(choices, 'Write a status entry')
      for (const [topic, title] of Object.entries(reports))
        if (
          (topic !== 'services' || c.upkeep) &&
          (topic !== 'soil' || (c.ogorod && c.soilCycles)) &&
          (topic !== 'orchard' || c.orchard) &&
          (topic !== 'mind' || c.mentalLoad)
        )
          button(report, title, () => act('status:' + topic))
      const jars = panel(report, 'Rehearse preserving tomatoes')
      add(
        jars,
        'small',
        'Same weather through February. One household sets aside tomatoes it can’t finish fresh.',
      )
      button(jars, 'Compare winter meals', () => act('preserves:compare'), 'No time used')
      button(
        jars,
        s.preserving ? 'Switch to eating fresh' : 'Save surplus for winter',
        () => act(s.preserving ? 'preserves:off' : 'preserves:on'),
        'From today',
      )
      const food = panel(report, 'Rehearse a food year')
      add(
        food,
        'small',
        'Same weather. Compare how much of each week’s food needs we covered at home and overall.',
      )
      if (!s.useWeeklyBasket)
        button(food, 'Use the new weekly basket', () => act('foodYear:weekly'), 'From today')
      button(food, 'Compare food plans', () => act('foodYear:compare'), 'No time used')
      button(
        food,
        s.varied ? 'Switch to potatoes first' : 'Switch to a mixed basket',
        () => act(s.varied ? 'foodYear:basic' : 'foodYear:mix'),
        'From today',
      )
      if (c.well) {
        const supply = panel(report, 'Rehearse spare deliveries')
        add(
          supply,
          'small',
          'Same 30 days of chores. Order when the shelf is empty or only after diagnosis. Both wait for the van. Delivery takes ' +
            c.spareDays +
            ' days plus any muddy days.',
        )
        button(supply, 'Compare spare orders', () => act('supply:compare'), 'No time used')
        const trial = panel(report, 'Rehearse pump maintenance')
        add(
          trial,
          'small',
          'Same 30 days of chores. One household services the pump at ' +
            c.serviceWarning +
            ' runs left if time and spares allow. The other waits for a stop. Neither buys spares.',
        )
        button(trial, 'Compare pump care', () => act('maintenance:compare'), 'No time used')
      }
      const winter = panel(report, 'Rehearse winter')
      add(
        winter,
        'small',
        'Two copies run to 1 March with the same weather, chores, harvesting and paid work when cash runs low. Neither plants new crops. One also tries to seal the house and build a store.',
      )
      button(winter, 'Compare both winters', () => act('winter:compare'), 'No time used')
      const expansion = panel(report, 'Compare one more bed')
      add(
        expansion,
        'small',
        'Same seed, weather and starting pantry for one year. One copy keeps the plan, one adds a bed, one shifts a bed’s area into open rows and one tries a simpler mixed basket.',
      )
      button(expansion, 'Compare the plot', () => act('garden:compare'), 'No time used')
      button(
        expansion,
        'Compare under short days or stress',
        () => act('garden:time'),
        'No time used',
      )
      if (options.some((a) => a.id === 'expand' && !a.block))
        button(expansion, 'Mark out another bed', () => act('expand'), 'Normal action')
      if (options.some((a) => a.id === 'plot:open' && !a.block))
        button(expansion, 'Shift one bed’s area to rows', () => act('plot:open'), 'Normal action')
      const budget = panel(report, 'Rehearse a purchase')
      add(
        budget,
        'small',
        'Same household, cash and jobs. Compare buying now, saving, repairing and doing without; the reserve keeps bills, food and known services first.',
      )
      button(budget, 'Compare purchase choices', () => act('money:compare'), 'No time used')
      const badYear = panel(report, 'Rehearse a bad year')
      add(
        badYear,
        'small',
        'Same household and weather. One run has uninterrupted supplies; the others add a blocked road, no signal for paid work, or a stopped pump. The comparison uses no time and keeps the real diary.',
      )
      button(badYear, 'Compare a bad year', () => act('resilience:compare'), 'No time used')
    }
    const all = panel(choices, 'Choose another task')
    for (const group of new Set(options.map((a) => a.group))) {
      const section = panel(all, group)
      for (const a of options.filter((a) => a.group === group)) action(section, a)
    }
    const planner = panel(choices, s.intent ? 'Change my plan' : 'Plan one thing')
    if (s.intent) add(planner, 'p', date(s, s.intent.due) + ' · ' + s.intent.label)
    const forecast = options.find((a) => a.id === 'forecast')
    if (forecast) action(planner, forecast)
    const plan = add(planner, 'select')
    plan.setAttribute('aria-label', 'Choose one priority')
    for (const group of new Set(options.map((a) => a.group))) {
      const g = add(plan, 'optgroup')
      g.label = group
      for (const a of options.filter((a) => a.group === group))
        add(g, 'option', a.label).value = a.id
    }
    plan.value = options.some((a) => a.id === s.intent?.id)
      ? s.intent!.id
      : (pick?.id ?? options[0].id)
    const cost = add(planner, 'small')
    function describe() {
      const a = options.find((a) => a.id === plan.value)!
      cost.textContent = [
        a.min + ' min',
        a.cost ? a.cost + ' zł' : '',
        a.wh ? a.wh + ' Wh' : '',
        a.block ? 'Today · ' + a.block : '',
      ]
        .filter(Boolean)
        .join(' · ')
    }
    plan.onchange = describe
    describe()
    const row = add(planner, 'div', '', 'plan-links')
    button(row, 'Focus today', () => act('focus:' + plan.value))
    button(row, 'Leave for tomorrow', () => act('tomorrow:' + plan.value))
    if (s.intent && !pending) button(planner, 'Cross it off', () => act('drop'))
    writeNote(choices)
    button(choices, 'Finish today →', () => act('end'), '', practice ? 'primary' : 'finish')
    const skip = panel(choices, 'Plan a break or repeat chores')
    add(
      skip,
      'small',
      'Chores keep promises, return tools, service the pump with available spares, refill water, wash, irrigate, buy potatoes if short and gather fuel. Work ahead pauses for plans, month end, low supplies or a harvest.',
    )
    button(skip, 'Chores and sleep', () => act('routine'))
    if (!pending && !s.beds.some((b) => b.ready))
      button(skip, 'Work ahead until a decision', () => act('until'), 'up to 30 days')
    button(skip, 'Repeat for seven days', () => act('routine7'))
    button(skip, practice ? 'Take seven days off' : 'Stay home · seven days off', () => act('week'))
    if (!practice) {
      add(
        skip,
        'small',
        'Everyone leaves. Meals and water come from outside. No chores or heating. Only the valve and gravity kit can water beds.',
      )
      for (const days of tripLengths)
        button(
          skip,
          'Check a ' + days + '-day trip',
          () => act('away:check:' + days),
          'No time used',
        )
      if (c.people > 1) {
        add(
          skip,
          'small',
          'I leave alone. ' +
            s.helper.name +
            ' stays home, eats and drinks there, and can cover one harvest and one water check on available days.',
        )
        for (const days of tripLengths)
          button(
            skip,
            'Check a ' + days + '-day trip alone',
            () => act('away:checkAlone:' + days),
            'No time used',
          )
      }
    }
    if (!practice) debugPanel()
    balances()
    notebook()
    school()

    const map = panel(pages, s.world.settings.village + ' · map and history')
    map.append(landscape(s.world))
    add(map, 'p', c.region + ' · ' + s.world.seed + ' · River ' + s.world.settings.river)
    add(
      map,
      'small',
      '1 Home · 2 Orchard · 3 Greenhouse · 4 Shop · 5 ' +
        s.world.settings.grower +
        ' · 6 ' +
        s.world.settings.neighbour,
    )
    for (const h of s.world.history) add(map, 'small', -h.year + ' years ago · ' + h.event)
    setup()
    const model = panel(pages, 'What this model assumes')
    add(
      model,
      'p',
      'Fictional weather, costs and deadlines. A kilogram represents a food allowance, not a complete diet. All figures are for comparing plans. A day closes with meals, water, warmth and bills before rain and grid charging.',
    )
    add(
      model,
      'p',
      'Study and AI are simulated locally. Planning uses visible balances. Heating estimates use verified notes in the index. Personal notes stay private. A routine skips tasks it cannot afford. Tomorrow’s forecast can miss rain or differ by up to 2 °C.',
    )
    add(
      model,
      'p',
      'Soil and crop growth are game estimates. Compost increases moisture capacity. A cover adds 4 °C and blocks rain. Heat, cold, drought and saturated clay can each cost a day of growth.',
    )
    add(
      model,
      'p',
      'The self-sufficiency index is the mean of the last 365 completed days of homegrown food, well and rain water, gathered heat and local electricity; a new diary uses the days available. Food is four targets in seven-day blocks: energy, protein, fat and vegetables. It omits micronutrients, individual needs and preparation losses. A full score is not a complete diet.',
    )
    add(
      model,
      'p',
      'A normal day has 300 free minutes by default. Actions reserve minutes at once; fatigue reduces tomorrow, and study and leisure do not count as recorded work. The bill is 65 zł a month by default. Food, fuel, tools, repairs and utilities are game settings, not Polish tariffs. Eastern Poland near Lublin is a provisional setting: weather, soil, prices and household costs are synthetic, and local uncertainty has not been measured.',
    )
    add(
      model,
      'p',
      'Known unresolved evidence: electric backup heat can draw mains power without a use-based charge, so a heater repair can be postponed; a two-person open-row plan can exceed the 20 h/week target. Reproducible comparisons and limits are in SIMULATION.md, not guarantees of real harvests, income or health.',
    )
    save()
    function jump() {
      const bottom = feed.getBoundingClientRect().bottom + scrollY
      const latest = feed.lastElementChild!.getBoundingClientRect().top + scrollY
      const y = Math.min(latest - 62, bottom - innerHeight * 0.52)
      scrollTo(0, y < 120 ? 0 : y)
    }
    const latestButton = document.querySelector<HTMLButtonElement>('#latest')!
    latestButton.textContent = date(s) + ' ↓'
    latestButton.onclick = jump
    jump()
    if (written && !s.debug) writeEntry?.(feed.lastElementChild!)
    book?.render(s.last, s.debug)
  }
  menu.onchange = () => {
    book?.pause()
    const next = menu.selectedIndex
    try {
      s = restore(slots[next], family)
    } catch {
      menu.selectedIndex = index
      status.textContent = 'Could not replay this diary. Downloading its original data.'
      download('diary-recovery.json', JSON.stringify(slots[next]))
      return
    }
    index = next
    render()
  }
  document.querySelector<HTMLButtonElement>('#reset')!.onclick = () =>
    load(fresh(s.mode, s.world.seed, slot().config), true)
  let raw: string | null = null
  try {
    raw = localStorage.getItem(key)
  } catch {
    storageUnavailable = true
    readError = true
  }
  try {
    const data = JSON.parse(raw ?? 'null')
    if (data) {
      const order = [...new Set<number>([data.index, ...data.slots.map((_: Save, i: number) => i)])]
      const usable = order.find((i) => {
        try {
          s = restore(data.slots[i], family)
          return true
        } catch {
          return false
        }
      })
      if (usable === undefined) throw Error('No readable diary')
      slots = data.slots
      index = usable
      render()
      if (index !== data.index)
        status.textContent = 'Opened a readable diary. Select the failed diary to export its data.'
    } else
      load(
        fresh(
          practice ? names[1] : 'home',
          practice ? 'Lublin-17' : 'Lublin-18',
          practice ? {} : arrival,
        ),
        true,
      )
  } catch {
    readError = true
    if (raw) {
      const original = raw
      button(document.body, 'Export original diaries', () => download('diaries.json', original))
    }
    load(
      fresh(
        practice ? names[1] : 'home',
        practice ? 'Lublin-17' : 'Lublin-18',
        practice ? {} : arrival,
      ),
    )
  }
}
