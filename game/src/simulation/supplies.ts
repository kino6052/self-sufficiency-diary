import { date, weather, type State } from './state.ts'

export function shipment(s: State) {
  if (s.spareDue < 0) return ''
  return s.spareDue > s.day
    ? 'Spare due ' + date(s, s.spareDue)
    : 'Spare at the bridge · muddy road'
}

export function deliverSpare(s: State) {
  if (s.spareDue < 0 || s.day < s.spareDue) return ''
  if (weather(s).muddy) {
    s.totals.spareDelays++
    return 'Mud stopped the van. I can collect the spare at the bridge or wait. '
  }
  s.parts++
  s.spareDue = -1
  if (s.intent?.id === 'collectSpare') s.intent = null
  return 'The spare arrived. I put it on the shelf. '
}
