import { rules } from '../needs/generated.ts'
import { utilityNeed, waterShort } from './reserves.ts'
import { stock, type State } from './state.ts'
import { withdraw } from './independence.ts'
import { cashReserve } from './variety.ts'

export function gardenKit() {
  return {
    tray: 0,
    trays: 0,
    cuts: 0,
    dryDays: 0,
    trayNews: '',
    rows: false,
    checkedLot: '',
    jam: false,
    skips: 0,
    sown: 0,
    hoed: 0,
    runs: -1,
    life: 0,
    mended: false,
    retired: false,
    repairs: 0,
    replacements: 0,
    rack: false,
    rackDaysRun: 0,
    rackWhSpent: 0,
    rackFeedSpent: 0,
    rackWaterSpent: 0,
    growth: 0,
    feed: 0,
    tended: false,
    meals: [] as number[],
    passes: 0,
    dripMinutes: 0,
    dripSpent: 0,
    handEstimate: 0,
  }
}

type Add = (
  id: string,
  label: string,
  min: number,
  work: () => string,
  why?: string | false,
  cost?: number,
  wh?: number,
) => void
function ages(s: State) {
  return s.cfg.upkeep && s.cfg.dripLife > 0
}
function repairMinutes(s: State) {
  return s.cfg.dripRepairMin + (s.tech.life ? 0 : s.cfg.dripFailureMin)
}
export function dripDue(s: State) {
  const t = s.tech
  return ages(s) && t.runs >= 0 && (t.mended ? t.life === 0 : rules.dripDue(t.life, s.cfg.dripLife))
}
function wearNote(s: State) {
  const t = s.tech
  if (!ages(s) || t.runs < 0) return ''
  if (!t.life)
    return t.mended
      ? ' · hose worn out, replace or retire'
      : ' · connector split, repair or water by hand'
  return dripDue(s) ? ' · connector wearing, ' + t.life + ' passes left' : ''
}

export function kitActions(s: State, add: Add) {
  const t = s.tech,
    c = s.cfg,
    shop = !c.shop && 'No shop nearby'
  const working = !ages(s) || t.life > 0
  const spare = s.water - utilityNeed(s)
  function draw(l: number) {
    withdraw(s, 'water', l)
    s.totals.water += l
  }
  if (c.microgreens && !s.today.includes('tech:cut')) {
    if (!t.tray)
      add(
        'tech:tray',
        'Sow windowsill microgreens · ' + c.trayDays + ' days · 1 L',
        5,
        () => {
          draw(1)
          t.trays++
          t.tray = 1
          t.dryDays = 0
          return 'I sowed microgreens on the sill. A quick crop while I wait for the beds.'
        },
        shop || (spare < 1 && 'Keep water for tonight'),
        c.trayCost,
      )
    else if (!s.today.includes('tech:tray') && !s.today.includes('tech:mist')) {
      if (t.tray >= c.trayDays)
        add('tech:cut', 'Cut microgreens for supper', 3, () => {
          t.tray = 0
          t.cuts++
          return (
            'I cut ' +
            (t.cuts === 1 ? 'my first' : 'more') +
            ' microgreens. A handful on my plate. I grew that.'
          )
        })
      else
        add('tech:mist', 'Check and mist microgreens · day ' + (t.tray + 1), c.trayMin, () => {
          t.tray++
          return 'I checked the tray and misted it from the litre I set aside.'
        })
    }
  }
  if (dripDue(s)) {
    if (!t.mended)
      add(
        'tech:mend',
        t.life ? 'Change the worn connector' : 'Find the split and splice the line',
        repairMinutes(s),
        () => {
          t.life += c.dripExtension
          t.mended = true
          t.repairs++
          return 'I fitted a connector. About ' + t.life + ' passes left on this hose.'
        },
        shop,
        c.dripRepairCost,
      )
    else
      add(
        'tech:replace',
        'Replace worn drip lines',
        c.dripFitMin,
        () => {
          t.life = c.dripLife
          t.mended = false
          t.runs = c.dripRuns
          t.replacements++
          return 'I replaced the brittle hose and filter.'
        },
        shop,
        c.dripPrice,
      )
    add('tech:retire', 'Retire drip lines and hand water', c.dripMin, () => {
      t.runs = -1
      t.life = 0
      t.retired = true
      return 'I put the lines away. I can water by hand or fit a new set later.'
    })
  }
  if (t.runs < 0)
    add(
      'tech:lines',
      'Fit movable drip lines',
      c.dripFitMin,
      () => {
        t.runs = c.dripRuns
        t.life = c.dripLife
        t.mended = false
        t.retired = false
        return (
          'I can water up to ' +
          c.dripBeds +
          ' dry beds per pass. The filter needs regular flushing.'
        )
      },
      shop,
      c.dripPrice,
    )
  else if (working && !t.runs)
    add(
      'tech:flush',
      'Flush the drip filter',
      c.flushMin,
      () => {
        draw(c.flushL)
        t.runs = c.dripRuns
        return 'I flushed the grit out with ' + c.flushL + ' L. The lines flow again.'
      },
      spare < c.flushL && 'Keep water for the house',
    )
  else if (working) {
    const dry = s.beds.filter((b) => b.crop && !b.ready && !b.wet)
    const beds = dry.slice(0, Math.min(c.dripBeds, Math.max(0, Math.floor(spare / c.bedWater))))
    const litres = beds.length * c.bedWater
    if (dry.length)
      add(
        'tech:run',
        'Run drip lines · ' + beds.length + ' beds',
        c.dripMin,
        () => {
          draw(litres)
          s.totals.irrigated += litres
          for (const bed of beds) bed.wet += 3
          t.passes++
          t.handEstimate += beds.length * c.handWaterMin
          t.runs--
          if (ages(s)) t.life--
          return (
            litres +
            ' L through the lines to ' +
            beds.length +
            ' beds. ' +
            (ages(s) && !t.life
              ? ''
              : t.runs
                ? t.runs + ' passes until flushing.'
                : 'Time to flush the filter.') +
            wearNote(s)
          )
        },
        !beds.length && 'Keep water for the house',
        0,
        c.valveWh,
      )
  }
  if (!t.rack)
    add(
      'tech:rack',
      'Build a vertical spinach rack with lights',
      c.rackFitMin,
      () => {
        t.rack = true
        t.feed = c.rackDays
        return (
          'I staggered the trays. First leaves after ' + c.rackDays + ' days of light and water.'
        )
      },
      shop,
      c.rackPrice,
    )
  else if (!t.tended) {
    const refill = !t.feed
    add(
      'tech:tend',
      refill ? 'Restock seed and feed · tend spinach' : 'Tend the spinach rack',
      c.rackMin,
      () => {
        draw(c.rackL)
        if (refill) {
          t.feed = c.rackDays
          t.rackFeedSpent += c.feedPrice
        }
        t.feed--
        t.tended = true
        t.rackDaysRun++
        t.rackWhSpent += c.rackWh
        t.rackWaterSpent += c.rackL
        t.growth = Math.min(c.rackDays, t.growth + 1)
        return t.growth === c.rackDays
          ? 'I cut a cup of spinach for supper.'
          : 'Spinach · ' + (c.rackDays - t.growth) + ' growing days until the first cut.'
      },
      (refill && shop) || (spare < c.rackL && 'Keep water for the house'),
      refill ? c.feedPrice : 0,
      c.rackWh,
    )
  }
}

