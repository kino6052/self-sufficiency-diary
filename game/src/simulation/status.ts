import { projectLine } from './projects.ts'
import { returnNote } from './returns.ts'
import { drinkNeed, potable, utilityNeed, capacity } from './reserves.ts'
import { householdLines } from './household.ts'
import { soilLines } from './rowSoil.ts'
import { fruitLines } from './orchard.ts'
import { gravityLine } from './gravity.ts'
import { land, plotLines } from './ogorod.ts'
import { mindLines } from './mind.ts'
import { practiceProgress, reviewPrompt } from './practicalSkills.ts'
import { kitReport } from './gardenTech.ts'
import { fieldReport } from './fieldwork.ts'
import { gardenReport } from './growingPlan.ts'
import { nutritionLines } from './nutrition.ts'
import { shelf, surplus } from './pantry.ts'
import { variety } from './variety.ts'
import { crops, foods } from './crops.ts'
import { indexLines } from './independence.ts'
import { neighbourReport } from './neighbour.ts'
import { shipment } from './supplies.ts'
import { condition } from './condition.ts'
import { date, stock, weather, type State } from './state.ts'

export const reports = {
  services: 'Household services',
  overview: 'Whole property',
  balance: 'Is the work worth it?',
  mind: 'What’s on my mind',
  house: 'Home & supplies',
  equipment: 'Equipment & spares',
  neighbour: 'Next door',
  land: 'Beds & building',
  soil: 'Soil and compost',
  orchard: 'Orchard and fruit bowl',
  world: 'Village & weather',
  meals: 'What I ate',
  education: 'Garden skills',
  fieldwork: 'Fieldwork and mistakes',
  growing: 'A year of food',
  progress: 'Self-sufficiency so far',
}

