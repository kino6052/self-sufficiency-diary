import { choices } from './actions.ts'
import { date, note, type State } from './state.ts'

export function supplyTrial(s: State, id: string, apply: (state: State, id: string) => void) {
  if (s.mode !== 'home' || !s.cfg.well) throw Error('No household well')
  const title = 'Spare deliveries · ' + date(s) + ' – ' + date(s, s.day + 29)
  function trial(copy: State, reserve: boolean) {
    const before = { ...copy.totals }
    const { cfg } = copy
    for (let day = 0; day < 30; day++) {
      if (
        !copy.parts &&
        copy.spareDue < 0 &&
        copy.intent?.id !== 'orderSpare' &&
        (reserve || (copy.diagnosed && copy.needsPart)) &&
        choices(copy).some((a) => a.id === 'orderSpare' && !a.block)
      )
        apply(copy, 'orderSpare')
      apply(copy, 'routine')
    }
    const t = copy.totals
    const orders = t.spareOrders - before.spareOrders
    return [
      (reserve ? 'Keep a spare' : 'Order after diagnosis') + ' · ' + orders + ' ordered',
      orders * (cfg.partPrice + cfg.shipping) +
        ' zł · ' +
        (t.spareDelays - before.spareDelays) +
        ' muddy days waiting',
      t.thirst -
        before.thirst +
        ' L short · ' +
        copy.parts +
        ' on hand' +
        (copy.spareDue >= 0 ? ' · 1 in transit' : ''),
    ].join('\n')
  }
  if (id === 'supply:compare') {
    const reserve = structuredClone(s),
      wait = structuredClone(s)
    const lines = [title, trial(reserve, true), trial(wait, false)]
    if (
      reserve.totals.spareOrders === s.totals.spareOrders &&
      s.parts &&
      reserve.parts === s.parts &&
      s.spareDue < 0
    )
      lines.push('The spare stayed on the shelf all month.')
    else if (reserve.totals.thirst !== wait.totals.thirst)
      lines.push(
        'Ordering ahead left me ' +
          Math.abs(reserve.totals.thirst - wait.totals.thirst) +
          ' L ' +
          (reserve.totals.thirst < wait.totals.thirst ? 'less' : 'more') +
          ' short of water.',
      )
    note(s, lines.join('\n'), { kind: 'status' })
  } else if (id === 'supply:reserve' || id === 'supply:wait') {
    note(s, title + '\n' + trial(s, id === 'supply:reserve'), { kind: 'status' })
  } else throw Error('Unknown supply strategy')
}
