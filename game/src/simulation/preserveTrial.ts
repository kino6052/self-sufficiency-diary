import { readDay } from './book.ts'
import { independence } from './independence.ts'
import { note, weather, type State } from './state.ts'

export function preserveTrial(s: State, id: string, apply: (s: State, id: string) => void) {
  if (s.mode !== 'home') throw Error('Household only')
  const { year, month } = weather(s)
  const march = year + Number(month >= 2)
  const end = (Date.UTC(march, 2, 1) - s.start) / 86400000
  const winter = (Date.UTC(march - 1, 11, 1) - s.start) / 86400000
  function play(copy: State, keep: boolean) {
    copy.preserving = keep
    const t = copy.totals
    const before = { ...t }
    let opened = t.fromJars
    while (copy.day < end) {
      if (copy.day === winter) opened = t.fromJars
      readDay(copy, apply, true)
    }
    const delta = (key: keyof typeof t) => t[key] - before[key]
    const lines = [
      (keep ? 'Save surplus' : 'Eat fresh') + ' · ' + independence(copy).score + '/100',
      delta('home') + ' kg eaten from here · ' + delta('spoiled') + ' kg lost',
      t.fromJars - opened + ' kg from jars in winter',
      delta('spent') + ' zł purchases · ' + delta('short') + ' kg short',
    ]
    if (delta('preserved'))
      lines.push(
        delta('preserved') +
          ' kg put up · ' +
          delta('jarMinutes') +
          ' min incl. trips · ' +
          delta('jarFuel') +
          ' fuel',
      )
    else if (keep) lines.push('No new jars filled.')
    return lines.join('\n')
  }
  let text: string
  switch (id) {
    case 'preserves:compare':
      text = [
        'By 1 March ' + march,
        play(structuredClone(s), false),
        play(structuredClone(s), true),
      ].join('\n\n')
      break
    case 'preserves:fresh':
    case 'preserves:keep':
      text = play(s, id === 'preserves:keep')
      break
    case 'preserves:on':
    case 'preserves:off':
      s.preserving = id === 'preserves:on'
      text = s.preserving
        ? 'I’ll save surplus tomatoes for winter when I have time and fuel.'
        : 'I’ll eat the next harvest fresh. I’ll still use the jars I have.'
      break
    default:
      throw Error('Unknown preserving plan')
  }
  note(s, text, { kind: 'status' })
}