export function statusEntry(s: State, topic: string) {
  if (s.mode !== 'home' || !Object.hasOwn(reports, topic)) throw Error('Unknown report')
  const { village, neighbour } = s.world.settings
  const w = weather(s),
    c = s.cfg,
    t = s.totals,
    now = condition(s)
  const food = stock(s)
  const planted = s.beds.filter((b) => b.crop)
  const store = s.storeLeft
    ? 'Store frame up · ' + s.storeLeft + ' min left by hand'
    : s.shed
      ? 'Food store built'
      : 'No food store'
  const commitments = [
    s.near.due >= 0 ? 'Return a spare to ' + neighbour + ' by ' + date(s, s.near.due) : '',
    shipment(s),
    s.promise >= 0 ? 'Help ' + neighbour + ' on ' + date(s, s.promise) + '.' : '',
    s.due >= 0 ? 'Drill due ' + date(s, s.due) + '.' : '',
    s.intent ? 'My plan · ' + s.intent.label + ' (' + date(s, s.intent.due) + ').' : '',
  ].filter(Boolean)
  const issues = [...now.trouble, ...(s.arrears ? [s.arrears + ' zł overdue'] : [])]
  const balances =
    food +
    ' kg food · ' +
    s.water +
    (c.upkeep ? ' L utility · ' + potable(s) + ' L drinking · ' : ' L water · ') +
    s.fuel +
    ' fuel bundles'
  const lines: string[] = []
  switch (topic) {
    case 'services':
      if (!c.upkeep) throw Error('Household services disabled')
      lines.push(...householdLines(s))
      break
    case 'soil':
      lines.push(...soilLines(s))
      break
    case 'orchard':
      lines.push(...fruitLines(s))
      break
    case 'mind':
      lines.push(...(c.mentalLoad ? mindLines(s) : ['Mental load is off for this diary.']))
      break
    case 'overview':
      if (c.mentalLoad) lines.push(mindLines(s)[0])
      lines.push(
        village + ' · ' + now.weather + ' · ' + s.cash + ' zł',
        balances,
        planted.length +
          ' of ' +
          s.beds.length +
          ' beds planted · ' +
          planted.filter((b) => b.ready).length +
          ' ready to harvest',
        store,
        issues.join(' · ') || 'No immediate problems recorded.',
        ...commitments,
      )
      break
    case 'house':
      lines.push(
        balances,
        shelf(s).stored + ' kg in jars · ' + s.jars + ' empty jars',
        surplus(s).reduce((n, x) => n + x.kg, 0) +
          ' kg of tomatoes at risk · ' +
          (s.preserving ? 'saving surplus' : 'eating fresh'),
        'Tonight I need ' +
          c.people +
          ' kg food, ' +
          (c.upkeep
            ? drinkNeed(s) + ' L drinking, ' + utilityNeed(s) + ' L utility'
            : c.people * c.use + ' L water') +
          ' and ' +
          w.heat +
          ' fuel bundles.',
        (c.well ? 'Pump runs left · ' + s.pump : 'No well') +
          ' · ' +
          s.charge +
          '/' +
          capacity(s) +
          ' Wh stored',
        'Health ' + s.health + '/5 · fatigue ' + s.fatigue + '/5 · ' + s.left + ' min left',
        ...issues,
      )
      break
    case 'equipment':
      if (s.gravity.beds.length) lines.push(gravityLine(s))
      if (s.panel || c.solar)
        lines.push('Solar · ' + (c.solar + (s.panel ? c.panelWh : 0)) + ' Wh per dry day')
      if (s.spareDue >= 0) lines.push(shipment(s))
      lines.push(
        !c.well
          ? 'No well'
          : s.pump
            ? 'Pump · ' + s.pump + '/' + c.wear + ' runs left'
            : 'Pump stopped · ' + (s.diagnosed ? 'service needed' : 'check the record'),
        s.valve < 0
          ? s.gravity.beds.length
            ? 'No powered valve'
            : 'Manual irrigation'
          : 'Valve · ' + s.valve + '/' + c.valveRuns + ' runs left',
        s.parts +
          ' spares shared · ' +
          (s.drill ? 'drill due ' + date(s, s.due) : 'no borrowed drill'),
        t.breakdowns +
          ' pump stops · ' +
          t.pumpRepairs +
          ' repairs · ' +
          t.preventive +
          ' early services',
        t.pumpMinutes + ' min spent on pump care · ' + t.valveRepairs + ' valve repairs',
      )
      break
    case 'land':
      if (c.ogorod) lines.push(...plotLines(s))
      for (const [i, b] of s.beds.entries()) {
        lines.push(
          [
            'Bed ' + (i + 1),
            b.crop
              ? b.crop + ' · ' + (b.ready ? 'ready to lift' : b.wet ? 'damp' : 'dry')
              : b.cleared
                ? 'cleared'
                : 'uncleared',
            b.covered ? 'covered' : b.framed ? 'frame up' : '',
            b.crop && b.cause ? b.cause : '',
          ]
            .filter(Boolean)
            .join(' · '),
        )
      }
      lines.push(
        s.compost + ' compost · ' + s.boards + ' boards · ' + s.parts + ' spares',
        store + ' · ' + (s.insulated ? 'sealed house' : c.house ? 'draughty house' : 'no house'),
      )
      break
    case 'neighbour':
      lines.push(neighbourReport(s))
      break
    case 'world':
      lines.push(
        village + ' · ' + c.region + ' · ' + now.weather,
        (w.muddy ? 'Muddy road' : 'Clear road') + ' · ' + w.trip + ' min round trip',
        (w.grid ? 'Grid on' : 'Grid off') +
          ' · ' +
          (w.signal ? 'cell signal' : 'no signal') +
          ' · ' +
          (c.shop ? 'shop nearby' : 'No nearby shop'),
        neighbour + (w.available ? ' is free today.' : ' is away today.'),
        ...commitments,
      )
      if (c.seasonChance)
        lines.push(
          'Since arrival · ' +
            s.field.frostNights +
            (s.field.frostNights === 1 ? ' frost night · ' : ' frost nights · ') +
            s.field.droughtDays +
            (s.field.droughtDays === 1 ? ' drought day · ' : ' drought days · ') +
            s.field.downpourDays +
            (s.field.downpourDays === 1 ? ' heavy rain day' : ' heavy rain days'),
          'Frost hit ' +
            s.field.frostBeds +
            (s.field.frostBeds === 1 ? ' bed · wilting spread to ' : ' beds · wilting spread to ') +
            s.field.spread +
            (s.field.spread === 1 ? ' more bed.' : ' more beds.'),
          ...(s.field.rowWater ? [s.field.rowWater + ' L carried to drought-stricken rows.'] : []),
          ...(s.field.damagedRows
            ? ['Ripe beans in heavy rain · ' + s.field.damagedRows + ' m² summed over wet days.']
            : []),
        )
      break
    case 'education':
      if (c.backyard)
        lines.push(
          'The Self-Sufficient Backyard · ' +
            s.read.length +
            ' lessons read · ' +
            s.applied.length +
            ' matched to chores',
        )
      if (s.cfg.practicalSkills) {
        const p = s.practice
        const mastered = Object.values(p.passes).filter((n) => n >= c.practiceDays).length
        const elapsed = (m: number) => (m < 60 ? m + ' min' : (m / 60).toFixed(1) + ' h')
        lines.push(
          mastered +
            (mastered === 1 ? ' task' : ' tasks') +
            ' mastered · ' +
            p.errors +
            (p.errors === 1 ? ' practice mistake' : ' practice mistakes'),
          elapsed(p.spent) + ' reviewing · ' + elapsed(p.saved) + ' saved on chores',
        )
        if (p.active)
          lines.push(reviewPrompt(s) || 'Tomorrow · ' + practiceProgress(s, p.active.id))
        for (const id of Object.keys(p.passes).map(Number))
          if (p.passes[id] && p.passes[id] < c.practiceDays) lines.push(practiceProgress(s, id))
        if (mastered) lines.push('See each task in the Field guide.')
      }
      lines.push(
        s.course.saved
          ? '15 handouts saved offline'
          : 'Download the gardening course under Study & AI.',
        s.course.skills.length + ' cases solved · ' + s.course.errors + ' retries',
        'Since arrival · ' +
          s.course.mulched +
          ' mulched beds · ' +
          s.course.rotated +
          ' planting sites changed · ' +
          s.course.vented +
          ' covers lifted for heat',
      )
      break
    case 'fieldwork':
      lines.push(...fieldReport(s))
      if (s.tech.trays || s.tech.rows || s.tech.rack || s.tech.retired || s.tech.runs >= 0)
        lines.push(...indexLines(s).slice(1, 2), ...kitReport(s))
      break
    case 'growing':
      lines.push(...gardenReport(s))
      break
    case 'meals': {
      if (c.orchard)
        lines.push(
          'Fruit since planting · ' +
            (s.fruit.apple.eaten + s.fruit.berry.eaten) +
            ' servings eaten',
        )
      const { eaten, line } = variety(s)
      const days = s.coverage.days.length
      if (!days) lines.push('I’ll record the first meal tonight.')
      else
        lines.push(
          'Last ' + days + (days === 1 ? ' day' : ' days'),
          ...crops
            .filter((crop) => eaten[crop])
            .map((crop) => foods[crop].name + ' · ' + Math.round(eaten[crop] * 10) / 10 + ' kg'),
          line,
          ...nutritionLines(s),
          ...kitReport(s, true),
        )
      break
    }
    case 'balance': {
      lines.push(returnNote(s.years))
      if (c.autoProjects) {
        const next = projectLine(s)
        if (next) lines.push(next)
        lines.push(
          'Autopilot upgrades · ' +
            s.project.completed +
            ' · ' +
            s.project.spent +
            ' zł · ' +
            s.project.shifts +
            ' extra jobs',
        )
      }
      if (c.ogorod && c.soilCycles) lines.push(soilLines(s)[0])
      if (c.orchard)
        lines.push(
          'Fruit since planting · ' +
            (s.fruit.apple.eaten + s.fruit.berry.eaten) +
            ' servings eaten · ' +
            (s.fruit.apple.lost + s.fruit.berry.lost) +
            ' lost',
        )
      if (c.ogorod)
        lines.push(
          c.people +
            (c.people === 1 ? ' resident' : ' residents') +
            ' · ' +
            land(s).field +
            ' m² open rows · ' +
            land(s).remaining +
            ' m² free',
        )
      const report = indexLines(s)
      lines.push(
        s.beds.length + ' beds · ' + (c.restFirst ? 'Protect evenings' : 'Full effort'),
        ...report.slice(0, 2),
        ...fieldReport(s).slice(0, 2),
      )
      if (c.ogorod && c.gardenHours && s.field.minutes.length) {
        lines.push(
          'Goal · ' +
            c.gardenHours +
            ' h/week · ' +
            s.field.minutes.filter((m) => !m).length +
            ' days without garden work in ' +
            s.field.minutes.length,
        )
      }
      if (s.day) lines.push(report.at(-1)!)
      lines.push(
        'Since arrival · ' +
          Math.round(t.work / 60) +
          ' h working · ' +
          Math.round(t.leisure / 60) +
          ' h of leisure',
      )
      if (c.mentalLoad)
        lines.push(
          s.mind.quietDays +
            ' quiet evenings out of ' +
            s.day +
            ' · ' +
            s.mind.highDays +
            ' high-stress days',
        )
      lines.push(
        t.short + ' kg food short · ' + t.thirst + ' L water short · ' + t.cold + ' cold nights',
      )
      break
    }
    case 'progress':
      if (c.restFirst) {
        lines.push(
          'Since arrival · ' +
            Math.round(t.leisure / 60) +
            ' h of leisure · ' +
            Math.round(t.unplanned / 60) +
            ' h unplanned',
        )
        if (c.mentalLoad)
          lines.push(
            s.mind.quietDays + ' quiet evenings · ' + s.mind.highDays + ' high-stress days',
          )
      }
      lines.push(
        ...indexLines(s),
        'Days fed entirely from my beds · ' + s.homeDays + ' in a row, best ' + s.bestHomeDays,
        t.meals
          ? 'I grew ' + t.home + ' of the ' + t.meals + ' kg we ate.'
          : 'No meals recorded yet.',
        t.bought + ' kg bought · ' + t.received + ' kg received · ' + t.short + ' kg short',
        t.drawn + ' L pumped · ' + t.rain + ' L rain collected · ' + t.delivered + ' L delivered',
        t.grid + ' Wh from the grid · ' + t.earned + ' zł earned',
        t.spent + ' zł in purchases · ' + t.paid + ' zł in bills · ' + s.arrears + ' zł overdue',
      )
  }
  return [reports[topic as keyof typeof reports], ...lines].join('\n')
}
