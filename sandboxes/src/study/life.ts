import { menu } from './model.ts'

export const rooms = { wide: 'The cottage', narrow: 'The farmhouse', shared: 'The shared shed' }
export function project(site: keyof typeof rooms, path: string[]) {
  const log = [
    'I spent two evenings designing a rack and 90 zł on a kit. I need space for four crates.',
  ]
  const seen = new Set<string>()
  let left = 150,
    stored = 0,
    spent = 90,
    done = false
  for (let i = 0; i <= path.length; i++) {
    const cut = seen.has('cut')
    const space = site === 'wide' || (site === 'shared' && seen.has('ask')) ? 4 : 2
    const { offer, take, actions } = menu(left)
    if (!done) {
      if (!seen.has('test') && !seen.has('reuse'))
        offer('test', 'Try empty crates in the cupboard', 10)
      if (!seen.has('ask') && stored < 4) offer('ask', 'Ask Ania about the boxes inside', 10)
      if (stored < space) offer('reuse', 'Clear the shelf and move the crates', 20)
      if (cut) offer('finish', 'Finish the rack', 60)
      else offer('cut', 'Cut the kit · ends refund', 40)
      if (!cut) offer('return', 'Cancel and return the kit · recover 90 zł', 20)
      offer('keep', 'Stop here and keep the materials')
    }
    if (i === path.length)
      return {
        actions,
        log,
        stored,
        spent,
        left,
        title: done
          ? 'What did I need?'
          : stored === 4
            ? 'Do I still need the rack?'
            : 'Where can four crates go?',
        status: done ? 'Saturday · Looking back' : 'Saturday · ' + left + ' min left',
        facts: [
          stored +
            '/4 crates stored · ' +
            (cut ? 'Kit cut' : seen.has('return') ? 'Kit returned' : 'Kit uncut'),
        ],
        summary: done
          ? [
              stored === 4
                ? 'All four crates have a place.'
                : 4 - stored + ' crates still need space.',
              spent + ' zł spent · ' + (150 - left) + ' min today.',
              seen.has('finish')
                ? 'I finished the rack.'
                : seen.has('return')
                  ? 'I got the full refund.'
                  : 'The materials are still here.',
              'The two planning evenings were already spent.',
            ]
          : [],
      }
    const id = path[i]
    left -= take(id)
    seen.add(id)
    switch (id) {
      case 'test':
        log.push('I could fit ' + space + ' empty crates around the boxes.')
        break
      case 'ask':
        log.push(
          site === 'shared'
            ? '“Those are mine.” Ania took two boxes away. Four crates will fit now.'
            : 'Ania confirmed the boxes have to stay.',
        )
        break
      case 'reuse':
        stored = space
        log.push(
          stored === 4
            ? 'The last crate slid in. The pencil sketch is still on my table.'
            : 'Two crates fit. The other two are on the floor.',
        )
        break
      case 'cut':
        log.push('The first piece is cut. The shop only takes whole kits back.')
        break
      case 'finish':
        stored = 4
        done = true
        break
      case 'return':
        spent = 0
        done = true
        break
      case 'keep':
        done = true
        break
    }
  }
  throw Error('Invalid project')
}

