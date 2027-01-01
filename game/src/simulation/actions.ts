import { limits } from '../needs/config.ts'
import { utilityNeed, wellOpen, waterDays } from './reserves.ts'
import { utilityActions, pumpPlan, drawWell, wellLine } from './household.ts'
import { warning } from './severe.ts'
import { fruitActions } from './orchard.ts'
import { gravityActions } from './gravity.ts'
import { land, plotActions, rowTrial, nextRows } from './ogorod.ts'
import { knows } from './backyard.ts'
import { practicalActions, skillFor, practiceSaving, recordJob } from './practicalSkills.ts'
import { courseActions } from './seminars.ts'
import { kitActions } from './gardenTech.ts'
import { fieldActions } from './fieldwork.ts'
import { mealStock, portion, drying, ration } from './provisions.ts'
import { preserve, surplus } from './pantry.ts'
import { basket } from './variety.ts'
import { withdraw } from './independence.ts'
import { serviceDue } from './maintenance.ts'
import { retention, ground, sample, finishCrop, yieldKg } from './field.ts'
import { advice, consult, remember } from './adviser.ts'
import { gardenDecision } from './gardenDecision.ts'
import { gardenLock, nextSeason } from './returns.ts'
import { crops, foods } from './crops.ts'
import {
  course,
  record,
  study,
  studyChoices,
  channel,
  deskReason,
  noteAge,
  staleNote,
} from '../../../shared/learning/desk.ts'
import { stream } from '../../../shared/world/generate.ts'
import { blank, date, note, put, remove, stock, weather, type State } from './state.ts'

