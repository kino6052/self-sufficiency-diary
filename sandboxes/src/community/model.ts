export const starts = {
  open: { name: 'A quiet lane', extension: true, reschedule: true, saturday: true },
  busy: { name: 'Market week', extension: false, reschedule: true, saturday: true },
  away: { name: 'Family visits', extension: true, reschedule: false, saturday: false },
}
export const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const actions = {
  borrow: ['Borrow Ania’s drill until Wednesday', 20],
  rent: ['Rent a drill for the week · 45 zł', 30],
  fix: ['Mend the crate rack', 65],
  return: ['Take the drill back', 35],
  extend: ['Ask Ania for one more day', 10],
  apologise: ['Acknowledge missing the handover', 15],
  promise: ['Offer Marek a Wednesday lesson', 10],
  move: ['Ask Marek about Thursday instead', 10],
  prepare: ['Ask AI for a lesson plan', 20],
  teach: ['Teach Marek to make a video call', 70],
  setup: ['Set up the call for him', 25],
  retry: ['Arrange a second visit for Friday', 15],
  tea: ['Have tea with Ewa', 45],
  novel: ['Read a novel on the steps', 40],
  request: ['Ask Ania to lend her handcart', 10],
  help: ['Ask Marek to arrange a shared delivery', 10],
  paid: ['Book a delivery · 60 zł', 10],
  carry: ['Carry the crates in several trips', 90],
  end: ['Leave the evening free', 0],
} as const
export type Action = keyof typeof actions
export type Scenario = keyof typeof starts
export type State = {
  scenario: Scenario
  day: number
  time: number
  done: boolean
  path: Action[]
  today: Action[]
  tool: 'none' | 'borrowed' | 'rented' | 'returned'
  rack: boolean
  due: number
  late: boolean
  apologised: boolean
  appointment: number
  missed: boolean
  taught: boolean
  called: boolean
  alone: number
  spent: number
  delivery?: 'cart' | 'neighbor' | 'paid' | 'carried'
  entries: { day: number; text: string }[]
}
export function begin(scenario: Scenario): State {
  return {
    scenario,
    day: 1,
    time: 90,
    done: false,
    path: [],
    today: [],
    tool: 'none',
    rack: false,
    due: 3,
    late: false,
    apologised: false,
    appointment: 0,
    missed: false,
    taught: false,
    called: false,
    alone: 0,
    spent: 0,
    entries: [
      {
        day: 1,
        text: 'The apples arrive on Sunday. I need a drill to fix the rack.',
      },
    ],
  }
}
export function cost(s: State, id: Action) {
  return id === 'teach' && s.path.includes('prepare') ? 55 : actions[id][1]
}
export function options(s: State): Action[] {
  return available(s).filter((id) => cost(s, id) <= s.time)
}
export function available(s: State): Action[] {
  if (s.done) return []
  const ids: Action[] = []
  const has = (id: Action) => s.path.includes(id)
  if (s.day <= s.due && s.tool === 'none' && !has('borrow')) ids.push('borrow')
  if ((s.tool === 'none' || s.tool === 'returned') && !s.rack) ids.push('rent')
  if ((s.tool === 'borrowed' || s.tool === 'rented') && !s.rack) ids.push('fix')
  if (s.tool === 'borrowed') {
    ids.push('return')
    if (!has('extend') && !s.late) ids.push('extend')
  }
  if (s.late && s.tool !== 'borrowed' && !s.apologised) ids.push('apologise')
  if (s.day <= 3 && !has('promise')) ids.push('promise')
  if (s.appointment === 3 && !has('move')) ids.push('move')
  if (s.appointment && !has('prepare')) ids.push('prepare')
  if (s.appointment === s.day) ids.push('teach', 'setup')
  if (!s.appointment && s.day <= 5 && !s.taught && (s.missed || s.called) && !has('retry'))
    ids.push('retry')
  if (s.day >= 5 && !s.delivery) {
    if (s.day <= 6 && !has('request')) ids.push('request')
    if (s.day <= 6 && !has('help')) ids.push('help')
    ids.push('paid')
    if (s.day === 7) ids.push('carry')
  }
  ids.push('tea', 'novel', 'end')
  return ids.filter((id) => !s.today.includes(id))
}
export function act(s: State, id: Action): State {
  if (!options(s).includes(id)) throw Error('Unavailable choice')
  const c = starts[s.scenario]
  const n = {
    ...s,
    path: [...s.path, id],
    today: [...s.today, id],
    time: s.time - cost(s, id),
    entries: [...s.entries],
  }
  const note = (text: string) => n.entries.push({ day: n.day, text })
  switch (id) {
    case 'borrow':
      n.tool = 'borrowed'
      note('“Wednesday evening at the latest,” Ania said. I wrote it down.')
      break
    case 'rent':
      n.tool = 'rented'
      n.spent += 45
      note('The rental includes collection on Sunday. I paid 45 zł.')
      break
    case 'fix':
      n.rack = true
      note('The rack is straight again. The drill is still here.')
      break
    case 'return':
      n.tool = 'returned'
      note(
        s.late
          ? 'Ania had already borrowed another drill. I gave hers back.'
          : 'Ania checked the case and thanked me for being on time.',
      )
      break
    case 'extend':
      if (c.extension) n.due = 4
      note(
        c.extension
          ? 'Ania checked her calendar. “Thursday is fine.”'
          : '“I need it for my market stall.” Wednesday still stands.',
      )
      break
    case 'apologise':
      n.apologised = true
      note(
        'I apologised for making Ania chase another drill. “Next time, tell me before I need it.”',
      )
      break
    case 'promise':
      n.appointment = 3
      note(
        'Marek put Wednesday on his calendar. He wants to call his daughter without waiting for me.',
      )
      break
    case 'move':
      if (c.reschedule) n.appointment = 4
      note(
        c.reschedule
          ? 'Marek confirmed Thursday instead.'
          : 'Marek has family visiting on Thursday. We kept Wednesday.',
      )
      break
    case 'prepare':
      note(
        'AI suggested I let Marek practise the whole call himself. I made a short paper prompt in his words. That saves fifteen minutes of explanation.',
      )
      break
    case 'teach':
      n.taught = true
      n.called = true
      n.appointment = 0
      n.alone = 0
      note('Marek made the second call himself. He wrote the steps down in his own notebook.')
      break
    case 'setup':
      n.called = true
      n.appointment = 0
      n.alone = 0
      note('I made the call for him. As I left he asked whether I could come again next time.')
      break
    case 'retry':
      n.appointment = 5
      note('Marek agreed to practise on Friday.')
      break
    case 'tea':
      n.alone = 0
      note(
        s.alone >= 2
          ? 'I hadn’t realised how much I missed ordinary conversation. Ewa and I spent most of tea laughing.'
          : 'Ewa told me about the village cinema. We made no plans and exchanged no favors.',
      )
      break
    case 'novel':
      note('I sat on the steps with my novel until the light went. I wanted that time to myself.')
      break
    case 'request':
      if (!c.saturday)
        note('Ania is away with the cart. She gave me the number of the delivery service.')
      else if (s.tool === 'borrowed' || (s.late && !s.apologised))
        note(
          '“I’m still thinking about that drill,” Ania said. I’ll need another way to get the crates home.',
        )
      else {
        n.delivery = 'cart'
        note(
          s.late
            ? '“Thanks for talking about Wednesday. We can use the cart together.” Ania offered to come along.'
            : 'Ania offered the cart for the apple pickup. We agreed to bring it straight back together.',
        )
      }
      break
    case 'help':
      if (s.taught) {
        n.delivery = 'neighbor'
        note(
          'Marek organised a shared trip by video with his daughter. There’s space for my crates.',
        )
      } else
        note(
          'Marek couldn’t arrange the group call on his own. The shared trip went ahead without us.',
        )
      break
    case 'paid':
      n.spent += 60
      n.delivery = 'paid'
      note('I paid the shop 60 zł to bring the crates to my door.')
      break
    case 'carry':
      n.delivery = 'carried'
      note(
        'The last crate took me right up to supper. I spent all ninety minutes carrying them home.',
      )
      break
    case 'end':
      if (s.day === s.due && s.tool === 'borrowed') {
        n.late = true
        note('Ania came looking for the drill. I missed the agreed handover.')
      }
      if (s.appointment === s.day) {
        n.missed = true
        n.appointment = 0
        note('Marek waited for me. I never showed up.')
      }
      if (!s.today.some((a) => ['tea', 'teach', 'setup'].includes(a))) n.alone++
      if (s.day === 7) {
        n.done = true
        note('Sunday evening. I closed the gate and looked back at the promises I’d made.')
        break
      }
      n.day++
      n.time = 90
      n.today = []
      if (n.late && !s.late) note('I missed the handover yesterday. Ania still needs her drill.')
      if (s.appointment === s.day)
        note('Marek waited for me yesterday. I need to think about what I can promise him.')
      if (n.day === 5)
        note('The shop rang. Sunday’s crates will be left at the road. How will I get them home?')
      if (n.day === 7 && !n.delivery)
        note('The crates are by the road. Carrying them myself would take the whole evening.')
      if (n.alone === 2)
        note('Two days without sitting down with anyone. The kitchen feels very quiet.')
      if (n.day === n.appointment) note('Marek is expecting me today.')
      if (n.day === n.due && n.tool === 'borrowed') note('The drill is due back today.')
      break
  }
  return n
}
export function report(s: State) {
  return [
    s.delivery
      ? s.rack
        ? 'The apples are home on the repaired rack.'
        : 'The apples are home. The rack still needs work.'
      : 'The crates are waiting at the road.',
    s.tool === 'borrowed'
      ? 'I still owe Ania her drill.'
      : s.late
        ? 'I returned the drill late.' +
          (s.apologised ? ' We talked about it.' : ' I haven’t addressed the delay.')
        : s.path.includes('return')
          ? 'I returned the drill on time.'
          : 'I made no loan agreement.',
    (s.missed ? 'I missed an appointment. ' : '') +
      (s.taught
        ? 'Marek can now make calls independently.'
        : s.called
          ? 'I made the call. Marek still wants help.'
          : 'We didn’t practise the call.'),
    'I spent ' +
      s.spent +
      ' zł. We had tea ' +
      s.path.filter((id) => id === 'tea').length +
      ' times.',
  ]
}
export function run(scenario: Scenario, path: Action[]) {
  return path.reduce(act, begin(scenario))
}

