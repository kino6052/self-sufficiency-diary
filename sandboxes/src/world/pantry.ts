import { months } from '../food/model.ts'
import { stream, validate, type World } from '../../../shared/world/generate.ts'
import { branch, equipment, kitchen } from './kitchen.ts'
import type { Stage } from './model.ts'
import { calendar, defaults } from './rota.ts'

export const plan = { opening: 16, monthly: 4, budget: 48, time: 95, price: 6, swap: 2, loss: 2 }
export const pantryLabels: Record<keyof typeof plan, string> = {
  opening: 'Starting fruit · kg',
  monthly: 'Usual monthly use · kg',
  budget: 'Winter fruit budget · zł',
  time: 'Time each month · min',
  price: 'Shop base price · zł/kg',
  swap: 'Neighbour’s surplus · kg',
  loss: 'Loss per disruption · kg',
}
type Options = typeof plan
type Action = { id: string; label: string; minutes: number; spent: number }
type Sunday = ReturnType<typeof kitchen>
export function winter(
  w: World,
  start: Stage | 'kitchen' | 'pantry',
  path: string[],
  machine = equipment,
  c = plan,
) {
  if (start === 'pantry') return pantry(w, path, c)
  const split = path.indexOf('winter')
  const earlier = split < 0 ? path : path.slice(0, split)
  const p = start === 'kitchen' ? kitchen(w, earlier, machine) : branch(w, start, earlier, machine)
  if (split < 0) {
    if (p.stage === 'kitchen' && p.done)
      p.actions.push({ id: 'winter', minutes: 0, spent: 0, label: 'Open the October pantry' })
    return p
  }
  if (p.stage !== 'kitchen' || !p.done) throw Error('Finish harvest week first')
  return pantry(w, path.slice(split + 1), c, p)
}
export function pantry(w: World, path: string[], c = plan, prior?: Sunday) {
  const s = w.settings
  validate(s)
  for (const k of Object.keys(plan) as (keyof Options)[]) {
    if (
      !Number.isInteger(c[k]) ||
      c[k] < (['monthly', 'price'].includes(k) ? 1 : 0) ||
      c[k] > 10000
    )
      throw Error('Check ' + pantryLabels[k])
  }
  const demandRoll = stream(w.seed, 'pantry/visits'),
    weather = stream(w.seed, 'pantry/storm'),
    market = stream(w.seed, 'pantry/shop')
  const season = months.slice(7).map((month, i) => {
    const storm = weather(100) < 25 + w.rough * 3
    const helper = calendar(w, defaults, true, 6 + i * 4)[0]
    return {
      month,
      need: c.monthly + demandRoll(3) - Math.min(1, c.monthly - 1),
      storm,
      trip: s.trip + (storm ? defaults.delay : 0),
      price: c.price + market(3),
      exchange: helper.free[10] && helper.budget[5] >= helper.cost[5],
    }
  })
  const log = prior ? [...prior.log, ...prior.summary] : []
  const history: Action[] = prior ? [...prior.history] : []
  let stock = prior?.stored ?? c.opening,
    minutes = prior?.minutes ?? 0,
    cash = c.budget
  const opening = stock
  let used = 0,
    traded = 0,
    bought = 0,
    missing = 0,
    lost = 0,
    demand = 0
  const rows: {
    month: string
    open: number
    used: number
    traded: number
    bought: number
    lost: number
    gap: number
    close: number
  }[] = []
  let open = stock,
    left = c.time,
    consumed = 0,
    exchanged = 0,
    purchased = 0,
    protectedStock = false
  const enter = () => {
    const d = season[rows.length]
    log.push(
      (rows.length === 0 && prior ? 'I put away ' + opening + ' kg. ' : '') +
        (d.storm && stock && c.loss
          ? 'A storm is coming. Do I have time to move the fruit?'
          : d.need === c.monthly
            ? 'My usual ' + d.need + ' kg will do this month.'
            : 'I planned on ' + c.monthly + ' kg. This month I want ' + d.need + '.'),
    )
  }
  enter()
  for (let i = 0; i <= path.length; i++) {
    const done = rows.length === season.length,
      d = season[rows.length]
    const actions: Action[] = [],
      facts: string[] = []
    const offer = (id: string, label: string, min = 0, cost = 0) =>
      actions.push({ id, label, minutes: min, spent: cost })
    const need = done ? 0 : d.need - consumed - exchanged - purchased
    const home = Math.min(stock, need),
      swap = Math.min(c.swap, need)
    const buy = done ? 0 : Math.min(need, Math.floor(cash / d.price))
    const risk = !done && d.storm && !protectedStock ? Math.min(stock, c.loss) : 0
    if (!done) {
      facts.push(
        stock + ' kg in store · ' + need + ' kg still wanted',
        cash + ' zł left · ' + left + ' min free',
      )
      if (home) offer('use', 'Use my fruit · ' + home + ' kg')
      if (risk) {
        facts.push(risk + ' kg at risk at month end')
        if (left >= s.checkMin) offer('move', 'Move the remaining fruit', s.checkMin)
        else facts.push('Moving takes ' + s.checkMin + ' min.')
      }
      if (swap && !exchanged && d.exchange && left >= s.helpMin)
        offer('trade', 'Help ' + s.neighbour + ' for ' + swap + ' kg', s.helpMin)
      if (buy && left >= d.trip)
        offer('shop', 'Buy ' + buy + ' kg · ' + buy * d.price + ' zł', d.trip, buy * d.price)
      if (need && !buy) facts.push('Shop · ' + d.price + ' zł/kg exceeds my budget')
      else if (need && left < d.trip) facts.push('Shop trip needs ' + d.trip + ' min')
      if (swap && !exchanged) {
        if (!d.exchange) facts.push(s.neighbour + ' has no pickup slot.')
        else if (left < s.helpMin) facts.push('Helping needs ' + s.helpMin + ' min.')
      }
      offer('close', need ? 'Leave ' + need + ' kg unmet' : 'Close ' + d.month)
    }
    const summary = [
      used + ' of ' + demand + ' kg came from my store.',
      traded + ' kg exchanged · ' + bought + ' kg bought · ' + missing + ' kg unmet.',
      opening + ' kg at the start · ' + lost + ' lost · ' + stock + ' left for spring.',
      c.budget - cash + ' zł spent on winter fruit.',
    ]
    if (i === path.length)
      return {
        stage: 'pantry' as const,
        title: done ? 'Winter review' : d.month + ' · Fruit',
        log,
        facts,
        actions,
        history,
        done,
        summary,
        rows,
        minutes,
        spent: (prior?.spent ?? 0) + c.budget - cash,
        stock,
        used,
        traded,
        bought,
        missing,
        demand,
        lost,
        cash,
        left,
      }
    const a = actions.find((a) => a.id === path[i])
    if (!a) throw Error('Unavailable choice ' + path[i])
    history.push(a)
    minutes += a.minutes
    left -= a.minutes
    cash -= a.spent
    switch (a.id) {
      case 'use':
        stock -= home
        used += home
        consumed += home
        break
      case 'move':
        protectedStock = true
        break
      case 'trade':
        traded += swap
        exchanged += swap
        break
      case 'shop':
        bought += buy
        purchased += buy
        break
      case 'close':
        stock -= risk
        lost += risk
        missing += need
        demand += d.need
        rows.push({
          month: d.month,
          open,
          used: consumed,
          traded: exchanged,
          bought: purchased,
          lost: risk,
          gap: need,
          close: stock,
        })
        log.push(d.month + ' · ' + stock + ' kg left · ' + risk + ' lost · ' + need + ' unmet.')
        open = stock
        left = c.time
        consumed = exchanged = purchased = 0
        protectedStock = false
        if (rows.length < season.length) enter()
        continue
    }
    log.push(d.month + ' · ' + a.label + '.')
  }
  throw Error('Invalid run')
}
