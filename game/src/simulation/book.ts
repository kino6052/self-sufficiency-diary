import { advanceProject, projectReserve } from './projects.ts'
import { missingCostsLine } from './badYear.ts'
import { trends } from './trends.ts'
import { foodGoal, gardenAim, gardenLock, returnNote } from './returns.ts'
import { utilityNeed, waterShort } from './reserves.ts'
import { tendHome } from './household.ts'
import { warning } from './severe.ts'
import { tendFruit } from './orchard.ts'
import { effort } from './effort.ts'
import { outlook } from './mind.ts'
import { applyReading, readingChoice, knows } from './backyard.ts'
import { reviewWork } from './practicalSkills.ts'
import { eveningCourse } from './seminars.ts'
import { dripDue, tendKit } from './gardenTech.ts'
import { tend } from './fieldwork.ts'
import { workGarden } from './growingPlan.ts'
import { mealLine } from './nutrition.ts'
import { shelf, surplus } from './pantry.ts'
import { cashReserve, variety } from './variety.ts'
import { improvements, indexLines, pauseProjects, independence } from './independence.ts'
import { choices } from './actions.ts'
import { sameTask } from './plans.ts'
import { date, note, stock, weather, type State } from './state.ts'
import { monthDetail, monthHeadline } from './money.ts'

