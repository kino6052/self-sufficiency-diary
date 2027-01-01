import { begin, type Mode, type Settings } from './state.ts'
import { run } from './engine.ts'
export type Save = {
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
    mode,
    seed: s.world.seed,
    config: { ...s.cfg, neighbour, grower, village, river },
    path: [],
    notes: {},
  }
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
  return run(initial, save.path)
}