export type Action = {
  id: string
  group: string
  label: string
  min: number
  cost: number
  wh: number
  bed?: number
  block: string
  work: () => string
}
export function choices(s: State, helper = false) {
  const c = s.cfg,
    w = weather(s),
    n = s.world.settings.neighbour,
    t = s.totals
  const list: Action[] = []
  let group = 'Water & power'
  const washLoad = () => {
    withdraw(s, 'water', c.wash)
    t.water += c.wash
    t.cleaned++
    if (c.upkeep) s.home.grey += c.wash
    s.dirt = Math.max(0, s.dirt - 5)
  }
  function add(
    id: string,
    label: string,
    min: number,
    work: () => string,
    why: string | false = '',
    cost = 0,
    wh = 0,
    bed?: number,
  ) {
    if (
      !helper &&
      c.practicalSkills &&
      s.mode === 'home' &&
      (s.course.skills.length || s.read.length)
    ) {
      const skill = skillFor(s, id)
      if (skill && knows(s, skill)) {
        const saved = practiceSaving(s, skill, min)
        min -= saved
        const job = work
        work = () => {
          const result = job()
          if (id === 'field:weed') s.field.weedMinutes -= saved
          return result + recordJob(s, skill, saved, skill === 15 ? Number(id.slice(5)) : bed)
        }
      }
    }
    const block =
      why ||
      (!helper && min > s.left
        ? min - s.left + ' min short'
        : cost > s.cash
          ? cost - s.cash + ' zł short'
          : !w.grid && wh > s.charge
            ? 'Need ' + wh + ' Wh'
            : '')
    list.push({ id, label, group, min, cost, wh, bed, block, work })
  }
  const once = (id: string) => s.today.includes(id)
  if (!once('think'))
    add('think', 'Sit down and plan one thing', 15, () => {
      t.plans++
      const foodDays = Math.floor(stock(s) / c.people),
        reserveDays = waterDays(s)
      return (
        'I have food for ' +
        foodDays +
        ' days and water for ' +
        reserveDays +
        ' before washing. ' +
        (s.promise === s.day
          ? 'I promised to help today.'
          : w.window
            ? 'I can try one bed by ' + c.plantingEnd + ' May. The rest can wait.'
            : w.bill
              ? 'The bill comes tonight.'
              : 'I can leave the afternoon free.')
      )
    })
  if (!once('forecast'))
    add(
      'forecast',
      'Check tomorrow’s weather',
      5,
      () => {
        const tomorrow = weather({ ...s, day: s.day + 1 })
        const error = stream(s.world.seed, 'forecast/' + date(s))
        const showers = error(5) === 0 ? !tomorrow.rain : !!tomorrow.rain
        const temp = tomorrow.temp + error(5) - 2
        s.forecast = { temp, showers }
        return (
          'Tomorrow’s forecast · about ' +
          temp +
          ' °C, ' +
          (showers ? 'rain likely.' : 'probably dry.') +
          (tomorrow.spell === 'frost'
            ? ' Frost risk tomorrow night.'
            : warning(tomorrow)
              ? ' ' + warning(tomorrow)
              : '') +
          (showers && (s.order >= 0 || (s.spareDue >= 0 && s.spareDue <= s.day + 1))
            ? ' The van may stop at the bridge.'
            : showers && s.beds.some((b) => b.covered)
              ? ' My covered bed will still need checking.'
              : '')
        )
      },
      !w.signal && 'No signal',
      0,
      c.laptopWh,
    )
  const shop = !c.shop && 'No shop nearby'
  if (c.upkeep) {
    group = 'Household services'
    utilityActions(s, w, add)
    group = 'Water & power'
  }
  const { drink, utility } = pumpPlan(s)
  const fill = drink + utility
  add(
    'pump',
    'Pump ' + fill + ' L',
    10,
    () => {
      drawWell(s, drink, utility)
      return (
        fill +
        ' L from the well. ' +
        (!s.pump
          ? 'The pump stopped. Check its record.'
          : s.pump + ' runs left.' + (serviceDue(s) ? ' I can service it now.' : ''))
      )
    },
    !c.well
      ? 'No well'
      : !wellOpen(s)
        ? wellLine(s)
        : !s.pump
          ? 'Check the pump'
          : !fill
            ? 'Tank full'
            : '',
    0,
    c.pumpWh,
  )
  add(
    'carry',
    'Carry water from the village',
    w.trip,
    () => {
      const l = Math.min(c.tank - s.water, 20)
      s.water += l
      t.delivered += l
      return 'I carried ' + l + ' L home.'
    },
    s.water === c.tank && 'Tank full',
  )
  add(
    'water',
    c.upkeep ? 'Order utility water' : 'Order water',
    15,
    () => {
      t.delivered += c.tank - s.water
      s.water = c.tank
      return 'The tank is full. I needed a delivery.'
    },
    !w.signal ? 'No signal' : s.water === c.tank ? 'Tank full' : '',
    c.waterPrice,
  )
  add(
    'wash',
    'Catch up on washing',
    c.washMin,
    () => {
      washLoad()
      return 'I used ' + c.wash + ' L for washing.'
    },
    !s.dirt ? 'Nothing waiting' : s.water < c.wash ? 'Need ' + c.wash + ' L' : '',
  )
  if (c.people > 1)
    add(
      'helper:wash',
      'Let ' + s.helper.name + ' wash one load',
      c.helperHandoff,
      () => {
        s.helper.minutesLeft -= c.washMin
        t.helperLoads++
        t.helperMinutes += c.washMin
        t.helperHandoff += c.helperHandoff
        s.workToday.helper += c.washMin
        washLoad()
        return (
          s.helper.name +
          ' washed one load with ' +
          c.wash +
          ' L in ' +
          c.washMin +
          ' min. I spent ' +
          c.helperHandoff +
          ' min handing it over and kept ' +
          Math.max(0, c.washMin - c.helperHandoff) +
          ' min for the rest of the day.'
        )
      },
      !s.dirt
        ? 'Nothing waiting'
        : s.water < c.wash
          ? 'Need ' + c.wash + ' L'
          : !s.helper.available
            ? s.helper.name + ' is unavailable today'
            : s.helper.minutesLeft < c.washMin
              ? s.helper.name + ' needs ' + (c.washMin - s.helper.minutesLeft) + ' min more'
              : s.fatigue < 2 && s.left >= c.washMin
                ? 'I have time and energy to wash'
                : '',
    )
  if (s.mode === 'home' && c.well && s.pump > 0 && s.pump < c.wear)
    add(
      'maintain',
      'Service the pump early · 1 spare',
      c.serviceMin,
      () => {
        s.parts--
        s.pump = c.wear
        t.preventive++
        return 'I used one spare before the pump stopped. ' + s.pump + ' runs available again.'
      },
      !s.parts && 'Need a spare',
    )
  if (c.well && !s.pump) {
    const worn = stream(s.world.seed, 'fault/' + t.repairs)(2) === 0
    if (!s.diagnosed)
      add('inspect', 'Check the fault record', 20, () => {
        s.diagnosed = true
        s.needsPart = worn
        return worn
          ? 'The record points to a worn part.'
          : 'The recorded fault needs a service, no new part.'
      })
    add(
      'fix',
      s.diagnosed ? 'Book the indicated service' : 'Try replacing the part',
      s.diagnosed ? 40 : 65,
      () => {
        const needs = !s.diagnosed || worn
        if (needs) s.parts--
        if (!s.diagnosed && !worn) {
          s.diagnosed = true
          return 'Wrong guess. One spare gone. The record calls for a service.'
        }
        s.pump = c.wear
        s.diagnosed = false
        s.needsPart = false
        t.repairs++
        t.pumpRepairs++
        return 'Service complete. The pump is available again.'
      },
      (!s.diagnosed || worn) && !s.parts && 'No spare',
    )
  }
  add(
    'part',
    'Buy a spare',
    w.trip,
    () => {
      s.parts++
      return 'One more spare on the shelf.'
    },
    shop,
    c.partPrice,
  )
  if (s.mode === 'home') {
    if (s.spareDue < 0)
      add(
        'orderSpare',
        'Order a spare · ' + c.spareDays + ' days',
        c.orderMin,
        () => {
          s.spareDue = s.day + c.spareDays
          t.spareOrders++
          return 'I paid for one spare. Due ' + date(s, s.spareDue) + ' if the road stays clear.'
        },
        !w.signal && 'No signal',
        c.partPrice + c.shipping,
      )
    else
      add(
        'collectSpare',
        'Collect the spare at the bridge',
        w.trip,
        () => {
          s.parts++
          s.spareDue = -1
          return 'I brought the prepaid spare home from the bridge.'
        },
        s.day < s.spareDue && 'Still in transit',
      )
  }
  if (s.mode === 'home' && !s.panel && c.panelWh > 0)
    add(
      'solarKit',
      'Buy and set up a solar kit',
      c.panelMin,
      () => {
        s.panel = true
        return (
          'On dry days the kit supplies up to ' +
          c.panelWh +
          ' Wh. I’ll check how much I actually use.'
        )
      },
      shop,
      c.panelPrice,
    )
  if (s.mode === 'home') gravityActions(s, add)
  if (s.valve === -1)
    add(
      'install',
      'Fit an automatic valve',
      60,
      () => {
        s.valve = c.valveRuns
        return 'It checks one dry bed each evening. It leaves the house allowance in the tank.'
      },
      shop,
      c.valvePrice,
    )
  if (s.valve === 0)
    add(
      'service',
      'Service the valve',
      35,
      () => {
        s.parts--
        s.valve = c.valveRuns
        t.repairs++
        t.valveRepairs++
        return 'One spare went into the valve.'
      },
      !s.parts && 'Need a spare',
    )
  if (c.orchard && s.mode === 'home') {
    group = 'Orchard'
    fruitActions(s, add)
  }
  group = 'Soil & construction'
  if (
    s.mode === 'home' &&
    s.beds.length < c.plotLimit &&
    (c.ogorod || land(s).remaining >= c.bedM2) &&
    !once('expand')
  ) {
    add('expand', 'Mark out bed ' + (s.beds.length + 1), c.markMin, () => {
      s.beds.push({ ...blank(), ...ground(s.world.seed, c, s.beds.length) })
      return 'I marked out bed ' + s.beds.length + '. The soil still needs checking and clearing.'
    })
  }
  if (s.mode === 'home' && !c.ogorod && !c.annualGarden && c.rowsM2 && !gardenLock(s)) {
    const { free, area } = rowTrial(s)
    if (!s.plot.surveyed)
      add('rows:survey', 'Check space for rain-fed staples', c.markMin, () => {
        s.plot.surveyed = true
        return (
          '📏 After reserving paths and bed space, I have ' +
          Math.max(0, free) +
          ' m² left. ' +
          (area >= 15 ? 'I can try potatoes and beans in sections.' : 'I’ll keep the beds.')
        )
      })
    else if (area >= 15)
      add(
        'rows:start',
        'Try ' + area * c.people + ' m² of open rows',
        c.markMin,
        () => {
          s.plot.menuDay = s.day
          s.plot.trial = area
          c.ogorod = true
          c.annualGarden = true
          return (
            '🥔 I marked ' +
            area * c.people +
            ' m². Planting stock and harvest work still come out of my budget.'
          )
        },
        !c.shop && 'Need planting stock',
      )
  }
  if (s.plot.trial && c.exploreRows) {
    if (c.growTrial)
      add('rows:pause', 'Keep the current row area', 0, () => {
        c.growTrial = false
        return 'I’ll keep working the same rows. I can revisit expansion after harvest.'
      })
    else
      add('rows:resume', 'Review bigger rows after harvest', 0, () => {
        c.growTrial = true
        return 'I’ll check storage, time and grocery money before expanding the rows.'
      })
  }
  if (s.plot.trial && !s.plot.strips.length && !gardenLock(s)) {
    const next = nextRows(s)
    if (next && c.storage < next.space && s.shed && c.storage + c.binKg <= limits('storage')[1]) {
      add(
        'rows:bins',
        'Fit another ' + c.binKg + ' kg of dry storage',
        c.binMin,
        () => {
          c.storage += c.binKg
          return (
            '🧰 I fitted shelves and sealed bins. Room for ' +
            c.storage +
            ' kg now. The old lots still have their original dates.'
          )
        },
        shop,
        c.binPrice,
      )
    }
    if (next && c.storage >= next.space)
      add(
        'rows:extend',
        'Mark ' + (next.area - s.plot.trial) * c.people + ' m² for next spring',
        c.markMin,
        () => {
          s.plot.trial = next.area
          s.plot.extendedYear = s.plot.harvestedYear
          if (!c.gardenHours) c.gardenHours = c.trialHours
          return (
            '🌱 I marked ' +
            next.area * c.people +
            ' m² in total. More sunflower in the rows leaves room for carrots in the beds.' +
            (c.gardenHours ? ' I’ll aim for ' + c.gardenHours + ' garden hours a week.' : '')
          )
        },
        shop,
      )
    add('rows:stop', 'Return to beds after harvest', c.markMin, () => {
      c.ogorod = false
      c.annualGarden = false
      c.exploreRows = false
      s.plot.trial = 0
      s.plot.harvestedYear = 0
      return 'I’ll keep the beds and buy the staples for now.'
    })
  }
  if (s.mode === 'home' && !c.ogorod && land(s).remaining >= c.bedM2)
    add(
      'plot:open',
      'Shift one bed’s area into rain-fed rows',
      c.markMin,
      () => {
        s.cfg.ogorod = true
        s.cfg.annualGarden = true
        s.cfg.plotLimit = Math.min(s.cfg.plotLimit, s.beds.length)
        s.cfg.rowsM2 = Math.max(1, Math.ceil(c.bedM2 / c.people))
        return 'I shifted one bed’s area into rain-fed rows. The first potato section can go in next spring.'
      },
      s.cfg.plotLimit < s.beds.length && 'Fewer allowed beds than marked beds',
    )
  if (!s.batch)
    add(
      'compost',
      'Start a compost batch',
      30,
      () => {
        s.scraps -= 7
        s.batch = c.compostDays
        return (
          'I set aside seven portions of scraps. The batch needs ' + c.compostDays + ' mild days.'
        )
      },
      s.scraps < 7 && 'Need 7 portions of scraps',
    )
  for (const [i, b] of s.beds.entries()) {
    const label = 'Bed ' + (i + 1) + ' · '
    if (i !== s.selected && !b.crop)
      add('select:' + i, label + 'work here next', 0, () => {
        s.selected = i
        return label + 'selected for clearing or planting.'
      })
    if (!b.checked)
      add('soil:' + i, label + 'check the soil', 20, () => {
        b.checked = true
        return label + sample(b)
      })
    if (!b.crop && b.organic < 2)
      add(
        'amend:' + i,
        label + 'add compost',
        30,
        () => {
          s.compost--
          b.organic++
          b.fertility = Math.min(100, b.fertility + 20)
          return label + 'more room for water. ' + s.compost + ' batches left.'
        },
        !s.compost && 'Need finished compost',
      )
    if (b.crop && !b.ready && !b.mulch && knows(s, 3))
      add(
        'mulch:' + i,
        label + 'mulch with finished compost',
        c.mulchMin,
        () => {
          s.compost--
          b.mulch = true
          b.weedDue += c.mulchDays
          s.course.mulched++
          return label + 'I covered the soil with one batch. Less water will evaporate on hot days.'
        },
        !s.compost
          ? 'Need a batch of compost'
          : s.day >= b.weedDue
            ? 'Weed first'
            : w.temp < 10
              ? 'Wait for warmer weather'
              : '',
        0,
        0,
        i,
      )
    if (!b.framed)
      add(
        'frame:' + i,
        label + 'build a frame',
        60,
        () => {
          s.boards -= c.frameBoards
          b.framed = true
          return 'The pantry frame stands. A sheet would warm the bed but keep rain out.'
        },
        !s.drill
          ? 'Borrow a drill'
          : s.boards < c.frameBoards
            ? 'Need ' + c.frameBoards + ' boards'
            : '',
        0,
        40,
      )
    else if (!b.covered)
      add(
        'cover:' + i,
        label + 'fit a rain cover',
        30,
        () => {
          b.covered = true
          return label + 'covered. Watch for dry soil and heat.'
        },
        !s.drill ? 'Borrow a drill' : !b.sheet && shop,
        b.sheet ? 0 : c.coverPrice,
        20,
      )
    else
      add('open:' + i, label + 'lift the cover', 10, () => {
        b.covered = false
        b.sheet = true
        return label + 'rain can reach the bed again. I kept the sheet.'
      })
  }
  if (s.mode === 'home' && c.fieldRisks) {
    group = 'Field checks'
    fieldActions(s, w.rain, add)
  }
  if (s.mode === 'home') {
    group = 'Garden tools'
    kitActions(s, add)
    if (!s.tech.rows)
      add(
        'tech:rows',
        'Buy and assemble a bean seeder and wheel hoe',
        w.trip + c.rowFit,
        () => {
          s.tech.rows = true
          return 'I bought two push tools. I’ll test the plate against each seed lot and leave space between rows.'
        },
        shop,
        c.rowPrice,
      )
  }
  if (c.ogorod && s.mode === 'home') {
    group = 'Open rows'
    plotActions(s, add)
  }
  if (s.mode === 'home') {
    group = 'Garden plan'
    const decision = gardenDecision(s)
    const review = nextSeason(s)
    if (!gardenLock(s))
      add(
        'plan:hold',
        'Hold the garden at ' + s.beds.length + ' beds until ' + date(s, review),
        0,
        () => {
          s.garden = { plan: 'hold', day: s.day, review, reason: decision.reason }
          return (
            'I’ll hold the garden at ' +
            s.beds.length +
            ' beds until ' +
            date(s, review) +
            '. ' +
            decision.reason
          )
        },
      )
    if (!gardenLock(s) && decision.emptyBed >= 0)
      add('plan:shrink', 'Retire empty bed ' + (decision.emptyBed + 1), 0, () => {
        s.beds.splice(decision.emptyBed, 1)
        s.selected = Math.min(s.selected, s.beds.length - 1)
        if (s.replayRules < 3)
          s.cfg.plotLimit = Math.max(1, Math.min(s.cfg.plotLimit, s.beds.length))
        s.gravity.beds = s.gravity.beds.filter((i) => i !== decision.emptyBed)
        if (s.intent?.bed === decision.emptyBed) s.intent = null
        s.garden = { plan: 'shrink', day: s.day, review, reason: decision.reason }
        return (
          'I retired bed ' +
          (decision.emptyBed + 1) +
          ' and will keep ' +
          s.beds.length +
          ' beds until ' +
          date(s, review) +
          '. ' +
          decision.reason
        )
      })
    if (s.garden.plan && s.day >= s.garden.review)
      add('plan:review', 'Recheck the garden plan', 0, () => {
        s.garden.plan = ''
        s.garden.day = s.day
        const fresh = gardenDecision(s)
        return (
          'Garden recheck · ' +
          fresh.action +
          ' · ' +
          fresh.reason +
          '. Reconsider ' +
          fresh.reviewDate +
          '.'
        )
      })
  }
  group = 'Beds & harvest'
  const plots = [s.beds[s.selected], ...s.beds.filter((_, i) => i !== s.selected)]
  const free = plots.find((b) => !b.crop && !b.cleared)
  if (free)
    add(
      'clear',
      'Clear bed ' + (s.beds.indexOf(free) + 1),
      c.clearMin + 15 * s.fatigue,
      () => {
        s.selected = s.beds.indexOf(free)
        free.cleared = true
        return 'I cleared one bed. My planting window ends on ' + c.plantingEnd + ' May.'
      },
      '',
      0,
      0,
      s.beds.indexOf(free),
    )
  const ready = plots.find((b) => !b.crop && b.cleared)
  if (ready)
    for (const crop of crops) {
      const block = !w.window
        ? '17 Apr – ' + c.plantingEnd + ' May'
        : !s.seeds[crop]
          ? 'No seed lot'
          : ''
      const index = s.beds.indexOf(ready)
      const plant = (row = false) => {
        t.planted++
        const lot = s.seedLots[crop]
        s.seeds[crop]--
        Object.assign(ready, {
          crop,
          lot,
          weedDue: s.day + c.weedDays,
          planted: s.day,
          wet: Math.max(ready.wet, 1),
          days: Math.max(
            1,
            c.cropDays + { potato: 0, bean: -12, carrot: 5, tomato: 15, sunflower: 20 }[crop],
          ),
        })
        ready.row = row
        return 'Planted ' + crop + ' from lot ' + lot + '. I’ll check moisture tomorrow.'
      }
      add(
        'plant:' + crop,
        'Plant ' + crop + ' · bed ' + (index + 1),
        c.handPlantMin,
        () => plant(),
        block,
        0,
        0,
        index,
      )
      if (s.mode === 'home' && crop === 'bean' && s.tech.rows) {
        const r = s.tech,
          lot = s.seedLots.bean
        const checked = r.checkedLot === lot
        if (!checked && s.seeds.bean)
          add(
            'tech:test',
            r.jam ? 'Clear jam and test bean plate' : 'Check bean spacing over a tray',
            c.testMin,
            () => {
              r.checkedLot = lot
              r.jam = false
              return 'I matched the plate to this lot. The beans now drop one at a time.'
            },
          )
        add(
          'tech:sow',
          'Push seeder · bean rows · bed ' + (index + 1) + (checked ? '' : ' · unchecked'),
          c.sowMin,
          () => {
            if (
              !checked &&
              stream(s.world.seed, 'seeder/' + lot + '/' + r.sown)(100) < c.skipChance
            ) {
              r.skips++
              r.jam = true
              return 'No beans dropped on the first strip. I tipped them back into the bag. I need to check the plate.'
            }
            r.sown++
            plant(true)
            return 'I sowed straight bean rows with room for the wheel hoe.'
          },
          block ||
            (r.jam && 'Clear the jam first') ||
            ((w.rain >= 3 || ready.wet >= retention(ready)) && 'Seedbed too wet'),
          0,
          0,
          index,
        )
      }
      if (!s.seeds[crop])
        add(
          'seed:' + crop,
          'Buy ' + crop + ' stock',
          w.trip,
          () => {
            s.seeds[crop]++
            s.seedLots[crop] = crop + '-shop-' + s.day
            return 'New planting stock. I kept the label.'
          },
          shop,
          foods[crop].price * 2,
        )
    }
  const dry = s.beds.filter((b) => b.crop && !b.ready && b.wet < 3).sort((a, b) => a.wet - b.wet)[0]
  if (dry)
    add(
      'irrigate',
      'Water the driest bed · ' + (s.beds.indexOf(dry) + 1),
      c.handWaterMin,
      () => {
        withdraw(s, 'water', c.bedWater)
        t.water += c.bedWater
        t.irrigated += c.bedWater
        dry.wet += 3
        return c.bedWater + ' L went to the ' + dry.crop + '. ' + s.water + ' L left for the house.'
      },
      s.water < c.bedWater
        ? 'Need ' + c.bedWater + ' L'
        : c.upkeep &&
            s.water <
              utilityNeed(s, helper ? (s.replayRules < 3 ? 1 : s.cfg.people - 1) : s.cfg.people) +
                c.bedWater &&
            'Keep water for the house',
      0,
      0,
      s.beds.indexOf(dry),
    )
  s.beds.forEach((b, i) => {
    if (!b.crop || !b.ready) return
    const crop = b.crop
    const kg = yieldKg(b)
    for (const save of [false, true]) {
      if (save && (!kg || s.seeds[crop])) continue
      add(
        (save ? 'keep:' : 'lift:') + i,
        'Lift ' + crop + ' · ' + kg + ' kg' + (save ? ' · reserve 1 for seed' : ''),
        45,
        () => {
          const lot = b.lot + '-' + s.day + '-' + i
          if (save) {
            s.seeds[crop]++
            s.seedLots[crop] = lot
            t.seed++
          }
          const stored = put(s, crop, kg - Number(save), 'home', lot)
          s.yields.push({
            day: s.day,
            crop,
            kg,
            stored,
            area: c.bedM2,
            source: 'bed',
          })
          if (s.yields.length > 730) s.yields.shift()
          t.harvest += kg
          t.spoiled += kg - Number(save) - stored
          s.confidence++
          finishCrop(b)
          return (
            stored +
            ' kg stored · ' +
            (kg - stored - Number(save)) +
            ' kg beyond capacity.' +
            (save ? ' Seed lot ' + lot + ' set aside.' : '')
          )
        },
      )
    }
  })
  group = 'Pantry & work'
  if (s.mode === 'home') {
    if (s.food.some((f) => f.source === 'home')) {
      const meals = mealStock(s)
      if (!s.portions)
        add(
          'portion',
          'Plan seven homegrown portions',
          15,
          () => portion(s, meals.lots),
          !meals.weeks && 'Need ' + meals.missing.join(', '),
        )
      const batch = drying(s)
      if (batch.kg)
        add(
          'dry',
          'Dry and pack ' + batch.kg + ' kg',
          c.dryMin,
          batch.work,
          !s.shed ? 'Fit the pantry rack' : once('dry') ? 'Dryer busy today' : false,
          batch.kg * c.dryCost,
          batch.kg * c.dryWh,
        )
    }
    const losses = surplus(s)
    const risk = losses.reduce((n, x) => n + x.kg, 0)
    if (risk) {
      const batch = Math.min(c.jarBatch, risk)
      const need = batch - s.jars
      if (need > 0)
        add(
          'jars',
          'Buy ' + need + ' jars for surplus tomatoes',
          w.trip,
          () => {
            s.jars += need
            t.jarMinutes += w.trip
            return (
              'I bought ' + need + ' jars. ' + risk + ' kg more tomatoes than we can eat fresh.'
            )
          },
          shop,
          need * c.jarPrice,
        )
      const kg = Math.min(batch, s.jars)
      add(
        'preserve',
        'Preserve ' + (kg || batch) + ' kg tomatoes · ' + c.jarFuel + ' fuel',
        c.jarMin,
        () => preserve(s, losses, kg),
        !kg ? 'Need empty jars' : s.fuel < w.heat + c.jarFuel ? 'Keep fuel for tonight' : false,
      )
    }
  }
  if (s.estimate && s.estimate.eaten === undefined)
    add('reconcile', 'Check gifts and waste against that count', 15, () => {
      const x = s.estimate!
      x.eaten = x.missing - x.gifts - x.waste
      return (
        date(s, x.day) +
        ' · ' +
        x.missing +
        ' kg missing, ' +
        x.gifts +
        ' given, ' +
        x.waste +
        ' lost. I ate ' +
        x.eaten +
        ' kg by that date.'
      )
    })
  else if (s.day > 0 && s.estimate?.day !== s.day)
    add('estimate', 'Compare food in and food left', 5, () => {
      const missing = t.meals + t.gifts + t.spoiled
      s.estimate = { day: s.day, missing, gifts: t.gifts, waste: t.spoiled }
      return missing + ' kg gone. Did I really eat it all?'
    })
  const room = c.storage - stock(s)
  if (s.mode === 'home') {
    const mix = basket(c, s.useWeeklyBasket)
    if (s.plot.trial && !s.portions) {
      const missing = crops
        .map((crop) => ({
          crop,
          kg: Math.max(
            0,
            ration[crop] * c.people -
              s.food.reduce(
                (sum, f) => sum + (f.crop === crop && f.release === undefined ? f.kg : 0),
                0,
              ),
          ),
        }))
        .filter((x) => x.kg)
      const kg = missing.reduce((sum, x) => sum + x.kg, 0)
      if (kg)
        add(
          'shop:missing',
          'Fill gaps in the weekly menu · ' + kg + ' kg',
          w.trip,
          () => {
            for (const item of missing)
              t.bought += put(s, item.crop, item.kg, 'shop', 'receipt-' + s.day)
            s.plot.menuDay = s.day
            return (
              '🛒 I only bought what was missing · ' +
              missing.map((x) => x.kg + ' kg ' + x.crop).join(', ') +
              '.'
            )
          },
          shop || (room < kg && 'Need room for ' + kg + ' kg'),
          missing.reduce(
            (n, x) => n + x.kg * (x.crop === 'potato' ? c.foodPrice : foods[x.crop].price),
            0,
          ),
        )
    }
    add(
      'basket',
      'Buy a mixed basket · ' + mix.kg + ' kg',
      w.trip,
      () => {
        for (const { crop, kg } of mix.items)
          t.bought += put(s, crop, kg, 'shop', 'receipt-' + s.day)
        return (
          'One trip for ' +
          mix.items.map(({ crop, kg }) => kg + ' kg ' + foods[crop].name.toLowerCase()).join(', ') +
          '.'
        )
      },
      shop || (room < mix.kg && 'Need room for ' + mix.kg + ' kg'),
      mix.cost,
    )
  }
  for (const crop of crops) {
    const price = crop === 'potato' ? c.foodPrice : foods[crop].price
    const kg = Math.min(room, 7 * c.people, price ? Math.floor(s.cash / price) : room)
    add(
      'shop:' + crop,
      kg ? 'Buy ' + kg + ' kg · ' + crop : 'Buy ' + crop,
      w.trip,
      () => {
        t.bought += put(s, crop, kg, 'shop', 'receipt-' + s.day)
        return kg + ' kg of ' + crop + ' went into the pantry.'
      },
      shop || (!room ? 'No room' : !kg && 'Need ' + price + ' zł/kg'),
      kg * price,
    )
  }
  if (stock(s))
    add(
      'gift',
      'Give ' + n + ' one kg',
      15,
      () => {
        remove(s, 1)
        t.gifts++
        s.trust++
        return 'I wrote down the gift. It wasn’t a meal.'
      },
      once('gift') && 'Already visited',
    )
  if (!once('trade'))
    add(
      'trade',
      'Help ' + n + ' for food',
      c.help,
      () => {
        const kg = put(s, 'bean', Math.min(4, room), 'gift', 'exchange-' + s.day)
        t.received += kg
        t.help += c.help
        s.trust++
        return 'I earned ' + kg + ' kg of beans with my time.'
      },
      !room ? 'No room' : !w.available ? 'Nobody free today' : '',
    )
  if (!once('work'))
    add(
      'work',
      'Take a paid editing job',
      c.jobMin,
      () => {
        s.cash += c.pay
        t.earned += c.pay
        return 'I earned ' + c.pay + ' zł. The bills still count.'
      },
      !w.signal && 'No signal',
      0,
      c.laptopWh,
    )
  if (!once('count'))
    add('count', 'Count the fuel bundles', 20, () => {
      s.desk = record(s.desk, 'stock', s.fuel, s.day)
      return s.fuel + ' bundles counted. My search index needs updating.'
    })
  group = 'House & tools'
  if (!s.insulated)
    add(
      'seal',
      'Close the draught',
      75,
      () => {
        s.insulated = true
        s.boards--
        return 'One board used. On cold nights I’ll need one fewer bundle.'
      },
      !s.boards && 'No boards',
    )
  add(
    'fuel',
    'Buy ten fuel bundles',
    w.trip,
    () => {
      s.fuel += 10
      return 'Ten bundles delivered.'
    },
    shop,
    c.fuelPrice,
  )
  if (!once('wood'))
    add('wood', 'Collect two bundles', 90, () => {
      s.coverage.local.fuel += 2
      s.fuel += 2
      return 'Two bundles from my woodlot.'
    })
  if (s.order < 0)
    add(
      'order',
      'Order ' + c.load + ' boards',
      10,
      () => {
        s.order = s.day + 1
        return 'Delivery due tomorrow. Can the van get through?'
      },
      !w.signal && 'No signal',
      c.load * 4,
    )
  else
    for (const depot of [false, true])
      add(
        depot ? 'collect' : 'door',
        depot ? 'Collect boards at the bridge' : 'Meet the van at home',
        depot ? w.trip : 15,
        () => {
          s.order = -1
          s.boards += c.load
          return c.load + ' boards stacked at home.'
        },
        s.order > s.day ? 'Due tomorrow' : !depot && w.muddy ? 'Muddy access' : '',
      )
  if (!s.drill)
    add(
      'borrow',
      'Borrow a drill from ' + n,
      25,
      () => {
        s.drill = true
        s.due = s.day + 1
        return 'I promised it back by ' + date(s, s.due) + '.'
      },
      !w.available ? 'Away today' : !s.trust ? 'Rebuild trust first' : '',
    )
  else
    add('return', 'Return the borrowed drill', 25, () => {
      s.drill = false
      s.due = -1
      return 'Back in ' + n + '’s hands.'
    })
  function finishStore() {
    s.shed = true
    if (s.intent?.id === 'build' || s.intent?.id === 'store:frame') s.intent = null
    return 'I finished the pantry rack. New roots and beans will keep longer. Older lots keep their dates.'
  }
  if (!s.shed && !s.storeLeft) {
    const need = !s.drill
      ? 'Borrow a drill'
      : s.boards < c.storeBoards
        ? 'Need ' + c.storeBoards + ' boards'
        : ''
    add(
      'build',
      'Fit a pantry rack · ' + c.storeBoards + ' boards',
      c.storeFrameMin + c.storeHandMin,
      () => {
        s.boards -= c.storeBoards
        return finishStore()
      },
      need,
      0,
      c.storeWh,
    )
    if (s.mode === 'home')
      add(
        'store:frame',
        'Frame the pantry rack · ' + c.storeBoards + ' boards',
        c.storeFrameMin,
        () => {
          s.boards -= c.storeBoards
          s.storeLeft = c.storeHandMin
          if (s.intent?.id === 'build') {
            const min = Math.min(c.storeSession, s.storeLeft)
            s.intent = {
              ...s.intent,
              id: 'store:work',
              label: min === s.storeLeft ? 'Finish the pantry rack' : 'Work on the pantry rack',
              min,
              wh: 0,
            }
          }
          return (
            'The pantry frame stands. I can return the drill now. Still ' +
            s.storeLeft +
            ' min by hand before food keeps longer.'
          )
        },
        need,
        0,
        c.storeWh,
      )
  } else if (s.storeLeft) {
    const chunk = Math.min(c.storeSession, s.storeLeft)
    add(
      'store:work',
      chunk === s.storeLeft ? 'Finish the pantry rack' : 'Work on the pantry rack',
      chunk,
      () => {
        s.storeLeft -= chunk
        return s.storeLeft
          ? 'I fitted more shelving. ' + s.storeLeft + ' min left. Food still keeps as before.'
          : finishStore()
      },
    )
  }
  group = 'Neighbours & evenings'
  if (s.mode === 'home') {
    const near = s.near
    if (near.due < 0)
      add(
        'borrowPart',
        'Borrow a spare from ' + n,
        c.exchangeMin,
        () => {
          near.parts--
          s.parts++
          near.due = s.day + c.neighbourDays
          return (
            n +
            ' lent me a spare. I owe one by ' +
            date(s, near.due) +
            '. ' +
            near.parts +
            ' left on their shelf.'
          )
        },
        !near.parts || !near.runs
          ? 'No spare to lend'
          : !s.trust
            ? 'Rebuild trust first'
            : !w.available
              ? 'Away today'
              : '',
      )
    if (near.due >= 0 || (!near.runs && !near.parts)) {
      const repayment = near.due >= 0
      add(
        repayment ? 'repayPart' : 'givePart',
        repayment ? 'Return a spare to ' + n : 'Bring a spare to ' + n,
        c.exchangeMin,
        () => {
          s.parts--
          near.parts++
          near.due = -1
          if (!repayment) s.trust++
          return (
            'I left a spare with ' +
            n +
            '. ' +
            (repayment ? 'My debt is settled.' : 'Their pump can be repaired tonight.')
          )
        },
        !s.parts && 'Need a spare',
      )
    }
  }
  if (s.promise < 0 && !once('help'))
    add(
      'promise',
      'Promise to help ' + n + ' tomorrow',
      10,
      () => {
        s.promise = s.day + 1
        return 'I promised ' + c.help + ' minutes tomorrow.'
      },
      !w.available && 'Away today',
    )
  if (s.promise === s.day)
    add('help', 'Keep my promise', c.help, () => {
      s.promise = -1
      t.help += c.help
      s.trust++
      return 'I showed up. ' + n + ' knows I’ll keep my word.'
    })
  if (!once('visit'))
    add(
      'visit',
      'Have tea with ' + n,
      45,
      () => {
        s.trust++
        t.company += 45
        return 'We talked for a while. I needed that.'
      },
      !w.available && 'Away today',
    )
  if (!once('film'))
    add(
      'film',
      'Watch a film',
      c.rest,
      () => {
        t.leisure += c.rest
        return 'A film and a quiet evening. I feel less wound up.'
      },
      false,
      0,
      c.laptopWh,
    )
  if (!once('read'))
    add('read', 'Read a novel', 40, () => {
      t.leisure += 40
      return 'I let the work wait for a chapter.'
    })
  group = 'Study & AI'
  if (s.mode === 'home') courseActions(s, w.signal, add)
  const access = { network: w.signal, power: w.grid || s.charge >= c.laptopWh }
  if (!once('advice'))
    add(
      'advice',
      'Ask AI what I may have missed',
      10,
      () => {
        const reply = advice(s)
        const c = consult(s, choices(s))
        const changed = c.changed.length ? ' Changed: ' + c.changed.join(' ') : ''
        const next = c.next
          ? ' Next check: ' +
            c.next.label +
            ' (' +
            c.next.min +
            ' min' +
            (c.next.cost ? ' · ' + c.next.cost + ' zł' : '') +
            ').'
          : ''
        const authored =
          reply.id === 'water' && s.cfg.well && c.answer !== reply.text ? ' ' + c.answer : ''
        const reason = deskReason(s.desk, access, s.day)
        const text =
          (channel(s.desk, access) === 'local' ? 'Local AI' : 'Online AI') +
          ' · ' +
          (reason ? reason + ' ' : '') +
          reply.text +
          authored +
          next +
          changed
        s.reference = reply.id
        s.answers.push(date(s) + ' · ' + text)
        remember(s, c)
        return text
      },
      channel(s.desk, access) === 'unavailable' && deskReason(s.desk, access, s.day),
      0,
      c.laptopWh,
    )
  for (const id of studyChoices(s.desk, { ...access, power: true })) {
    const [name, min] = course[id]
    add(
      'study:' + id,
      name,
      min,
      () => {
        const [next, msg] = study(s.desk, id)
        s.desk = next
        return msg
      },
      false,
      0,
      c.laptopWh,
    )
  }
  if (!once('heatCheck'))
    add('heatCheck', 'Read the old heating log', 20, () => {
      s.desk = record(s.desk, 'heat', w.heat, s.day)
      return 'For weather like today the record says ' + w.heat + ' bundles.'
    })
  if (!once('ask'))
    add(
      'ask',
      'Ask AI about the heating plan',
      10,
      () => {
        const value = (topic: string) =>
          s.desk.notes.find(
            (n) => n.topic === topic && n.verified && s.desk.index.some((x) => x === topic),
          )
        const fuel = value('stock'),
          heat = value('heat')
        const old: string[] = []
        if (fuel && staleNote(fuel, s.day))
          old.push('fuel count is ' + noteAge(fuel, s.day) + ' days old')
        if (heat && staleNote(heat, s.day))
          old.push('heating log is ' + noteAge(heat, s.day) + ' days old')
        const reason = deskReason(s.desk, access, s.day)
        const body = !fuel
          ? 'No verified stock. Count and index the bundles.'
          : old.length
            ? 'Unreliable · ' + old.join('; ') + '. Check the original and record it again.'
            : fuel.value +
              ' bundles recorded. ' +
              (!heat
                ? 'Check an old heating record.'
                : heat.value
                  ? Math.floor(fuel.value / heat.value) +
                    ' similar nights. Check withdrawals since the count.'
                  : 'That mild day cannot predict winter.')
        const answer =
          (channel(s.desk, access) === 'local' ? 'Local' : 'Online') +
          ' · ' +
          (reason ? reason + ' ' : '') +
          body
        s.answers.push(date(s) + ' · ' + answer)
        return answer
      },
      channel(s.desk, access) === 'unavailable' && deskReason(s.desk, access, s.day),
      0,
      c.laptopWh,
    )
  if (s.mode === 'home' && s.practice.active) {
    group = 'Garden practice'
    practicalActions(s, add)
  }
  return list
}
