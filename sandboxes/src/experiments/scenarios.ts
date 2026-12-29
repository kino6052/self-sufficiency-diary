import {
  begin as household,
  type Settings,
  type State,
} from '../../../game/src/simulation/state.ts'
export const scenarios = {
  barrel: {
    title: 'Rain for the beds',
    first: 'irrigate',
    start: '06-14',
    days: 7,
    question: 'Can I water the bed without emptying the house tank?',
    lesson: 'barrel',
  },
  battery: {
    title: 'One charge left',
    first: 'pump',
    start: '04-21',
    days: 3,
    question: 'Can I run the well and still use the laptop tonight?',
    lesson: 'power',
  },
  road: {
    title: 'Beyond the bridge',
    first: 'collect',
    start: '10-03',
    days: 5,
    question: 'The van stopped at the bridge. Do I fetch the boards or wait?',
    lesson: 'routes',
  },
  drill: {
    title: 'Due back tomorrow',
    first: 'borrow',
    start: '06-04',
    days: 4,
    question: 'Can I finish a store and return the drill in time?',
    lesson: 'tools',
  },
  heat: {
    title: 'A draught by the door',
    first: 'seal',
    start: '01-10',
    days: 10,
    question: 'How long will the fuel last if I leave that gap?',
    lesson: 'heat',
  },
  bed: {
    title: 'The last planting window',
    first: 'clear',
    start: '05-30',
    days: 8,
    question: 'Will clearing the old bed leave time to plant?',
    lesson: 'potato',
  },
  meals: {
    title: 'Who ate the harvest?',
    first: 'gift',
    start: '09-08',
    days: 12,
    question: 'If a sack leaves my pantry, did I eat it?',
    lesson: 'usage',
  },
  cash: {
    title: 'The bill on the table',
    first: 'work',
    start: '04-30',
    days: 7,
    question: 'I have a bill tonight. Do I sell my time or use my savings?',
    lesson: 'cash',
  },
  wash: {
    title: 'The washday backlog',
    first: 'wash',
    start: '07-08',
    days: 7,
    question: 'How much water will the overdue chores leave for tomorrow?',
    lesson: 'priority',
  },
  care: {
    title: 'A promise at the gate',
    first: 'promise',
    start: '05-29',
    days: 5,
    question: 'Can I spare tomorrow morning when the planting window closes?',
    lesson: 'promises',
  },
  library: {
    title: 'Offline by morning',
    first: 'study:download',
    start: '11-03',
    days: 5,
    question: 'Reception goes tomorrow. Which knowledge will stay here?',
    lesson: 'assistant',
  },
  repair: {
    title: 'The silent pump again',
    first: 'inspect',
    start: '12-12',
    days: 7,
    question: 'Should I spend my last spare before I know why the pump stopped?',
    lesson: 'outage',
  },
} as const

export function begin(mode = 'barrel', seed = 'Lublin-17', options: Settings = {}) {
  if (!Object.hasOwn(scenarios, mode)) throw Error('Unknown exercise')
  const setup = scenarios[mode as keyof typeof scenarios]
  const s = household('home', seed, {
    ...(mode === 'cash'
      ? { cash: 5 }
      : mode === 'drill'
        ? { boards: 4 }
        : mode === 'battery'
          ? { charge: 120 }
          : mode === 'care'
            ? { minutes: 180 }
            : {}),
    ...options,
  })
  s.mode = mode
  s.start = Date.parse('2026-' + setup.start + 'T00:00:00Z')
  s.openingAction = setup.first
  s.last = s.log[0].text = setup.question
  const { cfg, beds, food } = s
  if (mode === 'barrel')
    Object.assign(beds[0], {
      crop: 'potato',
      planted: -25,
      wet: 0,
      days: cfg.cropDays,
      lot: 'trial-1',
      growth: 20,
    })
  if (mode === 'meals' && cfg.storage > cfg.groceries)
    food.push({
      crop: 'tomato',
      kg: Math.min(8, cfg.storage - cfg.groceries),
      expires: 3,
      source: 'home',
      lot: 'first tomatoes',
    })

  if (mode === 'wash') s.dirt = 4
  if (mode === 'repair') s.pump = 0
  if (mode === 'battery') s.interruptions.push({ from: 0, until: 2, system: 'grid' })
  if (mode === 'library') s.interruptions.push({ from: 1, until: 5, system: 'cell' })
  if (mode === 'road') {
    s.order = 0
    s.interruptions.push({ from: 0, until: 2, system: 'road' })
  }
  return s
}
export function outcome(s: State) {
  const t = s.totals
  switch (s.mode) {
    case 'barrel':
      return (
        t.irrigated +
        ' L to beds. ' +
        t.thirst +
        ' L short at home. ' +
        t.overflow +
        ' L spilled over the rim.'
      )
    case 'battery':
      return (
        t.battery +
        ' Wh from the battery. ' +
        t.drawn +
        ' L pumped. ' +
        t.study +
        ' minutes of study.'
      )
    case 'road':
      return (
        (s.order < 0 ? 'Boards delivered.' : 'Delivery still pending.') +
        ' ' +
        s.boards +
        ' boards left. ' +
        t.work +
        ' minutes of work.'
      )
    case 'drill':
      return (
        (s.shed ? 'Store built.' : 'Store unfinished.') +
        ' ' +
        (s.drill ? 'The drill is still here.' : 'No tool outstanding.') +
        ' ' +
        t.missed +
        ' missed commitments.'
      )
    case 'heat':
      return (
        t.heat + ' bundles burned. ' + s.fuel + ' left. ' + t.cold + ' nights without enough heat.'
      )
    case 'bed':
      return (
        t.planted +
        ' beds planted. ' +
        s.beds.filter((b) => b.cleared).length +
        ' cleared but empty. Clearing alone didn’t secure a crop.'
      )
    case 'meals':
      return (
        t.meals +
        ' kg eaten. ' +
        t.gifts +
        ' kg given away. ' +
        t.spoiled +
        ' kg lost. All three reduced the stock.'
      )
    case 'cash':
      return t.earned + ' zł earned. ' + t.billed + ' zł billed. ' + s.arrears + ' zł still owed.'
    case 'wash':
      return (
        t.cleaned * s.cfg.wash +
        ' L used for washing. ' +
        t.dirty +
        ' days behind. ' +
        t.thirst +
        ' L short for ordinary use.'
      )
    case 'care':
      return (
        t.help + ' minutes given. ' + t.missed + ' promises missed. ' + t.planted + ' beds planted.'
      )
    case 'library':
      return (
        s.desk.watched.length +
        ' videos watched. ' +
        s.desk.index.length +
        ' notes searchable. Local model · ' +
        s.desk.model +
        '.'
      )
    case 'repair':
      return (
        t.repairs +
        ' services completed. ' +
        s.parts +
        ' spares left. ' +
        t.thirst +
        ' L missing from daily use.'
      )
  }
  throw Error('Unknown exercise')
}
