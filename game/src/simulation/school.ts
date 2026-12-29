import { lessons } from '../../../shared/guide/content.ts'
import { note, type State } from './state.ts'
export { lessons }
export function learn(s: State, id: string) {
  const item = lessons.find((l) => 'learn:' + l.id === id)
  if (!item || s.read.includes(item.id) || s.left < 20) throw Error('Unavailable reading')
  s.left -= 20
  s.totals.study += 20
  s.read.push(item.id)
  note(s, 'I read “' + item.title + '”. ' + item.steps[0], { kind: 'action', minutes: 20 })
}
