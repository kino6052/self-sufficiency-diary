import type { settings } from './settings.ts'

export const aim =
  'Use self-sufficiency to improve quality of life. Weigh each extra gain against work, stress and time for living.'
export const priorities = [
  'Survival',
  'Security',
  'Autonomy',
  'Comfort',
  'Learning',
  'Relationships',
  'Fulfillment',
] as const
type Id = keyof typeof settings
type Need = {
  tier: (typeof priorities)[number]
  title: string
  goal: string
  pressure: string
  response: string
  dependsOn: Id[]
  sources: string[]
  test: string
  rules: Record<string, (...args: never[]) => number | boolean>
}

// Dependencies describe interactions, including feedback loops. The day engine owns timing.
export const needs = {
  water: {
    tier: 'Survival',
    title: 'Water',
    goal: 'Keep drinking and utility reserves separate.',
    pressure: 'Metals, failed treatment, pump wear and blackouts can all stop supply.',
    response: 'Test, verify treatment or drill again. Buy drinking water during gaps.',
    dependsOn: ['power', 'autonomy'],
    sources: ['reserves', 'household', 'actions', 'day'],
    test: 'household',
    rules: {
      drinkingLitres: (enabled: boolean, daily: number, drinking: number, people: number) =>
        enabled ? Math.min(drinking, daily) * people : 0,
      waterDays: (drink: number, potable: number, utility: number, stored: number) =>
        Math.floor(
          Math.min(drink ? potable / drink : Infinity, utility ? stored / utility : Infinity),
        ),
      shortage: (drink: number, potable: number, utility: number, stored: number) =>
        Math.max(0, drink - potable) + Math.max(0, utility - stored),
      verifiedWell: (enabled: boolean, result: string) =>
        !enabled || result === 'clear' || result === 'treated',
    },
  },
  food: {
    tier: 'Survival',
    title: 'Meals and storage',
    goal: 'Cover energy, protein, fat and vegetables over time.',
    pressure: 'Spoilage and a one-crop diet reduce useful local coverage.',
    response: 'Diversify, preserve surpluses and buy missing foods.',
    dependsOn: ['garden', 'safety', 'autonomy'],
    sources: ['nutrition', 'provisions', 'pantry'],
    test: 'nutrition',
    rules: {
      nutrientDays: (days: number, amount: number, target: number, people: number) =>
        Math.min(days, amount / (target * people)),
    },
  },
  warmth: {
    tier: 'Survival',
    title: 'Warmth',
    goal: 'Sleep warm through winter.',
    pressure: 'Cold, draughts, fuel shortages and heater wear combine.',
    response: 'Insulate, service the heater and reserve backup power.',
    dependsOn: ['power', 'safety'],
    sources: ['reserves', 'state', 'household', 'day'],
    test: 'winter',
    rules: {
      heatDemand: (temp: number, house: boolean, insulated: boolean) =>
        Math.max(0, Math.ceil((10 - temp) / 6) + (house ? 0 : 1) - (insulated ? 1 : 0)),
    },
  },
  sanitation: {
    tier: 'Survival',
    title: 'Sanitation',
    goal: 'Keep the house clean and contain toilet waste.',
    pressure: 'A blocked road delays the truck. Washing uses a separate greywater area.',
    response: 'Schedule pump-outs or service a composting toilet.',
    dependsOn: ['water', 'autonomy'],
    sources: ['household', 'actions'],
    test: 'household',
    rules: {
      truckDue: (
        monthly: boolean,
        arrival: number,
        due: number,
        waste: number,
        capacity: number,
        dry: boolean,
      ) => waste > 0 && ((monthly && arrival >= due) || waste >= capacity * 0.75 || dry),
    },
  },
  safety: {
    tier: 'Security',
    title: 'Household services and protection',
    goal: 'Keep the house, pantry and yard usable.',
    pressure: 'Pests spoil food. Intrusions damage crops or consume materials.',
    response: 'Clean, screen, fence and repair.',
    dependsOn: ['sanitation', 'autonomy'],
    sources: ['household', 'severe'],
    test: 'household',
    rules: {
      pestChance: (base: number, grime: number, screen: boolean) =>
        base * (grime > 6 ? 3 : 1) * (screen ? 0.2 : 1),
    },
  },
  power: {
    tier: 'Security',
    title: 'Electricity',
    goal: 'Keep essential equipment running.',
    pressure: 'Outages interrupt grid supply. Voltage swings and age reduce battery capacity.',
    response: 'Protect equipment, store charge or disconnect when practical.',
    dependsOn: ['autonomy'],
    sources: ['reserves', 'state', 'household', 'day'],
    test: 'household',
    rules: {
      batteryCapacity: (rated: number, health: number) => Math.floor((rated * health) / 100),
    },
  },
  garden: {
    tier: 'Autonomy',
    title: 'Land and crops',
    goal: 'Grow useful food within land and labour limits.',
    pressure: 'Weather, soil depletion, irrigation failures and mistakes cost harvests.',
    response: 'Use bulk rows for staples, a few beds and a greens rack.',
    dependsOn: ['water', 'power', 'rest', 'learning'],
    sources: ['field', 'ogorod', 'rowSoil', 'gardenTech', 'orchard'],
    test: 'ogorod',
    rules: {
      dripDue: (remaining: number, life: number) => remaining <= Math.ceil(life / 10),
      dripSavesTime: (beds: number, capacity: number, hand: number, pass: number) =>
        Math.min(beds, capacity) * hand > pass,
      bedLimit: (planned: number, space: number, rows: boolean, people: number) =>
        Math.min(planned, space, rows ? 20 * people : 120),
    },
  },
  autonomy: {
    tier: 'Autonomy',
    title: 'Income, supplies and repairs',
    goal: 'Reduce dependence without sacrificing rest.',
    pressure: 'Bills, scarce parts and shipping delays tie up money and time.',
    response: 'Buy useful supplies, repair and earn when needed. Check the balance.',
    dependsOn: ['rest', 'community'],
    sources: ['independence', 'supplies', 'maintenance', 'projects', 'book'],
    test: 'autoProjects',
    rules: {
      paysBack: (price: number, monthlySaving: number, months: number) =>
        monthlySaving > 0 && monthlySaving * months >= price,
    },
  },
  rest: {
    tier: 'Comfort',
    title: 'Rest and attention',
    goal: 'Leave room to recover and switch off.',
    pressure: 'Chores, trips, mistakes and unresolved tasks build stress. Fatigue costs minutes.',
    response:
      'Build tolerance through steady activity. Leave time to recover and simplify routines.',
    dependsOn: ['food', 'warmth', 'water'],
    sources: ['mind', 'effort', 'condition', 'book'],
    test: 'mind',
    rules: {
      // Both traits approach their targets gradually. An active day can maintain
      // a higher level, even when today's activity falls short of the usual pace.
      conditioning: (current: number, target: number, days: number, decay: boolean) => {
        const next = current + (decay ? -current : Math.max(0, target - current)) / days
        return decay && next < 0.5 ? 0 : next
      },
      toleratedShare: (tolerance: number) => (0.35 * tolerance) / 100,
      effortLoad: (minutes: number, outings: number, mistakes: number) =>
        minutes / 150 + outings * 0.2 + mistakes * 0.8,
      residualStress: (afterRest: number, load: number) =>
        Math.max(0, Math.min(5, Math.ceil(10 * Math.max(afterRest, load / 2) - 1e-9) / 10)),
      lostMinutes: (fatigue: number, minutes: number) => Math.min(minutes, 15 * fatigue),
      nextStress: (stress: number, pressure: number, strain: number, recovery: number) =>
        Math.max(0, Math.min(5, stress + pressure + strain - recovery)),
    },
  },
  learning: {
    tier: 'Learning',
    title: 'Study and tools',
    goal: 'Gain reliable practical skills.',
    pressure: 'Signal loss, low charge and hidden assumptions limit advice.',
    response: 'Save lessons offline, consult the assistant and test ideas in practice.',
    dependsOn: ['power', 'rest'],
    sources: ['school', 'adviser', 'seminars', 'practicalSkills'],
    test: 'practicalSkills',
    rules: {},
  },
  community: {
    tier: 'Relationships',
    title: 'Neighbours',
    goal: 'Maintain trust and mutual support.',
    pressure: 'Borrowed spares and promises create deadlines.',
    response: 'Visit, help and return borrowed parts.',
    dependsOn: ['rest', 'autonomy'],
    sources: ['neighbour', 'actions'],
    test: 'home',
    rules: {},
  },
  purpose: {
    tier: 'Fulfillment',
    title: 'Household',
    goal: 'Have a life beyond managing the plot.',
    pressure: 'A higher score can consume the time it was meant to free.',
    response: 'Choose what is enough, enjoy free time and reflect in the diary.',
    dependsOn: ['rest', 'community', 'learning'],
    sources: ['returns', 'book', 'status', 'engine'],
    test: 'returns',
    rules: {
      // Compare the marginal hours per food percentage point with last year's average.
      diminishingReturns: (points: number, hours: number, gain: number, extra: number) =>
        points > 0 && hours > 0 && gain > 0 && extra > 0 && extra * points > hours * gain + 1e-9,
    },
  },
} satisfies Record<Id, Need>
