import { drinkNeed, potable, utilityNeed, wellOpen } from './reserves.ts'
import { wellLine } from './household.ts'
import { notes } from './backyard.ts'
import { fieldHint } from './fieldwork.ts'
import { surplus } from './pantry.ts'
import { shipment } from './supplies.ts'
import { serviceDue } from './maintenance.ts'
import { lessons } from '../../../shared/guide/content.ts'
import { stock, weather, type State } from './state.ts'
// Consult observed balances and commitments. The private fault roll never enters this function.
export function advice(s: State) {
  const w = weather(s),
    c = s.cfg
  let id = 'priority',
    text = 'Leave part of the day open. Choose one small check.'
  if (c.upkeep && (potable(s) < drinkNeed(s) || (c.well && !wellOpen(s)))) {
    id = 'water'
    text =
      wellLine(s) +
      ' · ' +
      potable(s) +
      ' L drinking water left. Reserve ' +
      drinkNeed(s) +
      ' L for tonight.'
  } else if (!s.pump && c.well) {
    id = 'water'
    text =
      s.diagnosed && s.needsPart && !s.parts
        ? (shipment(s) || 'I need a spare.') +
          ' Water left · ' +
          s.water +
          ' L. Check tonight’s needs first.'
        : s.diagnosed
          ? 'Use your pump service record before buying parts.'
          : 'The pump stopped. Check its record before spending a spare.'
  } else if (s.water < utilityNeed(s)) {
    id = 'water'
    text = 'I count a ' + (utilityNeed(s) - s.water) + ' L gap tonight, before irrigation.'
  } else if (s.promise === s.day || s.due === s.day) {
    id = 'promises'
    text = 'You have a commitment due today. Reserve time before starting a new task.'
  } else if (stock(s) < c.people * 2) {
    id = 'gap'
    text =
      c.shop && s.cash >= c.foodPrice
        ? 'Less than two days of food remain. Allow ' + w.trip + ' min for the shop.'
        : c.shop
          ? 'Food is low. Check whether a paid job leaves time for the shop.'
          : 'No shop nearby. Check whether ' + s.world.settings.neighbour + ' can trade.'
  } else if (s.fuel < w.heat) {
    id = 'heat'
    text = 'Tonight needs ' + w.heat + ' bundles. You have ' + s.fuel + '.'
  } else if (s.field.issue) {
    id = 'wilt'
    text = fieldHint(s)
  } else if (s.mode === 'home' && surplus(s).length) {
    id = 'storage'
    const risk = surplus(s).reduce((n, x) => n + x.kg, 0)
    text =
      risk +
      ' kg of tomatoes may spoil. ' +
      s.jars +
      ' empty jars. A batch takes ' +
      c.jarMin +
      ' min and ' +
      c.jarFuel +
      ' fuel. Keep ' +
      w.heat +
      ' fuel for tonight.'
  } else if (serviceDue(s)) {
    id = 'water'
    text =
      s.pump +
      ' pump runs left. ' +
      (s.parts
        ? 'Early service takes ' + c.serviceMin + ' min and one shared spare.'
        : 'No spare on the shelf. Check your water reserve.')
  } else if (s.storeLeft) {
    id = 'storage'
    text =
      'The store needs ' +
      s.storeLeft +
      ' min by hand. Finish before putting away new roots or beans. The drill can go back.'
  } else if (!w.grid) {
    id = 'power'
    text =
      'Off grid. After this session, ' +
      (s.charge - c.laptopWh) +
      ' Wh remain. One pump run needs ' +
      c.pumpWh +
      ' Wh.'
  } else if (s.beds.some((b) => b.ready)) {
    id = 'storage'
    text =
      'Check the store before lifting the crop. It has room for ' + (c.storage - stock(s)) + ' kg.'
  } else if (s.beds.some((b) => b.crop && !b.wet)) {
    id = 'wilt'
    text = 'The bed looks dry. Compare a manual visit and the valve before investing.'
  } else if (w.window && s.beds.some((b) => !b.crop)) {
    id = 'potato'
    text =
      'One bed is enough for a first trial. Your planting window closes on ' +
      c.plantingEnd +
      ' May.'
  }
  const l = lessons.find((l) => l.id === id)!
  if (s.mode === 'home' && s.cfg.backyard)
    return { id, text: text + ' Backyard · p. ' + (notes[id]?.number ?? l.pages[0]) + '.' }
  return { id, text: text + ' Guide · p. ' + l.pages[0] + '.' }
}
