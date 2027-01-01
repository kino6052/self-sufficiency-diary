import { begin, type Mode, type Settings } from './state.ts'
import { run } from './engine.ts'
export type Save = {
  rules?: 3
  history?: number
  legacy?: 1 | 2
  version: 1
  mode: Mode
  seed: string
  config: Settings
  path: string[]
  notes: Record<string, string>
}
export function fresh(mode: Mode, seed: string, config: Settings = {}, start = begin): Save {
  const s = start(mode, seed, config)
  const { neighbour, grower, village, river } = s.world.settings
  return {
    version: 1,
    rules: 3,
    mode,
    seed: s.world.seed,
    config: { ...s.cfg, neighbour, grower, village, river },
    path: [],
    notes: {},
  }
}
// Both shipped formats serialized all settings. A partially edited configuration
// can lose the only distinction between their reader rules.
export function ambiguousReader(save: Save) {
  if (
    save?.mode !== 'home' ||
    save.rules !== undefined ||
    save.legacy !== undefined ||
    !save.config ||
    !Array.isArray(save.path) ||
    !save.path.some(
      (id) => typeof id === 'string' && ['book:goal', 'book:goalDay', 'book:page'].includes(id),
    )
  )
    return false
  const markers = [
    save.config.helperDays,
    save.config.helperMinutes,
    save.config.heatWarning,
    save.config.washMin,
  ]
  return (
    !markers.every((x) => x !== undefined) &&
    (!markers.every((x) => x === undefined) ||
      save.config.microgreens === undefined ||
      save.config.effortStress === undefined)
  )
}
export function restore(save: Save, family: 'game' | 'practice' = 'game', start = begin) {
  if (family && (save.mode === 'home') !== (family === 'game')) throw Error('Wrong diary type')
  if (
    save.version !== 1 ||
    typeof save.seed !== 'string' ||
    !Array.isArray(save.path) ||
    !save.path.every((id) => typeof id === 'string') ||
    !save.config ||
    !save.notes ||
    Object.entries(save.notes).some(([k, v]) => !/^\d+$/.test(k) || typeof v !== 'string')
  )
    throw Error('Unreadable diary')
  // Keep past fieldwork, shopping and storage decisions reproducible.
  const config =
    save.mode === 'home'
      ? {
          dripLife: 0,
          adaptiveStress: false,
          fuelReserveDays: 0,
          effortStress: false,
          continuousGreens: false,
          waitDays: 0,
          restFirst: false,
          soilCycles: false,
          mentalLoad: false,
          backyard: false,
          practicalSkills: false,
          onlineGarden: false,
          fieldRisks: false,
          weeklyMeals: false,
          preserveSurplus: false,
          helperDays: 0,
          helperMinutes: 0,
          ...save.config,
        }
      : save.config
  const initial = start(save.mode, save.seed, config)
  if (save.mode === 'home' && save.config.weeklyMeals === undefined) initial.useWeeklyBasket = false
  if (save.rules !== undefined && save.rules !== 3) throw Error('Unknown diary rules')
  if (save.legacy !== undefined && save.legacy !== 1 && save.legacy !== 2)
    throw Error('Unknown historical rules')
  if (ambiguousReader(save)) throw Error('Choose a historical reader before replay')
  const boundary = save.history ?? (save.rules || save.mode !== 'home' ? 0 : save.path.length)
  if (!Number.isInteger(boundary) || boundary < 0 || boundary > save.path.length)
    throw Error('Invalid diary history')
  if (!boundary) return run(initial, save.path)
  // Both historical builds serialized the complete settings. Helper settings arrived in stage 09.
  initial.replayRules = save.legacy ?? (save.config.helperDays === undefined ? 1 : 2)
  const past = run(initial, save.path.slice(0, boundary))
  past.replayRules = 3
  return boundary === save.path.length ? past : run(past, save.path.slice(boundary))
}