export function closeKit(s: State, served: number) {
  const t = s.tech
  t.trayNews = ''
  if (s.cfg.microgreens) {
    if (s.today.includes('tech:tray') && t.trays === 1)
      t.trayNews =
        'I sowed microgreens on the sill. ' +
        s.cfg.trayCost +
        ' zł, ' +
        s.cfg.trayMin +
        ' min a day. In about ' +
        s.cfg.trayDays +
        ' days I’ll have a handful for supper.'
    else if (s.today.includes('tech:cut'))
      t.trayNews =
        t.cuts === 1
          ? 'I cut my first microgreens. A handful on my plate. I grew that.'
          : t.cuts % 3 === 0
            ? 'Microgreens for supper. That’s ' + t.cuts + ' trays from one windowsill.'
            : 'I snipped fresh microgreens for supper.'
    else if (t.tray && !s.today.includes('tech:tray')) {
      if (s.today.includes('tech:mist')) {
        t.dryDays = 0
        if (t.tray === 3 && t.trays === 1)
          t.trayNews = 'There they are. Tiny green leaves on the sill.'
        if (t.tray === s.cfg.trayDays && t.trays === 1)
          t.trayNews = 'Tomorrow I get to snip the microgreens.'
      } else if (++t.dryDays >= 2) {
        t.tray = 0
        t.trayNews = 'I missed two checks and lost the tray of microgreens.'
      } else t.trayNews = 'I missed the microgreens today. I need to check the tray tomorrow.'
    }
  }
  t.meals.push(Number(served > 0 && t.tended && t.growth === s.cfg.rackDays))
  if (t.meals.length > 365) t.meals.shift()
  if (!t.tended) t.growth = Math.max(0, t.growth - 1)
  t.tended = false
}

export function dripNext(s: State) {
  const c = s.cfg,
    t = s.tech
  if (!dripDue(s) || !s.beds.some((b) => b.crop && !b.ready)) return null
  const useful = rules.dripSavesTime(
    c.annualGarden ? c.plotLimit : s.beds.length,
    c.dripBeds,
    c.handWaterMin,
    c.dripMin,
  )
  if (!useful) return { id: 'tech:retire', why: 'Hand watering takes no longer here.' }
  if (t.mended && t.dripMinutes >= t.handEstimate)
    return { id: 'tech:retire', why: 'After a full hose life, upkeep took all the time I saved.' }
  if (
    s.cash >= cashReserve(s) + (t.mended ? c.dripPrice : c.dripRepairCost) &&
    s.left >= 60 + (t.mended ? c.dripFitMin : repairMinutes(s))
  )
    return {
      id: t.mended ? 'tech:replace' : 'tech:mend',
      why: t.life ? 'I spotted wear before the next pass.' : 'The lines stopped working.',
    }
  return null
}

