import { date, note, type State } from './state.ts'
import { choices, type Action } from './actions.ts'

export function sameTask(s: State, a: Pick<Action, 'id' | 'bed'>) {
  const plan = s.intent
  return plan?.id === a.id && plan.bed === a.bed
}
export function schedule(s: State, id: string) {
  const due = s.day + 1
  if (id === 'drop' || id === 'later') {
    const plan = s.intent
    if (!plan) throw Error('Nothing planned')
    if (id === 'drop') {
      note(s, 'I crossed off “' + plan.label + '”.', { kind: 'plan' })
      s.intent = null
    } else {
      plan.due = due
      note(s, 'I moved “' + plan.label + '” to ' + date(s, due) + '.', { kind: 'plan' })
    }
    return
  }
  const task = choices(s).find((a) => a.id === id.slice('tomorrow:'.length))
  if (!task) throw Error('Unknown task')
  const { label, min, cost, wh } = task
  const old = s.intent
  s.intent = { id: task.id, label, min, cost, wh, bed: task.bed, due }
  if (s.priority === task.id) s.priority = ''
  note(s, (old ? 'I changed my plan. ' : '') + 'Tomorrow · ' + label + ' (' + min + ' min).', {
    kind: 'plan',
  })
}
export function reminder(s: State) {
  const plan = s.intent
  if (!plan || plan.due !== s.day) return
  const a = choices(s).find((x) => sameTask(s, x))
  const reason = !a
    ? 'Conditions changed. I need to choose again.'
    : a.block
      ? a.block + '.'
      : a.min !== plan.min
        ? 'Now ' + a.min + ' min instead of ' + plan.min + '.'
        : a.cost !== plan.cost
          ? 'Now ' + a.cost + ' zł instead of ' + plan.cost + '.'
          : a.label !== plan.label
            ? 'Now available · ' + a.label + '.'
            : ''
  note(s, 'On my list · ' + plan.label + '.' + (reason ? ' ' + reason : ''), { kind: 'plan' })
}
