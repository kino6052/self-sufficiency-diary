export const starts = {
  rush: {
    name: 'A short night',
    due: 780,
    rain: 2880 + 960,
    fatigue: 5,
    opening:
      'I was awake until four. The wheelbarrow is still outside. Did Ania say she needed it this weekend?',
  },
  rain: {
    name: 'A grey morning',
    due: 1440 + 960,
    rain: 720,
    fatigue: 1,
    opening:
      'The kitchen is dark enough to need a lamp. There are still boxes on the grass from moving day.',
  },
  quiet: {
    name: 'A clear morning',
    due: null,
    rain: null,
    fatigue: 2,
    opening:
      'I slept well for once. Something about having an empty weekend makes me feel I should fill every minute.',
  },
}
export type Start = keyof typeof starts
export const days = ['Friday', 'Saturday', 'Sunday']
export const labels = {
  defer: 'Set this aside for today',
  reopen: 'Reopen the things I set aside',
  question: 'What if I leave this until later?',
  ask: 'Ask when Ania needs her wheelbarrow',
  forecast: 'Check the weekend forecast',
  walk: 'Walk around the plot',
  focusGarden: 'Choose the garden',
  focusLoan: 'Choose the wheelbarrow',
  focusBoxes: 'Choose the boxes',
  focusRest: 'Keep today for myself',
  return: 'Wheel it back to Ania',
  pickup: 'Meet Ania at the gate',
  shelter: 'Move the boxes into the shed',
  replace: 'Find another stack of clean boxes',
  research: 'Read about building a bed',
  trial: 'Mark one small patch with string',
  build: 'Build the bed from spare boards',
  lunch: 'Stop for lunch',
  novel: 'Sit outside with a novel',
  call: 'Phone a friend',
  film: 'Watch a film with Ania',
  close: 'Leave the rest of today free',
}
export type Action = keyof typeof labels
export const priorities = {
  garden: 'The garden',
  loan: 'The wheelbarrow',
  boxes: 'The boxes',
  rest: 'Time for myself',
}
type Focus = keyof typeof priorities
const focusFor: Partial<Record<Action, Focus>> = {
  focusGarden: 'garden',
  focusBoxes: 'boxes',
  focusLoan: 'loan',
  focusRest: 'rest',
  return: 'loan',
  pickup: 'loan',
  shelter: 'boxes',
  replace: 'boxes',
  trial: 'garden',
  build: 'garden',
  research: 'garden',
  novel: 'rest',
  call: 'rest',
  film: 'rest',
}
const minutes: Record<Action, number> = {
  defer: 5,
  reopen: 5,
  question: 10,
  ask: 10,
  forecast: 5,
  walk: 20,
  focusGarden: 5,
  focusLoan: 5,
  focusBoxes: 5,
  focusRest: 5,
  return: 50,
  pickup: 15,
  shelter: 20,
  replace: 90,
  research: 60,
  trial: 30,
  build: 180,
  lunch: 45,
  novel: 65,
  call: 40,
  film: 120,
  close: 0,
}
export type State = {
  start: Start
  day: number
  time: number
  focus?: Focus
  deferred: Focus[]
  fatigue: number
  joy: number
  reads: number
  researchMinutes: number
  today: Action[]
  path: Action[]
  entries: { day: number; time: number; text: string }[]
  returned: boolean
  missed: boolean
  spoiled: boolean
  stored: boolean
  trial: boolean
  built: boolean
  finished: boolean
}
export function begin(start: Start): State {
  const opening = starts[start].opening
  return {
    start,
    day: 1,
    time: 540,
    deferred: [],
    fatigue: starts[start].fatigue,
    joy: 0,
    reads: 0,
    researchMinutes: 0,
    today: [],
    path: [],
    entries: [{ day: 1, time: 540, text: opening }],
    returned: false,
    missed: false,
    spoiled: false,
    stored: false,
    trial: false,
    built: false,
    finished: false,
  }
}
export function clock(time: number) {
  return (
    String(Math.floor((time % 1440) / 60)).padStart(2, '0') +
    ':' +
    String(time % 60).padStart(2, '0')
  )
}
export function when(time: number) {
  return days[Math.floor(time / 1440)] + ' ' + clock(time)
}
export function duration(p: State, id: Action) {
  if (id === 'close') return 0
  const work = ['return', 'shelter', 'replace', 'trial', 'build', 'research'].includes(id)
  const tired = work && p.fatigue >= 5 ? Math.ceil(minutes[id] / 2) : 0
  const setup = work && p.focus ? (p.focus === focusFor[id] ? -10 : 15) : 0
  return minutes[id] + tired + setup
}
const closing = 1200
export function options(p: State): Action[] {
  return available(p).filter((id) => p.time + duration(p, id) <= closing)
}
export function available(p: State): Action[] {
  if (p.finished) return []
  const ids: Action[] = []
  if (p.deferred.length) ids.push('reopen')
  if (p.focus && p.focus !== 'rest') ids.push('defer')
  if (p.focus && p.today.at(-1) !== 'question') ids.push('question')
  if (!p.returned && !p.path.includes('ask')) ids.push('ask')
  if (!p.path.includes('forecast') && !p.spoiled) ids.push('forecast')
  if (!p.path.includes('walk')) ids.push('walk')
  if (!p.built && !p.trial) ids.push('focusGarden')
  if (!p.returned) ids.push('focusLoan')
  if (!p.stored) ids.push('focusBoxes')
  ids.push('focusRest')
  if (!p.returned) {
    ids.push('return')
    if (p.path.includes('ask') && !p.missed) ids.push('pickup')
  }
  if (!p.stored) ids.push(p.spoiled ? 'replace' : 'shelter')
  if (!p.built && !p.trial) {
    ids.push('research', 'build')
    if (p.path.includes('walk')) ids.push('trial')
  }
  if (p.time >= 660) ids.push('lunch')
  ids.push('novel', 'call')
  if (p.day === 2) ids.push('film')
  ids.push('close')
  return ids.filter(
    (id) =>
      !p.deferred.includes(focusFor[id]!) &&
      (id === 'defer' ||
        id === 'reopen' ||
        id === 'research' ||
        id === 'question' ||
        id.startsWith('focus') ||
        !p.today.includes(id)) &&
      (!id.startsWith('focus') || p.focus !== focusFor[id]),
  )
}
function events(p: State, end: number) {
  const { due, rain } = starts[p.start]
  const dayStart = (p.day - 1) * 1440
  const items: [number, string][] = []
  if (due !== null && !p.returned && !p.missed && due < dayStart + end) {
    p.missed = true
    items.push([
      due,
      'Ania needed the barrow. She had to carry the compost in buckets. I wish I’d asked earlier.',
    ])
  }
  if (rain !== null && !p.stored && !p.spoiled && rain < dayStart + end) {
    p.spoiled = true
    items.push([
      rain,
      'Rain soaked the cardboard. When I tried lifting a box, the bottom came away. I still need boxes for my books.',
    ])
  }
  for (const [t, text] of items.sort((a, b) => a[0] - b[0]))
    p.entries.push({ day: p.day, time: t % 1440, text })
}
const articles = [
  'The first plan called for timber. I already have boards in the shed. I started copying the dimensions.',
  'Another writer swears by a different size. I redrew everything. I haven’t actually looked at the ground yet.',
  'I opened a page I’d already read. The photograph looked so familiar.',
  'Another hour or more gone. I was hoping someone would tell me which choice I wouldn’t regret.',
]
export function act(state: State, id: Action): State {
  if (!options(state).includes(id)) throw Error('Unavailable decision: ' + id)
  const p = {
    ...state,
    path: [...state.path, id],
    today: [...state.today, id],
    entries: [...state.entries],
  }
  const cost = duration(state, id)
  const { rain, due } = starts[p.start]
  const note = (text: string) => p.entries.push({ day: p.day, time: p.time, text })
  if (id === 'close') {
    note('I closed the notebook and left the rest of the day unplanned.')
    events(p, closing)
    p.time = closing
    note(
      p.today.some((a) => ['call', 'film', 'novel'].includes(a))
        ? 'I want to remember the good part of today as well as the errands.'
        : p.fatigue >= 6
          ? 'I was too tired even to pick up my book.'
          : 'The evening was quiet. I let it be.',
    )
    if (p.day === 3) {
      p.finished = true
      return p
    }
    p.day++
    p.time = 540
    p.deferred = []
    p.focus = undefined
    p.fatigue = Math.max(0, p.fatigue - 4)
    p.today = []
    note(
      (p.fatigue >= 4
        ? 'Even after sleeping I feel yesterday in my shoulders. '
        : 'I put the kettle on. ') +
        (p.day === 2
          ? 'Ania suggested we watch a film today.'
          : 'Sunday already. What actually has to happen today?'),
    )
    return p
  }
  const end = p.time + cost
  events(p, end)
  p.time = end
  switch (id) {
    case 'defer':
      p.deferred = [...p.deferred, p.focus!]
      note(
        'I crossed “' +
          priorities[p.focus!].toLowerCase() +
          '” off today’s list. I can come back to it.',
      )
      p.focus = undefined
      break
    case 'reopen':
      p.deferred = []
      note('I unfolded the part of the list I had tucked away.')
      break
    case 'question':
      switch (p.focus) {
        case 'loan':
          note(
            p.returned
              ? 'It’s already back. I can let that one go.'
              : p.missed
                ? 'She already had to manage without it. I can still take it back.'
                : !p.path.includes('ask')
                  ? 'I don’t know when Ania needs it. I could just ask.'
                  : due === null
                    ? 'She said next week. I can leave it alone.'
                    : 'I promised myself I’d get it there by ' + when(due) + '.',
          )
          break
        case 'boxes':
          note(
            p.stored
              ? 'The boxes are safe.'
              : p.spoiled
                ? 'I need replacements when I pack up the books.'
                : !p.path.includes('forecast')
                  ? 'It depends on the weather. Have I even looked?'
                  : rain === null
                    ? 'Dry through Sunday. There’s no rush.'
                    : 'If they’re still on the grass at ' + when(rain) + ', I could lose them.',
          )
          break
        case 'garden':
          note(
            p.trial || p.built
              ? 'I’ve done enough in the garden today.'
              : p.path.includes('walk')
                ? 'There’s no deadline. I can try the bare strip and keep the boards for later.'
                : 'Nothing is planted. I could walk around first and see if I even need a frame.',
          )
          break
        case 'rest':
          note('If I keep saving the book for when everything is done, I’ll never finish it.')
          break
      }
      break
    case 'ask':
      note(
        p.missed
          ? 'Ania told me what happened. I’ll have to take it back myself.'
          : (due === null
              ? '“Keep it until next week.”'
              : '“I need it by ' + when(due) + ', for the compost.”') +
              ' She can collect it if I bring it to the gate.',
      )
      break
    case 'forecast':
      note(
        p.spoiled
          ? 'I checked too late. The shower was in the forecast.'
          : rain === null
            ? 'Dry through Sunday. The cardboard can wait.'
            : 'Rain forecast for ' +
              when(rain) +
              '.' +
              (p.stored ? ' The boxes are safe.' : ' The moving boxes are still outside.'),
      )
      break
    case 'walk':
      note(
        p.built
          ? 'I walked the edge of the new frame, imagining where the first row might go.'
          : 'I found a bare strip beside the kitchen. I could mark a small patch there and see how it goes before building anything.',
      )
      break
    case 'focusGarden':
    case 'focusBoxes':
    case 'focusLoan':
    case 'focusRest':
      p.focus = focusFor[id]!
      note(
        p.focus === 'rest'
          ? 'I’m keeping time for myself. Starting a job would take 15 extra minutes.'
          : 'I’ve made a plan. Work on this takes 10 minutes less. Other jobs take 15 minutes more.',
      )
      break
    case 'pickup':
    case 'return':
      p.returned = true
      p.fatigue += id === 'return' ? 2 : 1
      note(
        p.missed
          ? id === 'pickup'
            ? 'I got to the gate too late to help. Ania picked it up afterwards.'
            : 'I apologised when I handed the barrow back.'
          : id === 'pickup'
            ? 'We met at the gate. Ania rolled it home.'
            : 'I walked the wheelbarrow back along the lane.',
      )
      break
    case 'shelter':
    case 'replace':
      p.fatigue++
      if (id === 'shelter' && p.spoiled)
        note('I got the wet pile under cover too late. I still need replacements.')
      else {
        p.stored = true
        note(
          id === 'replace'
            ? 'The shop saved some boxes for me. It took a second trip to bring them all home.'
            : 'The boxes are dry in the shed. They took up less room than I thought.',
        )
      }
      break
    case 'research':
      p.researchMinutes += cost
      note(
        p.reads === 1 && p.path.includes('walk')
          ? 'A second plan. I started copying it and thought about that bare strip again.'
          : articles[Math.min(p.reads, 3)],
      )
      p.reads++
      p.fatigue += 2
      break
    case 'build':
      p.built = true
      p.fatigue += 5
      note(
        'I finished a frame with the spare boards. It looks good. I still need soil and a plan for what to grow.',
      )
      break
    case 'trial':
      p.trial = true
      p.fatigue++
      note(
        'A piece of string, four sticks and a patch I can reach across. I’m going to try this first. The boards can stay in the shed.',
      )
      break
    case 'novel':
      p.joy++
      p.fatigue -= 2
      note(
        'I’d meant to read a few pages. I finished the chapter and another after that. I’d forgotten how funny this book was.',
      )
      break
    case 'lunch':
      p.fatigue -= 3
      note('Bread and soup. I sat down to eat instead of standing over the sink.')
      break
    case 'call':
      p.joy++
      p.fatigue--
      note('I phoned a friend. We talked about everything except the garden. I’m glad I called.')
      break
    case 'film':
      p.joy += 2
      p.fatigue -= 2
      note(
        'Ania came over with a film. We kept pausing it to argue about the ending. I hope we do this again.',
      )
      break
  }
  p.fatigue = Math.min(10, Math.max(0, p.fatigue))
  return p
}
export function run(start: Start, path: Action[]) {
  return path.reduce(act, begin(start))
}
export function retrospective(p: State) {
  return [
    p.missed
      ? 'Ania carried compost by hand. The barrow was still here at ' +
        when(starts[p.start].due!) +
        '.'
      : p.returned
        ? 'Ania had the barrow when she needed it.'
        : 'Ania didn’t need the barrow this weekend.',
    p.spoiled
      ? 'The boxes got wet.' + (p.stored ? ' I found replacements.' : ' I still need replacements.')
      : p.stored
        ? 'I stored the boxes dry.'
        : 'The weather held. I left the boxes outside.',
    p.trial
      ? 'I chose the small trial.'
      : p.built
        ? 'I have a frame to fill.'
        : 'I left the garden decision open.',
    'I spent ' + p.researchMinutes + ' minutes reading garden plans.',
    p.joy
      ? 'I also made time for ' +
        [
          p.path.includes('novel') ? 'fiction' : '',
          p.path.includes('film') ? 'a film' : '',
          p.path.includes('call') ? 'conversation' : '',
        ]
          .filter(Boolean)
          .join(', ') +
        '.'
      : 'I never got round to the novel, the film or a chat.',
  ]
}

