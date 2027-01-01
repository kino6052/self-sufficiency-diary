import { gardenRisk } from './severe.ts'
import type { Settings } from './state.ts'

// Shared by the new diary, setup form and offline calibration.
export const arrival = {
  backupGrosz: 100,
  exploreRows: true,
  growTrial: true,
  seasonChance: gardenRisk,
  microgreens: true,
  autoProjects: true,
  upkeep: true,
} satisfies Settings
