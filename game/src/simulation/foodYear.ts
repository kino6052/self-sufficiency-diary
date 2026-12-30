import { mealLine } from './nutrition.ts'
import { readDay } from './book.ts'
import { categories, independence } from './independence.ts'
import { note, type State } from './state.ts'
import { variety } from './variety.ts'

type Shares = ReturnType<typeof independence>['shares']
function biggestChange(a: Shares, b: Shares) {
  let gap = 0
  let line = ''
  for (const key of categories) {
    const x = a[key],
      y = b[key]
    if (x === null || y === null) continue
    const delta = Math.abs(x - y)
    if (delta > gap && delta >= 0.001) {
      gap = delta
      line = 'Local ' + key + ' · ' + (100 * x).toFixed(1) + '% vs ' + (100 * y).toFixed(1) + '%'
    }
  }
  return line
}

export function foodYear(s: State, id: string, apply: (s: State, id: string) => void) {
  if (s.mode !== 'home') throw Error('Household only')
  function year(copy: State, varied: boolean) {
    const { home, bought, short, spent, billed } = copy.totals
    copy.varied = varied
    for (let day = 0; day < 365; day++) readDay(copy, apply, true)
    const t = copy.totals
    const { shares, score } = independence(copy)
    const summary = [
      (varied ? 'Mixed basket' : 'Potato first') + ' · ' + score + '/100',
      mealLine(copy),
      variety(copy).line,
      t.home - home + ' kg grown & eaten · ' + (t.bought - bought) + ' kg bought',
      t.short -
        short +
        ' kg short · ' +
        (t.spent - spent + t.billed - billed) +
        ' zł spent or billed',
    ].join('\n')
    return { shares, summary }
  }
  let text: string
  switch (id) {
    case 'foodYear:compare': {
      const a = year(structuredClone(s), false)
      const b = year(structuredClone(s), true)
      text = ['One year · same weather', a.summary, b.summary, biggestChange(a.shares, b.shares)]
        .filter(Boolean)
        .join('\n\n')
      break
    }
    case 'foodYear:staple':
    case 'foodYear:varied':
      text = year(s, id === 'foodYear:varied').summary
      break
    case 'foodYear:weekly':
      s.useWeeklyBasket = true
      s.varied = true
      text = 'I’ll include sunflower kernels for fat and more beans and vegetables in my shopping.'
      break
    case 'foodYear:mix':
    case 'foodYear:basic':
      s.varied = id === 'foodYear:mix'
      text = s.varied
        ? 'I’ll rotate crops and buy a mixed basket when I can.'
        : 'I’ll buy potatoes first and plant from the seed I have.'
      break
    default:
      throw Error('Unknown food plan')
  }
  note(s, text, { kind: 'status' })
}
