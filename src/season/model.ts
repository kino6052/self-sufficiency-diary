import { begin, foods, need } from '../food/model.ts'
import { menu } from '../study/model.ts'

export const seasons = { wet: 'Willow lane', dry: 'Birch lane', poor: 'Orchard lane' }
const demand = 4 * need({ ...begin('solo'), audited: true }, 'potato')
const dates = [
  '17 Apr',
  '20 Apr',
  '24 Apr',
  '1 May',
  'June',
  'July',
  'September',
  'Harvest day',
  'October',
  'November',
  'December',
  'January',
]
const prompts = [
  'Where should I grow potatoes?',
  'How much can I look after?',
  'Which planting stock?',
  'Plant now or wait two weeks?',
  'Can I make time for the rows?',
  'Do I spend the remaining time watering?',
  'How much can I lift today?',
  'Sort the crop now?',
  'Where will it keep?',
  'Keep a planting reserve?',
  'How do I cover the gap?',
  'What did the trial give me?',
]
export function season(site: keyof typeof seasons, path: string[]) {
  let step = 0,
    minutes = 0,
    cash = 0,
    summer = 120,
    water = 0,
    gross = 0,
    loss = 0,
    reserved = 0,
    bought = 0,
    traded = 0
  const seen = new Set<string>()
  const has = (id: string) => seen.has(id)
  const log = ['I used 6 kg a month last time. Four months would take ' + demand + ' kg.']
  for (let i = 0; i <= path.length; i++) {
    const units = has('large') ? 2 : 1
    const area = units * 4
    const food = gross - loss - reserved
    const gap = Math.max(0, demand - food)
    const surplus = Math.max(0, food - demand)
    const left = step === 4 || step === 5 ? summer : step === 6 ? 120 : 180
    const { offer, take, actions } = menu(left)
    const damp = site === 'wet' && has('near')
    const dry = site !== 'wet'
    switch (step) {
      case 0:
        if (!has('inspect')) offer('inspect', 'Walk both plots after rain', 20)
        offer('near', 'Use the patch by the tap')
        offer('ridge', 'Use the higher patch · longer walk')
        break
      case 1:
        offer('small', 'Try 4 m² · 1 kg seed')
        offer('large', 'Try 8 m² · 2 kg seed')
        break
      case 2:
        offer('buy', 'Buy labelled lot A · ' + 8 * units + ' zł', 30)
        offer('share', 'Collect Ania’s spare labelled lot B', 60)
        break
      case 3:
        offer('plant', 'Plant on 1 May', 45 * units)
        offer('wait', 'Recheck and plant on 15 May', 45 * units + 15)
        break
      case 4:
        offer('care', 'Check and re-cover the rows', 40 * units)
        offer('rest', 'Keep the time for later')
        break
      case 5:
        offer('water', 'Carry ' + 30 * units + ' L to the patch', (has('ridge') ? 55 : 30) * units)
        offer('skip', 'Leave the cans in the shed')
        break
      case 6:
        offer('dig', 'Lift the whole crop', 55 * units)
        if (units === 2) offer('half', 'Lift half before leaving town', 55)
        break
      case 7:
        offer('sort', 'Sort and set damaged tubers aside', 25 * units)
        offer('quick', 'Put the crates away now', 5)
        break
      case 8:
        offer('cellar', 'Clear a cellar shelf', 45)
        offer('shed', 'Use the space in the shed', 5)
        break
      case 9:
        offer(
          'save',
          'Label ' + units + ' kg for next year’s trial',
          10,
          gross - loss < units ? 'Too little left' : undefined,
        )
        offer('eat', 'Keep everything for meals')
        break
      case 10:
        if (gap)
          offer(
            'trade',
            'Help Ania for ' +
              Math.min(6, gap) +
              ' kg · buy the rest for ' +
              Math.max(0, gap - 6) * foods.potato.price +
              ' zł',
            90,
          )
        offer(
          'shop',
          gap ? 'Buy ' + gap + ' kg · ' + gap * foods.potato.price + ' zł' : 'Review the season',
        )
    }
    if (i === path.length) {
      const facts: string[] = []
      if (step >= 2)
        facts.push(
          area +
            ' m²' +
            (step >= 3 ? ' · ' + units + ' kg seed · Lot ' + (has('buy') ? 'A' : 'B') : ''),
        )
      if (step === 4 || step === 5) facts.push(summer + ' min left across June and July')
      if (step >= 7)
        facts.push(gross + ' kg lifted · ' + loss + ' kg lost · ' + reserved + ' kg reserved')
      if (step >= 10) facts.push(food + ' kg for meals · ' + demand + ' kg needed')
      const summary =
        step === 11
          ? [
              'I grew ' +
                food +
                ' kg for meals, traded for ' +
                traded +
                ' kg and bought ' +
                bought +
                ' kg. ' +
                surplus +
                ' kg left over.',
              minutes +
                ' min of work · ' +
                water +
                ' L carried · ' +
                cash +
                ' zł spent including seed.',
              reserved
                ? 'I still need to check whether the reserve is suitable next spring.'
                : 'I’ll need planting stock again next spring.',
            ]
          : []
      return {
        actions,
        facts,
        summary,
        log,
        left,
        title: prompts[step],
        status: dates[step] + ' · ' + cash + ' zł spent',
        minutes,
        cash,
        gross,
        loss,
        food,
        reserved,
        surplus,
        bought,
        traded,
        water,
      }
    }
    const id = path[i]
    const cost = take(id)
    seen.add(id)
    minutes += cost
    if (step === 4 || step === 5) summer -= cost
    const note = (text: string) => log.push(dates[step] + ' · ' + text)
    switch (id) {
      case 'inspect':
        note(
          site === 'wet'
            ? 'A puddle still covers the patch by the tap. The higher patch drained.'
            : 'Both patches drained. Carrying water uphill takes longer.',
        )
        continue
      case 'near':
      case 'ridge':
        note(
          'I chose the ' +
            (id === 'near' ? 'tap' : 'higher') +
            ' patch. I have 120 minutes for summer care.',
        )
        break
      case 'small':
      case 'large':
        note('I marked ' + area + ' m². Both lots have supplier labels.')
        break
      case 'buy':
      case 'share':
        if (id === 'buy') cash += 8 * units
        note(
          units +
            ' kg from lot ' +
            (id === 'buy' ? 'A' : 'B') +
            ' for ' +
            area +
            ' m². ' +
            (damp ? 'The patch still feels soggy.' : 'The ground looks ready.'),
        )
        break
      case 'plant':
      case 'wait':
        note(
          'I planted on ' +
            (id === 'plant' ? '1' : '15') +
            ' May. ' +
            (id === 'plant' && damp
              ? 'Several gaps appeared in the wet row.'
              : 'The rows came up evenly.'),
        )
        break
      case 'care':
      case 'rest':
        note(
          (id === 'care' ? 'I checked the rows. ' : 'I left the rows alone. ') +
            (dry ? 'July brought a long dry spell.' : 'Rain kept the patch damp.'),
        )
        break
      case 'water':
      case 'skip':
        if (id === 'water') water = 30 * units
        note(
          site === 'poor'
            ? 'A storm flattened part of the crop. I have two hours before I leave.'
            : 'The crop is ready. I have two hours before I leave.',
        )
        break
      case 'dig':
      case 'half': {
        const perPlot =
          16 -
          (damp && has('plant') ? 5 : 0) -
          (dry && !has('water') ? 5 : 0) -
          (has('rest') ? 2 : 0) -
          (site === 'poor' ? 6 : 0)
        gross = perPlot * (id === 'half' ? 1 : units)
        note(
          'I weighed ' +
            gross +
            ' kg.' +
            (id === 'half' ? ' The other half stayed in the ground and was lost.' : '') +
            ' Some skins are damaged.',
        )
        break
      }
      case 'sort':
      case 'quick':
        loss = Math.min(gross, units)
        note(
          'I excluded ' +
            loss +
            ' kg at the first check.' +
            (id === 'quick' ? ' I rushed the check.' : ''),
        )
        break
      case 'cellar':
      case 'shed': {
        const later = Math.min(
          gross - loss,
          (id === 'shed' ? 3 : 1) * units + (has('quick') ? 2 * units : 0),
        )
        loss += later
        note(
          'At the next weighing another ' +
            later +
            ' kg was lost. ' +
            (gross - loss) +
            ' kg remains.',
        )
        break
      }
      case 'save':
      case 'eat':
        if (id === 'save') reserved = units
        note(
          'I set aside ' +
            reserved +
            ' kg for planting. ' +
            (gross - loss - reserved < demand
              ? 'Ania offered potatoes for help.'
              : 'I have enough for four months.'),
        )
        break
      case 'trade':
      case 'shop':
        traded = id === 'trade' ? Math.min(6, gap) : 0
        bought = gap - traded
        cash += bought * foods.potato.price
        note('The four-month supply is covered.')
        break
    }
    step++
  }
  throw Error('Invalid season')
}
