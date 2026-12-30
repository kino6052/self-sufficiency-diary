import { date, weather, type State } from './state.ts'

export function neighbourReport(s: State) {
  const n = s.near
  return [
    s.world.settings.neighbour + ' · ' + n.parts + ' spares left',
    n.runs ? 'Pump working' : 'Pump stopped · waiting for a spare',
    n.delivery >= 0
      ? 'Replacement ' + (n.delivery <= s.day ? 'held by mud' : 'due ' + date(s, n.delivery))
      : '',
    n.due >= 0 ? 'I owe one spare by ' + date(s, n.due) : '',
    n.waited ? n.waited + ' days without a pump so far' : '',
  ]
    .filter(Boolean)
    .join('. ')
}

// The neighbouring household runs its own pump once per day. Their supplier
// uses the same road. Their own purchase never cancels our obligation.
export function neighbourDay(s: State, events: string[]) {
  if (s.mode !== 'home') return
  const n = s.near,
    w = weather(s),
    name = s.world.settings.neighbour
  if (n.delivery >= 0 && s.day >= n.delivery && !w.muddy) {
    n.parts++
    n.delivery = -1
  }
  if (n.runs > 0) n.runs--
  if (!n.runs) {
    if (n.parts) {
      n.parts--
      n.runs = s.cfg.neighbourWear
      if (n.waiting) events.push(name + ' has the pump working again.')
      n.waiting = false
    } else {
      if (!n.waiting)
        events.push(
          name + ' needs a spare. The pump has stopped.' + (n.due >= 0 ? ' I still owe one.' : ''),
        )
      n.waited++
      n.waiting = true
    }
  }
  if (n.delivery < 0 && !n.parts && w.signal && (!n.runs || n.due < 0 || n.due <= s.day))
    n.delivery = s.day + s.cfg.spareDays
  if (n.due === s.day) {
    s.trust = Math.max(0, s.trust - 1)
    s.totals.missed++
    events.push('I missed the date I promised ' + name + ' a spare.')
  }
}