// A reading turn uses ordinary actions, then folds their receipts into the next
// morning's entry. No timer, browser API or extra source of randomness here.
export function readDay(s: State, apply: (s: State, id: string) => void, maximize = false) {
  if (s.mode !== 'home') throw Error('Reading is only available in the continuous diary')
  const c = s.cfg,
    w = weather(s),
    n = s.world.settings.neighbour
  const overloaded = () => c.mentalLoad && effort(s).now >= 3
  const start = s.log.length,
    day = s.day,
    before = { ...s.totals }
  const use = utilityNeed(s)
  const previousBest = s.bestHomeDays
  const stories: string[] = []
  let milestoneAction: string | undefined
  function doFirst(ids: string[], reason = '') {
    const options = choices(s)
    for (const id of ids) {
      const a = options.find((x) => x.id === id)
      if (!a || a.block || (s.intent && s.intent.due > s.day && sameTask(s, a))) continue
      if (
        s.plot.trial &&
        id.startsWith('plot:sow:') &&
        (s.mind.stress >= 2 || s.cash - a.cost < cashReserve(s) || s.left < a.min + c.quietMin)
      )
        continue
      apply(s, id)
      if (reason) {
        const line = reason + ' ' + s.last
        stories.push(line)
        if (
          /^(fruit:|plot:|try:|answer:|seminar:|tech:|keep:|lift:|plant:|expand$)/.test(id) ||
          (id === 'store:work' && s.shed)
        )
          milestoneAction = line
      }
      return true
    }
    return false
  }
  const attempt = (id: string, reason = '') => doFirst([id], reason)
  if (s.intent && s.intent.due <= day) {
    const task = choices(s).find((a) => sameTask(s, a))
    if (task && !task.block) attempt(task.id, 'I kept yesterday’s plan.')
  }
  if (s.priority) attempt(s.priority)
  if (s.promise === day) attempt('help', 'I owed ' + n + ' some time.')
  if (s.drill && s.due <= day) attempt('return')
  if (s.near.waiting && s.near.due < 0 && s.parts > 1)
    attempt('givePart', n + ' needed help with a stopped pump.')
  if (s.near.due >= 0 && s.parts) attempt('repayPart', 'I had a spare again.')
  if (s.spareDue >= 0 && s.spareDue <= day && !s.parts) attempt('collectSpare')
  if (
    c.backyard &&
    s.read.includes('water') &&
    c.well &&
    s.pump > 0 &&
    s.pump < c.wear &&
    s.pump <= c.serviceWarning &&
    s.parts &&
    s.left >= c.serviceMin + 60
  )
    attempt('maintain', 'I checked the pump record before the next draw.')
  if (c.well && !s.pump) {
    if (!s.diagnosed) attempt('inspect', 'The tap went quiet.')
    if (s.diagnosed && s.needsPart && !s.parts && s.spareDue < 0)
      doFirst(['part', 'orderSpare', 'borrowPart'], 'I checked where I could get a spare.')
    if (s.diagnosed) attempt('fix', 'I went back to the service record.')
  }
  if (s.near.due >= 0 && !s.parts && s.spareDue < 0)
    doFirst(['orderSpare', 'part'], 'I need to replace what I borrowed.')
  if (c.upkeep) tendHome(s, w, attempt)
  if (s.water < use + c.bedWater + c.wash) {
    const waitForRain =
      c.backyard &&
      s.read.includes('barrel') &&
      w.rain &&
      s.water >= use + c.wash &&
      s.water < c.tank
    if (waitForRain) {
      const source = applyReading(s, 'rain:wait', 0)
      if (source)
        stories.push('I left space for the rain. Tonight’s water is already in the tank.' + source)
    } else {
      // The first draw can go entirely into the drinking tank.
      const drew = attempt('pump')
      if (drew && c.upkeep && s.water < use) attempt('pump')
      if (s.water < use) doFirst(['carry', 'water'], 'The tank wouldn’t last the night.')
    }
  }
  function buyFood() {
    if (
      s.plot.trial &&
      !s.portions &&
      s.day - s.plot.menuDay >= 7 &&
      attempt('shop:missing', 'I checked the menu before going to the shop.')
    )
      return
    const available = stock(s) - shelf(s).held
    if (available < c.people * 3) {
      const shortage = Math.max(c.people - stock(s), 1)
      if (c.shop && s.cash < c.foodPrice * shortage && c.pay > 0) {
        const job = choices(s).find((a) => a.id === 'work')
        if (job && job.min + w.trip <= s.left)
          attempt('work', 'I could earn enough for a shopping trip before dinner.')
      }
      if (c.shop)
        doFirst(
          [
            ...(s.plot.trial ? ['shop:missing'] : []),
            ...(s.varied ? ['basket'] : []),
            'shop:potato',
            'shop:carrot',
            'shop:bean',
            'shop:tomato',
          ],
          'The pantry was down to ' +
            available +
            (available === stock(s) ? ' kg.' : ' kg outside the winter reserve.'),
        )
      if (stock(s) < c.people * (c.shop ? 1 : 3))
        attempt('trade', 'I couldn’t cover meals from the shop. I asked ' + n + ' about work.')
    }
  }
  if (c.autoProjects) {
    if (!s.beds.some((b) => b.ready)) buyFood()
    if (
      w.heat &&
      s.fuel < w.heat * 3 &&
      (s.left <= 90 + c.quietMin || s.fatigue >= 2 || s.fuel + 2 < w.heat) &&
      s.cash >= c.fuelPrice &&
      (s.fuel < w.heat || stock(s) >= 2 * c.people)
    )
      attempt('fuel', 'I bought a few nights of warmth while I still had daylight.')
  }
  if (s.fuel < w.heat) doFirst(['wood', 'fuel'], 'I counted the fuel before dark.')
  const winterReserve =
    w.heat && c.shop && c.fuelReserveDays && s.fuel <= w.heat * c.fuelReserveDays ? c.fuelPrice : 0
  // Protect a paid shift before fieldwork when a short day could strand us without grocery money.
  if (
    c.autoProjects &&
    s.cash < cashReserve(s) + winterReserve &&
    c.pay &&
    stock(s) >= 2 * c.people &&
    !waterShort(s) &&
    s.fuel >= w.heat
  ) {
    const job = choices(s).find((a) => a.id === 'work')
    if (job && s.left < job.min + c.quietMin)
      attempt('work', 'I need grocery money before the next trip.')
  }
  if (c.orchard) tendFruit(s, attempt)
  if (c.fieldRisks) tend(s, w.rain, attempt)
  if (
    (s.course.skills.includes(5) || (c.backyard && s.read.includes('shelter'))) &&
    w.temp + 4 > 28
  ) {
    const hot = s.beds.findIndex((b) => b.covered && b.crop && !b.ready)
    if (hot >= 0 && attempt('open:' + hot, 'The covered bed would get too hot.')) s.course.vented++
  }
  if (knows(s, 3) && s.compost && w.temp >= 10 && s.left >= c.mulchMin + 120) {
    const bed = s.beds.findIndex(
      (b) =>
        b.crop &&
        !b.ready &&
        !b.mulch &&
        b.organic >= 1 &&
        s.day < b.weedDue &&
        s.day - b.planted >= 7 &&
        s.day - b.planted < b.days / 2,
    )
    if (bed >= 0) attempt('mulch:' + bed, 'I tried the mulch lesson.')
  }
  const ready = s.beds.findIndex((b) => b.ready)
  if (
    s.mode === 'home' &&
    (c.microgreens || dripDue(s) || c.smartGarden || s.tech.rack || (c.ogorod && c.gardenHours > 0))
  )
    tendKit(s, attempt)
  if (c.annualGarden) workGarden(s, attempt)
  else if (ready >= 0)
    doFirst(
      ['keep:' + ready, 'lift:' + ready],
      'I lifted the ' + s.beds[ready].crop + ' from bed ' + (ready + 1) + '.',
    )
  if (!c.autoProjects || ready >= 0) buyFood()
  if (
    (!w.rain || s.tech.runs < 0) &&
    s.water >= use + c.bedWater &&
    s.beds.some((b) => b.crop && !b.ready && !b.wet)
  ) {
    if (!c.annualGarden && s.tech.runs === 0) attempt('tech:flush')
    if (s.water >= use + c.bedWater && !(s.tech.runs > 0 && attempt('tech:run')))
      attempt('irrigate', 'The soil was dry under my fingers.')
  }
  if (
    s.preserving &&
    s.fuel >= w.heat + c.jarFuel &&
    s.water >= use &&
    s.left >= c.jarMin &&
    surplus(s).length
  ) {
    if (!s.jars && s.left >= w.trip + c.jarMin) {
      const jars = choices(s).find((a) => a.id === 'jars')
      if (jars && s.cash >= cashReserve(s) + jars.cost) attempt('jars')
    }
    if (attempt('preserve', 'I counted what would spoil before I could eat it.'))
      milestoneAction = stories.at(-1)
  }
  if (s.dirt >= 3 && s.water >= use + c.wash) {
    if (!attempt('helper:wash', s.helper.name + ' took the washing while I kept the time.'))
      attempt('wash')
  }
  if (s.cash < cashReserve(s)) attempt('work', 'I checked my balance against the next bill.')
  else if (c.autoProjects && s.cash < projectReserve(s) && !overloaded() && !pauseProjects(s)) {
    const job = choices(s).find((a) => a.id === 'work')
    if (job && s.left >= job.min + (c.restFirst ? c.quietMin : 0))
      attempt('work', 'I covered this week’s expenses without touching the project money.')
  }
  if (day === 0) {
    attempt('think', 'I put the long list aside and counted what I had.')
    attempt('advice')
  } else if (!c.annualGarden && w.window && s.beds.some((b) => !b.crop)) {
    const plot = s.beds.findIndex((b) => !b.crop && b.cleared)
    const i = plot >= 0 ? plot : s.beds.findIndex((b) => !b.crop)
    const bed = s.beds[i]
    if (!bed.checked)
      attempt('soil:' + i, 'I nearly started digging before I knew what was underfoot.')
    else if (!bed.organic && s.compost)
      attempt('amend:' + i, 'I used the compost where I plan to plant.')
    else if (!bed.cleared) attempt('clear', 'One bed felt manageable.')
    else {
      const eaten = s.varied ? variety(s).eaten : null
      const planted = (crop: string) => s.beds.filter((b) => b.crop === crop).length
      const crops = (Object.keys(s.seeds) as (keyof typeof s.seeds)[])
        .filter((c) => s.useWeeklyBasket || c !== 'sunflower' || s.seeds.sunflower)
        .sort(
          (a, b) =>
            Number(a === bed.previous) - Number(b === bed.previous) ||
            (eaten ? planted(a) - planted(b) || eaten[a] - eaten[b] : 0),
        )
      if (
        !doFirst(
          crops.map((x) => 'plant:' + x),
          'I dug into my seed box.',
        )
      )
        doFirst(
          s.varied ? crops.map((c) => 'seed:' + c) : ['seed:potato'],
          'My planting stock ran out.',
        )
    }
  } else if (!s.insulated && c.house && s.boards)
    attempt('seal', 'I could spend the board now or carry more wood in winter.')
  else if (s.storeLeft) attempt('store:work', 'I squeezed in one last job.')
  else if (!s.shed && s.beds.some((b) => b.crop)) {
    if (s.order >= 0) doFirst(['door', 'collect'], 'I checked the road for the timber delivery.')
    else if (s.boards < c.storeBoards && s.cash > c.bill + c.load * 4)
      attempt('order', 'I want the pantry rack ready before the harvest.')
    else if (s.boards >= c.storeBoards) {
      if (!s.drill && s.left >= c.storeFrameMin + 25) attempt('borrow')
      if (s.drill) attempt('store:frame', 'I made the most of the borrowed drill.')
    }
  }
  if (
    !overloaded() &&
    !gardenLock(s) &&
    !c.annualGarden &&
    (!c.restFirst ||
      (!pauseProjects(s) &&
        s.left >= c.markMin + c.quietMin &&
        (independence(s).shares.food ?? 0) * 100 < c.enoughPercent)) &&
    w.month >= 7 &&
    w.month <= 9 &&
    s.totals.harvest > 0 &&
    day % 7 === 0 &&
    s.beds.length <
      Math.min(c.bedCount + 2 * (1 + s.years.length), gardenAim.bedsPerPerson * c.people) &&
    s.fatigue < 2
  )
    attempt(
      'expand',
      'I checked how little of my food came from here. I can try a little more ground next spring.',
    )
  const invested = day > 0 && !overloaded() && advanceProject(s, attempt)
  const projectNews = invested ? stories.at(-1) : ''
  if (invested) milestoneAction = projectNews
  if (
    !invested &&
    !overloaded() &&
    maximize &&
    day > 0 &&
    s.fatigue < 2 &&
    !s.missed.length &&
    stock(s) >= c.people &&
    s.water >= use &&
    s.fuel >= w.heat
  ) {
    for (const project of improvements(s, w.window)) {
      if (c.autoProjects && project.id === 'solarKit') continue
      const a = choices(s).find((x) => x.id === project.id)
      if (a && a.min + (c.restFirst ? c.quietMin : 30) <= s.left && attempt(a.id, project.why)) {
        milestoneAction = stories.at(-1)
        break
      }
    }
  }
  const evening = c.restFirst && c.mentalLoad ? outlook(s) : null
  const unwind =
    overloaded() || !!(evening && !evening.quiet && !evening.urgent.length && evening.tomorrow >= 1)
  if (unwind) {
    const view = outlook(s)
    if (view.open.length && !view.plan && s.left >= 55)
      attempt('think', 'I wrote down one thing for tomorrow.')
    if (!view.rest)
      doFirst(
        c.autoProjects && s.fatigue >= 2 ? ['film', 'read', 'visit'] : ['read', 'film', 'visit'],
        'Enough chores for today.',
      )
  }
  if (!unwind && (s.day % 7 === 1 || s.day === 0))
    doFirst(
      [
        'study:syllabus',
        'study:download',
        'study:test',
        'study:backup',
        'study:restore',
        'study:watchHeat',
        'study:watchStock',
        'study:verify',
        'study:index',
        'advice',
      ],
      'I saved a little time to learn.',
    )
  if (!unwind && s.water >= use && stock(s) >= c.people && s.fuel >= w.heat) {
    reviewWork(s, attempt)
    eveningCourse(s, attempt)
  }
  if (
    !unwind &&
    c.backyard &&
    s.day % 3 === 0 &&
    s.left >= 50 &&
    s.fatigue < 2 &&
    stock(s) >= c.people &&
    s.water >= use &&
    s.fuel >= w.heat
  ) {
    const lesson = readingChoice(s)
    if (lesson) {
      apply(s, 'learn:' + lesson.id)
      milestoneAction = s.last
    }
  }
  if (!unwind) {
    if (s.fatigue >= 2) attempt('film')
    else if (s.lonely >= 5) attempt('visit', 'I missed hearing a voice across the table.')
    else if (day % 4 === 2) attempt('read')
  }
  if (!stories.length && s.scraps >= 7 && !s.batch && s.compost < c.bedCount)
    attempt('compost', 'The kitchen scraps were piling up.')
  if (!stories.length && s.fuel < Math.max(6, w.heat * 3))
    attempt('wood', 'I worked ahead for the next cold night.')
  const left = s.left
  apply(s, 'end')
  const receipts = s.log.splice(start)
  const record = receipts.map(
    (e) =>
      e.text +
      (e.minutes ? ' · ' + e.minutes + ' min' : '') +
      (e.cash ? ' · ' + e.cash + ' zł' : '') +
      (e.wh ? ' · ' + e.wh + ' Wh' : ''),
  )
  const delta = (key: keyof typeof before) => s.totals[key] - before[key]
  const keyEvent = receipts.find((e) => e.kind === 'season')?.text
  const crop = s.beds.find((b) => b.crop)
  const quiet = [
    'I counted ' + stock(s) + ' kg in the pantry. I can leave the shopping list alone for now.',
    'There are ' + s.water + ' L in the tank. I need ' + use + ' L for the household tonight.',
    crop
      ? 'I checked the ' + crop.crop + '. ' + crop.stress + ' days of stalled growth so far.'
      : 'The beds are bare. I keep checking the planting dates.',
    'I had ' + left + ' minutes left yesterday. I let them stay empty.',
    'I counted the woodpile. ' + s.fuel + ' bundles left.',
    'I went back through the receipts. So far I’ve bought ' + s.totals.bought + ' kg of food.',
    'I counted what’s left before the next bill. ' + s.cash + ' zł left.',
  ]
  const milestone = s.bestHomeDays > previousBest && [1, 7, 30, 90, 180, 365].includes(s.homeDays)
  const main =
    s.home.news ||
    warning(weather(s)) ||
    s.field.news ||
    s.mind.news ||
    s.practice.news ||
    (delta('fromJars')
      ? 'I opened the tomatoes I put up earlier. ' + shelf(s).stored + ' kg still in jars.'
      : milestone
        ? s.homeDays === 1
          ? 'Yesterday, for the first time, every meal came from home.'
          : 'I counted twice. ' + s.homeDays + ' days in a row eating entirely from the garden.'
        : delta('breakdowns')
          ? 'The pump stopped. I have ' + s.water + ' L in the tank and need ' + use + ' L tonight.'
          : (receipts.find((e) => e.kind === 'event' && e.text.includes(n))?.text ??
            milestoneAction ??
            stories[0] ??
            receipts.find((e) => e.kind === 'action')?.text ??
            quiet[day % quiet.length]))
  const yearReview = s.day % 365 === 0 ? annualEntry(s) : ''
  const monthClosed = w.bill ? s.money.months.at(-1) : undefined
  const weekHome = s.coverage.days.slice(-7).reduce((kg, d) => kg + d.food, 0)
  const outcome =
    delta('short') || delta('thirst') || delta('cold')
      ? ['Yesterday I ran short of', s.missed.join(' and ') + '.'].join(' ')
      : s.day % 365 === 0
        ? yearReview
        : (keyEvent ??
          (!s.mind.progress && !w.bill && !s.tech.trayNews && s.day % 7 === 0 && weekHome
            ? 'This week I ate ' + weekHome + ' kg of food I grew.'
            : ''))
  const firstPotatoes =
    !!s.plot.trial &&
    s.yields.find((y) => y.day === day && y.source === 'rows' && y.crop === 'potato')
  const project = receipts.find((e) => e.photos?.length)?.photos?.[0]
  const highlights = [
    project?.subject === 'rack' && !main.includes('pantry rack')
      ? '🔨 I finished the pantry rack. New roots and beans will keep longer.'
      : '',
    firstPotatoes && firstPotatoes.kg > 0 && firstPotatoes.kg === s.plot.harvest.potato
      ? '🥔 My first ' +
        firstPotatoes.area +
        ' m² gave me ' +
        firstPotatoes.kg +
        ' kg. I stored ' +
        firstPotatoes.stored +
        ' kg. I’ll check what keeps through winter.'
      : '',
    monthClosed ? monthHeadline(s, monthClosed) : '',
    s.home.heatNotice && s.home.heatNoticeDay === day ? s.home.heatNotice : '',
    projectNews && projectNews !== main && s.project.lastShift !== day ? projectNews : '',
    s.tech.trayNews,
    s.mind.progress,
    w.bill && delta('billed')
      ? 'Monthly bill · ' +
        delta('billed') +
        (s.arrears || delta('paid') !== delta('billed')
          ? ' zł. Paid ' + delta('paid') + ' zł · ' + s.arrears + ' zł overdue · '
          : ' zł paid. ') +
        s.cash +
        ' zł left.'
      : '',
  ].filter(Boolean)
  note(
    s,
    [main, ...highlights, outcome, s.day % 365 === 0 && outcome !== yearReview ? yearReview : '']
      .filter((line, i, all) => line && all.indexOf(line) === i)
      .join('\n'),
    {
      kind: 'chapter',
      photos: receipts.flatMap((e) => e.photos ?? []),
      ...(w.bill ? { chart: trends(s) } : {}),
      record: [date(s, day), ...record, ...(monthClosed ? monthDetail(s, monthClosed) : [])],
    },
  )
  return projectNews && main === projectNews && s.project.lastShift !== day
    ? [main, ...highlights]
    : highlights
}