export const starts = { rested: 'A quiet weekend', tired: 'A short night', busy: 'A second job' }
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export function pace(site: keyof typeof starts, path: string[]) {
  let fatigue = site === 'tired' ? 5 : 0,
    marked = 0,
    wrong = 0,
    rejected = 0,
    off = 0
  const log = ['I need eight correctly labelled seed packets by Friday. I have fifteen blanks.']
  for (let i = 0; i <= path.length; i++) {
    const done = i === 5
    const tired = fatigue >= 4
    const { offer, take, actions } = menu(90)
    if (!done) {
      offer('steady', 'Label two packets slowly', 60)
      offer('rush', 'Race through three packets', 90)
      if (marked) offer('check', 'Check labels against my notebook', 30)
      offer('rest', 'Read my novel and stop for tonight')
    }
    const accepted = marked - wrong
    if (i === path.length)
      return {
        log,
        actions,
        marked,
        accepted,
        off,
        fatigue,
        left: done ? 0 : 90,
        title: done
          ? 'Friday’s final check'
          : tired
            ? 'I keep losing my place. Push on?'
            : 'How much should I take on tonight?',
        status: done ? 'Friday · Looking back' : days[i] + ' · One evening choice',
        facts: done
          ? []
          : [
              marked + ' marked · 8 correct needed',
              site === 'busy'
                ? 'Paid work cuts into recovery.'
                : tired
                  ? 'The rows are starting to blur.'
                  : 'I can follow the rows easily.',
            ],
        summary: done
          ? [
              accepted + ' correct · ' + (wrong + rejected) + ' rejected across the week.',
              accepted >= 8 ? 'The order is ready.' : 8 - accepted + ' packets still need labels.',
              off + ' evenings off. The final check found ' + wrong + ' more errors.',
            ]
          : [],
      }
    const id = path[i]
    take(id)
    let line = ''
    switch (id) {
      case 'rest':
        fatigue -= 4
        off++
        line = 'I left the labels alone and finished a chapter.'
        break
      case 'check':
        line = 'I removed ' + wrong + ' wrong labels. The count is reliable again.'
        marked -= wrong
        rejected += wrong
        wrong = 0
        fatigue -= 2
        break
      case 'steady':
        marked += 2
        wrong += tired ? 1 : 0
        line = 'I labelled two packets and put the notebook away.'
        break
      case 'rush':
        marked += 3
        wrong += tired ? 2 : 0
        fatigue += 3
        line = 'Three more marked. I skipped the check.'
        break
    }
    fatigue = Math.max(0, fatigue + (site === 'busy' ? 1 : 0))
    log.push(days[i] + ' · ' + line)
  }
  throw Error('Invalid week')
}

export const houses = { new: 'New to the village', quiet: 'Fond of solitude', away: 'Friends away' }
export function alone(site: keyof typeof houses, path: string[]) {
  const log = ['I moved in last month. The evenings are mine. I miss drawing with other people.']
  let gap = 0,
    lonely = 0,
    contacts = 0,
    pages = 0,
    invited = false,
    club = false,
    quiet = 0
  for (let i = 0; i <= path.length; i++) {
    const done = i === 7
    const { offer, take, actions } = menu(90)
    if (!done) {
      if (i < 4 && !invited) offer('invite', 'Invite Ania to draw on Friday', 10)
      if (i === 4 && invited && site !== 'away') offer('club', 'Draw with Ania', 90)
      if (i === 6 && club) offer('again', 'Meet again to sketch the orchard', 90)
      if (i === 6 && site !== 'away') offer('film', 'Watch a film with Ania', 90)
      offer('call', 'Phone an old friend', 30)
      offer('sketch', 'Draw one page on my own', 60)
      offer('read', 'Spend a quiet evening reading')
    }
    const misses = gap >= (site === 'quiet' ? 4 : 2)
    const facts = [pages + ' sketchbook pages · ' + contacts + ' shared evenings']
    if (invited && site !== 'away' && i <= 4)
      facts.push(
        i === 4
          ? 'Other plans cancel tonight’s drawing session.'
          : 'Friday · Ania is coming to draw',
      )
    if (club && i < 7) facts.push('Sunday · Ania offered another walk')
    if (i === path.length)
      return {
        log,
        actions,
        gap,
        lonely,
        contacts,
        pages,
        left: done ? 0 : 90,
        facts,
        title: done
          ? 'What would I keep next week?'
          : misses
            ? 'I miss hearing another voice.'
            : 'How do I want to spend tonight?',
        status: done ? 'Sunday · Looking back' : days[i] + ' · One evening choice',
        summary: done
          ? [
              quiet + ' quiet evenings · ' + lonely + ' evenings when I missed company.',
              club
                ? 'Ania and I have a sketching group we can continue.'
                : pages
                  ? 'I started drawing again.'
                  : 'My sketchbook stayed closed.',
              invited && site === 'away'
                ? 'Ania was away. I could still call an old friend.'
                : 'I can make a different plan next week.',
            ]
          : [],
      }
    const id = path[i]
    take(id)
    let line = ''
    if (id === 'invite') {
      invited = true
      line =
        site === 'away'
          ? 'Ania is out of town this week. I put the kettle on for one.'
          : 'Ania said yes. I promised to keep Friday free.'
    } else if (id === 'sketch') {
      pages++
      line = 'I drew the crooked apple tree from my window.'
    } else if (id === 'read') line = 'I read until the light faded.'
    else if (id === 'call') line = 'An old friend picked up. We laughed about our first flat.'
    else if (id === 'film') line = 'Ania and I watched a film in the kitchen.'
    else {
      club = true
      pages++
      line =
        id === 'club'
          ? 'Ania drew the same tree from the other side. She suggested Sunday too.'
          : 'We filled another page together.'
    }
    if (i === 4 && invited && site !== 'away' && id !== 'club')
      line += ' I cancelled the sketch evening.'
    if (['call', 'film', 'club', 'again'].includes(id)) {
      gap = 0
      contacts++
    } else {
      gap++
      quiet++
      if (gap >= (site === 'quiet' ? 4 : 2)) lonely++
    }
    log.push(days[i] + ' · ' + line)
  }
  throw Error('Invalid week')
}