export function decision(s: State): string {
  if (s.done) return ''
  if (s.tool === 'borrowed') {
    const trip = cost(s, 'return')
    if (s.appointment === s.due && !s.late) {
      const total = trip + cost(s, 'teach')
      const left = (s.day === s.due ? s.time : 90) - total
      return (
        days[s.due - 1] +
        ' · Lesson + return = ' +
        total +
        ' min. ' +
        (left < 0
          ? -left + ' min short.'
          : left === 0
            ? 'Fits with no time to spare.'
            : left + ' min spare.')
      )
    }
    if (s.day >= s.due)
      return (
        'Drill ' +
        (s.late ? 'overdue' : 'due today') +
        ' · ' +
        trip +
        ' min to return, ' +
        s.time +
        ' min left.'
      )
  }
  if (s.appointment === s.day)
    return s.time < cost(s, 'teach')
      ? 'Marek is waiting. The lesson needs ' + cost(s, 'teach') + ' min.'
      : 'Marek is waiting. Teach him or set up the call?'
  if (!options(s).some((id) => id !== 'end'))
    return s.time === 0 ? 'No time left today.' : 'Nothing else fits today.'
  if (s.day >= 5 && !s.delivery) return 'How will I get Sunday’s apples home?'
  if (!s.rack) {
    if (s.tool === 'none' || s.tool === 'returned')
      return available(s).includes('borrow')
        ? 'Borrow a drill or pay 45 zł to rent one?'
        : 'I still need a drill. Rental costs 45 zł.'
    return 'Fix the rack for Sunday’s apples · ' + cost(s, 'fix') + ' min.'
  }
  if (s.tool === 'borrowed') return 'When can I take the drill back?'
  if (s.appointment) return 'How will I help Marek on ' + days[s.appointment - 1] + '?'
  return 'Nothing due tonight. I can take the evening off.'
}