function annualEntry(s: State) {
  const stats = s.years.at(-1)!.stats
  const previous = s.years.at(-2)?.stats
  const amount = (k: keyof typeof stats) => stats[k] - (previous?.[k] ?? 0)
  const lastHome = (previous?.home ?? 0) - (s.years.at(-3)?.stats.home ?? 0)
  const own = amount('home')
  const comparison = previous ? ' Last year it was ' + lastHome + ' kg.' : ''
  const other = [
    amount('exchangeMeals') + ' kg from exchanges',
    amount('shopMeals') + ' kg from shops',
    amount('openingMeals') ? amount('openingMeals') + ' kg from opening stock' : '',
  ].filter(Boolean)
  return [
    'Year ' +
      s.years.length +
      (s.plot.trial ? ' · I grew ' : ' · My beds supplied ') +
      own +
      ' of the ' +
      amount('meals') +
      ' kg we ate.' +
      comparison,
    returnNote(s.years),
    s.cfg.growTrial && s.plot.trial && s.years.at(-1)!.foodShare * 100 >= foodGoal(s)
      ? 'I reached my ' +
        foodGoal(s) +
        '% home food aim. I’ll keep buying the gaps and leave the extra ground alone.'
      : '',
    other.join(' · '),
    amount('preserved') || amount('fromJars')
      ? amount('preserved') + ' kg put up · ' + amount('fromJars') + ' kg eaten from jars'
      : '',
    indexLines(s)[0],
    mealLine(s),
    variety(s).line,
    amount('short') ? 'We fell ' + amount('short') + ' kg short.' : '',
    amount('exchangeMeals') > own ? 'I still rely more on exchanges than on my harvest.' : '',
    missingCostsLine,
    'Paid work · ' +
      amount('earned') +
      ' zł. Purchases · ' +
      amount('spent') +
      ' zł. Bills paid · ' +
      amount('paid') +
      ' zł. ' +
      (s.arrears ? s.arrears + ' zł still due.' : ''),
  ]
    .filter(Boolean)
    .join('\n')
    .trim()
}

