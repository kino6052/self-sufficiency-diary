import { rules } from '../needs/generated.ts'
import type { State } from './state.ts'
import type { Action } from './actions.ts'

export function effortDay() {
  return { houseMinutes: 0, manualMinutes: 0, outings: 0, outside: false, mistakes: 0 }
}
// Commuting to the shop is a distinct trip. Consecutive jobs around the plot
// share the effort of getting dressed and going out.
const errand =
  /^(shop:|seed:|basket$|well:buy$|fuel$|jars$|part$|collectSpare$|collect$|trade$|gift$|visit$|help$|borrow|return$|givePart$|repayPart$)/
const indoor =
  /^(wash$|home:(clean|pests|screen)$|portion$|dry$|preserve$|tech:(tray|mist|cut|rack|tend)$|power:|heat:backup$|waste:toilet$|seal$)/
const yard =
  /^(pump$|carry$|maintain$|fix$|solarKit$|install$|service$|wood$|build$|store:|well:(test|filter|replace)$|home:fence$|compost$|expand$|clear$|irrigate$|fruit:|gravity:|soil:|amend:|frame:|cover:|open:|mulch:|field:(?!read)|plot:(?!rotate)|plant:|lift:|keep:|tech:)/
export function mistakes(s: State) {
  return s.practice.errors + s.course.errors + s.tech.skips + s.field.mistakes
}
export function trackEffort(s: State, a: Action, before: number) {
  if (!s.cfg.mentalLoad || !s.cfg.effortStress || s.mode !== 'home') return
  const m = s.mind
  m.mistakes += mistakes(s) - before
  if (!a.min) return
  const house = indoor.test(a.id)
  const trip = errand.test(a.id)
  const outside = !house && !trip && yard.test(a.id)
  if (trip || (outside && !m.outside)) m.outings++
  m.outside = outside
  if (house) m.houseMinutes += a.min
  else if (outside || (trip && a.id !== 'visit')) m.manualMinutes += a.min
}
export function effort(s: State) {
  const c = s.cfg,
    m = s.mind
  // The configured free hours already exclude the basic household routine.
  const routine = c.upkeep ? c.houseworkMin : 0
  const minutes = routine + m.houseMinutes + m.manualMinutes
  const load = c.mentalLoad && c.effortStress ? rules.effortLoad(minutes, m.outings, m.mistakes) : 0
  return { routine, load, now: Math.min(5, Math.round((m.stress + load) * 10) / 10) }
}