function deadlines(p: State) {
  const { due, rain } = starts[p.start]
  const list: { time: number; name: string }[] = []
  if (!p.returned && !p.missed && due !== null && p.path.includes('ask'))
    list.push({ time: due, name: 'Ania needs the wheelbarrow' })
  if (!p.stored && !p.spoiled && rain !== null && p.path.includes('forecast'))
    list.push({ time: rain, name: 'Rain hits the boxes' })
  return list.sort((a, b) => a.time - b.time)
}
export function outlook(p: State) {
  const lines = deadlines(p).map((d) => d.name + ' · ' + when(d.time))
  if (p.missed && !p.returned)
    lines.push('Ania had to use buckets. I still owe her the wheelbarrow.')
  if (p.spoiled && !p.stored) lines.push('The boxes got wet. I need replacements.')
  return lines
}
export function preview(p: State, id: Action) {
  const minutes = duration(p, id)
  const end = id === 'close' ? closing : p.time + minutes
  if (end > closing) return minutes + ' min · ' + (end - closing) + ' min short'
  const risk = deadlines(p).find((d) => d.time < (p.day - 1) * 1440 + end)
  const cost = id === 'close' ? '' : minutes + ' min'
  return risk ? [cost, 'Too late · ' + risk.name].filter(Boolean).join(' · ') : cost
}
export function primary(p: State, id: Action) {
  const done =
    (p.focus === 'loan' && p.returned) ||
    (p.focus === 'boxes' && p.stored) ||
    (p.focus === 'garden' && (p.trial || p.built))
  if (id === 'trial' && p.today.at(-1) === 'walk') return true
  if (id === 'pickup' && p.path.includes('ask')) return true
  if (id === 'shelter' && p.path.includes('forecast') && starts[p.start].rain !== null) return true
  if (id === 'reopen' || id === 'replace' || (id === 'return' && p.missed)) return true
  if (!p.focus || done) return id.startsWith('focus') || ['ask', 'forecast', 'walk'].includes(id)
  if (id.startsWith('focus')) return false
  return (
    id === 'question' ||
    id === 'defer' ||
    focusFor[id] === p.focus ||
    (id === 'ask' && p.focus === 'loan') ||
    (id === 'forecast' && p.focus === 'boxes') ||
    (id === 'walk' && p.focus === 'garden') ||
    (id === 'lunch' && p.focus === 'rest')
  )
}