// After the initial fortnight, routine days can share a page. Stop at an
// actual change in the household, keeping each day's receipts available.
export function readPage(s: State, apply: (s: State, id: string) => void, maximize = false) {
  const from = s.day,
    start = s.log.length,
    before = { ...s.totals },
    beds = s.beds.length,
    reading = s.read.length,
    seasons = s.seasons.length
  const best = s.bestHomeDays
  const panel = s.panel
  const store = s.shed,
    near = s.near.waiting
  // Keep page boundaries stable for replay, even when a bill falls mid-page.
  const highlights: string[] = []
  let pivot = false
  for (let i = 0; i < (from < 14 ? 1 : 7); i++) {
    const updates = readDay(s, apply, maximize)
    const t = s.totals
    pivot = !!(
      s.day % 365 === 0 ||
      (s.bestHomeDays > best && [1, 7, 30, 90, 180, 365].includes(s.homeDays)) ||
      s.read.length !== reading ||
      s.seasons.length !== seasons ||
      beds !== s.beds.length ||
      s.home.news ||
      !!warning(weather(s)) ||
      s.shed !== store ||
      s.panel !== panel ||
      s.field.news ||
      s.mind.news ||
      s.practice.news ||
      t.harvest !== before.harvest ||
      t.preserved !== before.preserved ||
      t.fromJars !== before.fromJars ||
      t.planted !== before.planted ||
      t.breakdowns !== before.breakdowns ||
      t.short !== before.short ||
      t.thirst !== before.thirst ||
      t.cold !== before.cold ||
      t.missed !== before.missed ||
      near !== s.near.waiting ||
      s.beds.some((b) => b.ready) ||
      (s.intent && s.intent.due <= s.day)
    )
    if (pivot) break
    highlights.push(...updates)
  }
  if (s.day === from + 1) return
  const pages = s.log.splice(start)
  const t = s.totals
  const summaries = [
    'I spent ' +
      (t.help - before.help) +
      ' minutes helping out. I brought home ' +
      (t.received - before.received) +
      ' kg of food.',
    'The well supplied ' +
      (t.drawn - before.drawn) +
      ' L. Rain brought another ' +
      (t.rain - before.rain) +
      ' L before overflow.',
    'I worked for ' +
      (t.work - before.work) +
      ' minutes. I kept ' +
      (t.leisure - before.leisure) +
      ' for myself.',
    'I spent ' +
      (t.spent - before.spent) +
      ' zł on purchases and earned ' +
      (t.earned - before.earned) +
      ' zł. I have ' +
      s.cash +
      ' zł left.',
    'I ate ' +
      (t.home - before.home) +
      ' kg of homegrown food. There are ' +
      stock(s) +
      ' kg in the pantry.',
  ]
  const crop = s.beds.find((b) => b.crop && !b.ready)
  const elapsed = s.day - from
  if (crop)
    summaries.push(
      'I checked the ' +
        crop.crop +
        ' again. ' +
        (s.day - crop.planted) +
        ' days in the bed, ' +
        crop.stress +
        ' lost to stress.' +
        (crop.cause ? ' The last problem was ' + crop.cause + '.' : ''),
    )
  if (t.received === before.received) {
    const purchased = t.bought - before.bought
    summaries[0] = purchased
      ? 'I brought home ' + purchased + ' kg from the shop. ' + stock(s) + ' kg left after meals.'
      : 'I went ' +
        elapsed +
        ' days without buying groceries. ' +
        stock(s) +
        ' kg left in the pantry.'
  }
  if (t.home === before.home)
    summaries[4] =
      'None of my meals came from the garden this week. ' + stock(s) + ' kg left on the shelves.'
  const text = pivot ? s.last : summaries[Math.floor(from / 7) % summaries.length]
  const chart = pages.find((p) => p.chart)?.chart
  note(s, ['Since ' + date(s, from), ...highlights, text].join('\n'), {
    kind: 'chapter',
    photos: pages.flatMap((e) => e.photos ?? []),
    ...(chart ? { chart } : {}),
    record: pages.flatMap((p) => p.record ?? []),
  })
}