export function tendKit(s: State, attempt: (id: string, reason?: string) => boolean) {
  const c = s.cfg,
    t = s.tech
  if (c.microgreens) {
    if (t.tray) attempt(t.tray >= c.trayDays ? 'tech:cut' : 'tech:mist')
    else if (
      (c.continuousGreens
        ? !s.arrears &&
          !s.missed.length &&
          stock(s) >= c.people * 2 &&
          !waterShort(s) &&
          s.fatigue < 2 &&
          (!c.mentalLoad || s.mind.stress < 3) &&
          s.left >= 5 + (c.restFirst ? c.quietMin : 0)
        : !t.trays && !s.totals.harvest) &&
      s.cash >= cashReserve(s) + c.trayCost
    )
      attempt('tech:tray')
  }
  const useful = rules.dripSavesTime(
    c.annualGarden ? c.plotLimit : s.beds.length,
    c.dripBeds,
    c.handWaterMin,
    c.dripMin,
  )
  const drip = dripNext(s)
  if (drip) attempt(drip.id, drip.why)
  if (!c.autoProjects && (c.smartGarden || (c.ogorod && c.gardenHours > 0))) {
    const buyLines = t.runs < 0 && !t.retired && (!ages(s) || useful)
    const price = buyLines ? c.dripPrice : c.smartGarden && !t.rack ? c.rackPrice : 0
    if (price && c.shop && !c.annualGarden && s.cash < cashReserve(s) + price)
      attempt('work', 'I set money aside for garden tools.')
    if (s.cash >= cashReserve(s) + price) {
      if (buyLines) attempt('tech:lines', 'I wanted to save time on watering.')
      else if (c.smartGarden && !t.rack)
        attempt('tech:rack', 'I wanted fresh leaves through winter.')
    }
  }
  if (
    t.rack &&
    !t.tended &&
    s.left >= c.rackMin + 60 &&
    (t.feed || s.cash >= cashReserve(s) + c.feedPrice)
  )
    attempt('tech:tend', t.growth === c.rackDays - 1 ? 'The first tray was ready.' : '')
}

export function kitReport(s: State, foodOnly = false) {
  const t = s.tech,
    c = s.cfg
  return [
    ...(t.trays
      ? [
          'Microgreens · ' +
            (t.tray ? 'day ' + t.tray + '/' + c.trayDays + ' · ' : '') +
            t.cuts +
            ' cuts · ' +
            t.trays * c.trayCost +
            ' zł in supplies · garnish only',
        ]
      : []),
    ...(!foodOnly && t.rows
      ? [
          'Since arrival · ' +
            t.sown +
            ' bean beds sown by seeder · ' +
            t.skips +
            ' jams · ' +
            t.hoed +
            ' beds wheel-hoed',
        ]
      : []),
    ...(!foodOnly && t.runs >= 0
      ? [
          'Drip lines · ' +
            t.passes +
            ' passes since arrival · ' +
            (ages(s) && !t.life
              ? 'stopped'
              : t.runs
                ? t.runs + ' left before flushing'
                : 'flush needed') +
            wearNote(s),
          ...(ages(s)
            ? [
                `Hose passes left · ${t.life} · repairs ${t.repairs} · replacements ${t.replacements}`,
              ]
            : []),
        ]
      : []),
    ...(!foodOnly && t.retired ? ['Drip lines retired · hand watering'] : []),
    ...(!foodOnly && ages(s) && (t.runs >= 0 || t.retired)
      ? [
          'Drip since arrival · ' +
            t.dripSpent +
            ' zł · ' +
            t.dripMinutes +
            ' min including setup and service · estimated ' +
            t.handEstimate +
            ' min by hand' +
            (t.handEstimate >= t.dripMinutes
              ? ' · saved ' + (t.handEstimate - t.dripMinutes) + ' min'
              : ' · ' + (t.dripMinutes - t.handEstimate) + ' min more than by hand'),
        ]
      : []),
    ...(t.rack
      ? [
          'Vertical spinach · ' +
            t.meals.reduce((n, x) => n + x, 0) +
            ' of ' +
            t.meals.length * c.people +
            ' suppers with leaves',
          'One cup ≈ 145 µg vitamin K · tracked separately from the food score.',
          ...(foodOnly
            ? []
            : [
                'Rack · ' +
                  c.rackL +
                  ' L and ' +
                  c.rackWh +
                  ' Wh per day · ' +
                  t.feed +
                  ' days of seed and feed left.',
                'Rack since build · ' +
                  t.rackDaysRun +
                  ' tendings · ' +
                  roundWh(t.rackWhSpent) +
                  ' kWh · ' +
                  t.rackFeedSpent +
                  ' zł feed · ' +
                  t.rackWaterSpent +
                  ' L water',
              ]),
        ]
      : []),
  ]
}
const roundWh = (wh: number) => Math.round(wh / 100) / 10
