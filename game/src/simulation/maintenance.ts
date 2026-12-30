import { date, note, type State } from './state.ts'
export function serviceDue(s: State) {
  return (
    s.mode === 'home' &&
    s.cfg.well &&
    s.pump > 0 &&
    s.pump < s.cfg.wear &&
    s.pump <= s.cfg.serviceWarning
  )
}
export function pumpTrial(s: State, id: string, apply: (state: State, id: string) => void) {
  if (s.mode !== 'home' || !s.cfg.well) throw Error('No household well')
  function trial(copy: State, early: boolean) {
    const before = { ...copy.totals }
    const parts = copy.parts
    const incoming = copy.spareDue >= 0
    for (let i = 0; i < 30; i++) {
      if (
        early &&
        serviceDue(copy) &&
        copy.parts > 0 &&
        copy.left >= copy.cfg.serviceMin &&
        copy.intent?.id !== 'maintain'
      )
        apply(copy, 'maintain')
      apply(copy, 'routine')
    }
    const t = copy.totals
    return [
      (early ? 'Early service' : 'Wait for failure') +
        ' · ' +
        (t.breakdowns - before.breakdowns) +
        ' stops',
      t.pumpMinutes -
        before.pumpMinutes +
        ' min on pump care · ' +
        (parts + Number(incoming && copy.spareDue < 0) - copy.parts) +
        ' spares used',
      t.drawn - before.drawn + ' L pumped · ' + (t.thirst - before.thirst) + ' L short',
    ].join('\n')
  }
  const title = 'Pump trial · ' + date(s) + ' – ' + date(s, s.day + 29)
  if (id === 'maintenance:compare') {
    note(s, [title, trial(structuredClone(s), true), trial(structuredClone(s), false)].join('\n'), {
      kind: 'status',
    })
  } else if (id === 'maintenance:early' || id === 'maintenance:late') {
    note(s, title + '\n' + trial(s, id === 'maintenance:early'), { kind: 'status' })
  } else throw Error('Unknown maintenance plan')
}