export const years = {
  gift: 'The visiting neighbour',
  loss: 'The cellar',
  same: 'The familiar plot',
}
export function review(site: keyof typeof years, path: string[]) {
  const log = [
    'April · I expect 40 kg of carrots from four beds.',
    'November · We ate 40 kg. Do I repeat the plan?',
  ]
  const harvested = site === 'gift' ? 32 : site === 'loss' ? 48 : 40
  const lost = site === 'loss' ? 8 : 0
  const gift = site === 'gift' ? 8 : 0
  const seen = new Set<string>()
  let left = 40,
    spring = false,
    beds = 0
  for (let i = 0; i <= path.length; i++) {
    const { offer, take, actions } = menu(left)
    if (!spring) {
      if (!seen.has('ledger')) offer('ledger', 'Open the harvest ledger', 10)
      if (!seen.has('store')) offer('store', 'Reconcile storage and gifts', 10)
      if (seen.has('ledger') && seen.has('store'))
        offer('rule', 'Write a conditional rule for April', 10)
      offer('repeat', 'Carry forward “four beds worked”')
    } else if (!beds) {
      if (!seen.has('check')) offer('check', 'Check what changed this spring', 10)
      for (const [id, n] of [
        ['three', 3],
        ['four', 4],
        ['five', 5],
      ] as const)
        offer(id, 'Plant ' + n + ' beds · ' + n * 3 + ' hours')
    }
    const supply = (harvested * beds) / 4
    const short = Math.max(0, 40 - supply),
      surplus = Math.max(0, supply - 40)
    const facts = ['Target · 40 kg for meals']
    if (seen.has('ledger')) facts.push('Last harvest · ' + harvested + ' kg from 4 beds')
    if (seen.has('store')) facts.push('Last year · ' + lost + ' kg lost · ' + gift + ' kg received')
    if (i === path.length)
      return {
        actions,
        log,
        left,
        facts,
        short,
        surplus,
        title: beds
          ? 'Did the old lesson hold?'
          : spring
            ? 'How many beds this spring?'
            : 'Did four beds feed me?',
        status: beds
          ? 'Second harvest'
          : left === 0
            ? 'April · Time to choose'
            : (spring ? 'April, year two' : 'December, year one') + ' · ' + left + ' min to review',
        summary: beds
          ? [
              beds + ' beds · ' + beds * 3 + ' hours · ' + supply + ' kg for meals.',
              short
                ? short + ' kg to buy.'
                : surplus
                  ? surplus + ' kg left over.'
                  : 'Exactly enough.',
              'Last year · ' +
                harvested +
                ' kg grown − ' +
                lost +
                ' kg lost + ' +
                gift +
                ' kg given to me = 40 kg eaten.',
              'This year · no gifts or storage losses.',
            ]
          : [],
      }
    const id = path[i]
    left -= take(id)
    seen.add(id)
    switch (id) {
      case 'ledger':
        log.push('September ledger · I weighed ' + harvested + ' kg before storage.')
        break
      case 'store':
        log.push(
          'November ledger · ' + lost + ' kg lost in storage. ' + gift + ' kg came as a gift.',
        )
        break
      case 'repeat':
      case 'rule':
        spring = true
        log.push(
          'December note · ' +
            (id === 'repeat'
              ? 'Four beds worked. Repeat the plan.'
              : 'I grew ' +
                harvested / 4 +
                ' kg per bed. Check gifts and storage again before choosing.'),
        )
        break
      case 'check':
        log.push(
          site === 'loss'
            ? 'April · The new cellar should prevent another 8 kg loss. No gifts expected.'
            : site === 'gift'
              ? 'April · Ania has no carrots to spare this year. Storage looks unchanged.'
              : 'April · Same storage, same beds. No gifts expected.',
        )
        break
      default:
        beds = id === 'three' ? 3 : id === 'four' ? 4 : 5
        log.push('April · I chose ' + beds + ' beds.')
    }
  }
  throw Error('Invalid year')
}
