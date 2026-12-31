import type { State } from './state.ts'

// File numbers are stable save IDs. The last handout has a different printed number.
function lesson(
  id: number,
  title: string,
  topic: string,
  idea: string,
  question: string,
  a: string,
  b: string,
  correct: 0 | 1,
  reason: string,
) {
  return { id, title, topic, idea, question, choices: [a, b], correct, reason }
}
export const seminars = [
  lesson(
    1,
    'Natural gardening',
    'Natural farming and soil fertility',
    'Follow what leaves the plot with each harvest. Keep a route for organic matter to return to the soil.',
    'Where should clean plant trimmings go?',
    'Set aside for compost',
    'Remove everything from the plot',
    0,
    'Returning residues closes part of the nutrient cycle. Record what still needs buying.',
  ),
  lesson(
    2,
    'Soil work and compost',
    'Soil cultivation, composting and fermentation',
    'The seminar distinguishes an open compost heap from sealed fermentation. For the heap, alternate moist scraps and dry material.',
    'The heap is dense and wet. What is missing?',
    'A tight lid',
    'Dry, loose material',
    1,
    'Dry stems leave spaces for air. A heap and a sealed ferment need different conditions.',
  ),
  lesson(
    3,
    'Weeds and mulch',
    'Weed control, mulching, breaking new ground and lawns',
    'Keep paths separate from permanent beds. Let the ground warm and remove established weeds before covering exposed soil.',
    'A bed has warmed and the weeds are small. What comes first?',
    'Clear weeds, then mulch',
    'Cover the weeds and walk away',
    0,
    'Established roots can push through. I can now spread finished compost as mulch to slow weeds and water loss.',
  ),
  lesson(
    4,
    'Green manure',
    'Cover crops and green manure',
    'Look for gaps between the harvest and the next sowing. A short summer gap and an overwintering cover need different crops.',
    'A bed is free for only a few weeks. What should guide the choice?',
    'The tallest mature crop',
    'Time to grow and clear it',
    1,
    'Work back from the next sowing. Reserve time to cut the cover before it sets seed.',
  ),
  lesson(
    5,
    'Shelter, irrigation and heat',
    'Warm beds, greenhouses, watering and wind protection',
    'A sheltered bed gains heat but a closed cover can trap it. Check ventilation, water access and wind exposure when planning the bed.',
    'The covered bed is overheating. What should I check first?',
    'Airflow through the cover',
    'Add another layer of cover',
    0,
    'Opening the cover releases trapped heat. I can now check hot covered beds during the daily round.',
  ),
  lesson(
    6,
    'Crop rotation and neighbours',
    'Biological treatments, crop rotation, companion planting and crop protection',
    'Draw last year’s crops on the bed map. Check the crop family before choosing a new occupant or a companion.',
    'Last year this bed grew potatoes. Which changes family?',
    'Tomatoes',
    'Beans',
    1,
    'Potatoes and tomatoes are relatives. The annual plan can now look for a different preceding crop before sowing.',
  ),
  lesson(
    7,
    'Planning a rose garden',
    'Growing roses and designing a rose garden',
    'Map afternoon light and cold winds. Allow room for the mature habit of the rose and access for care.',
    'Two sites have equal light. Which deserves a trial?',
    'A sheltered site with room',
    'A narrow wind corridor',
    0,
    'A small transplant can grow across the path. Mark its adult width first.',
  ),
  lesson(
    8,
    'Strong seedlings',
    'Raising seedlings under lights',
    'Early sowing can leave young plants in warm rooms with too little light. Record the light available and the planned transplant date.',
    'Seedlings are stretching. What should I review?',
    'Sow even earlier',
    'Light and temperature together',
    1,
    'Warmth speeds growth. Check whether the available light can support it before moving the date forward.',
  ),
  lesson(
    9,
    'Tomatoes and supports',
    'Growing and tying up tomatoes',
    'Check the growth habit on the variety label. A continuously growing tomato needs a support plan before it fills the shelter.',
    'A tall tomato is outgrowing its space. What did I overlook?',
    'Support height and access',
    'A larger harvest basket',
    0,
    'Plan ties and headroom before transplanting. A yield in a seminar title is no guarantee.',
  ),
  lesson(
    10,
    'Peppers and aubergines',
    'Peppers and eggplants',
    'Watch the root ball as seedlings outgrow a small container. Prepare the next pot before moving the plant.',
    'Roots are emerging from a plug. How should I move it?',
    'Shake the roots bare',
    'Keep the plug intact',
    1,
    'Moving the rooted plug together reduces disturbance. Record how quickly growth resumes.',
  ),
  lesson(
    11,
    'Onions and garlic',
    'Growing onions and garlic',
    'Choose a sunny, loose bed. Watch onion tops for natural lodging and allow space and time for drying the crop.',
    'An onion bed is still upright. What should I do?',
    'Wait for natural lodging',
    'Bend every stem down',
    0,
    'A bent stem alone tells me little about maturity. Check the crop before moving it to dry.',
  ),
  lesson(
    12,
    'Strawberries',
    'Garden strawberries and runners',
    'Spread roots under the soil while keeping the growing heart exposed. Decide which plants will supply runners and which will carry fruit.',
    'After watering, soil covers the crown. What needs correcting?',
    'Bury it deeper',
    'Expose the heart, cover roots',
    1,
    'The roots need soil contact while the central growing point stays clear.',
  ),
  lesson(
    13,
    'Potatoes and planting stock',
    'Sprouting seed potatoes',
    'Compare maturity groups and inspect the eyes of planting tubers. Keep each lot labelled through harvest.',
    'How can I compare two potato lots fairly?',
    'Compare similar areas and record both yields',
    'Keep only the heaviest plant',
    0,
    'A single exceptional plant can hide poor emergence in the rest of a row.',
  ),
  lesson(
    14,
    'Fruit trees and shelter',
    'Fruit trees and windbreaks',
    'Plan for the mature crown and wind exposure. Locate the root collar before setting the planting depth.',
    'Roots fold back against the planting hole. What should change?',
    'Push the tree deeper',
    'Widen the hole',
    1,
    'Make room for the roots without burying the collar. Check the level again after settling.',
  ),
  lesson(
    15,
    'Berry bushes',
    'Berry bushes and blueberries · Seminar 16',
    'Blueberries need acidic soil. Check the site separately from the vegetable beds and estimate the ongoing work of maintaining it.',
    'Before buying blueberries, what should I find out?',
    'Soil acidity and upkeep',
    'The largest advertised yield',
    0,
    'A dedicated bed can carry recurring costs. Choose a fruit suited to the site if those are too high.',
  ),
]
export function courseState() {
  return {
    saved: false,
    pending: 0,
    skills: [] as number[],
    errors: 0,
    mulched: 0,
    rotated: 0,
    vented: 0,
  }
}
type Add = (
  id: string,
  label: string,
  min: number,
  work: () => string,
  why?: string | false,
  cost?: number,
  wh?: number,
) => void
export function courseActions(s: State, signal: boolean, add: Add) {
  const t = s.course
  if (!t.saved) {
    add(
      'seminar:save',
      'Download 15 gardening seminars',
      15,
      () => {
        t.saved = true
        return 'I saved the gardening course from the internet. I can study it offline in the Field guide.'
      },
      !signal && 'Need a signal',
      0,
      s.cfg.laptopWh,
    )
    return
  }
  const pending = seminars.find((x) => x.id === t.pending)
  if (pending) {
    pending.choices.forEach((label, index) =>
      add(
        'answer:' + pending.id + ':' + index,
        label,
        5,
        () => {
          if (index !== pending.correct) {
            t.errors++
            return 'I missed a clue. ' + pending.idea + ' ' + pending.question
          }
          t.skills.push(pending.id)
          t.pending = 0
          return pending.title + ' · ' + pending.reason
        },
        false,
        0,
        s.cfg.laptopWh,
      ),
    )
  } else
    for (const x of seminars)
      if (!t.skills.includes(x.id))
        add(
          'seminar:' + x.id,
          x.title,
          20,
          () => {
            t.pending = x.id
            return x.idea + ' ' + x.question
          },
          false,
          0,
          s.cfg.laptopWh,
        )
}

export function eveningCourse(s: State, attempt: (id: string, why: string) => boolean) {
  const t = s.course
  if (!s.cfg.onlineGarden || s.left < 45 || s.fatigue >= 2 || s.day % 7 !== 3) return
  if (!t.saved) return attempt('seminar:save', 'I found a gardening course.')
  const x =
    seminars.find((x) => x.id === t.pending) ?? seminars.find((x) => !t.skills.includes(x.id))
  if (!x) return
  if (!t.pending && !attempt('seminar:' + x.id, 'I studied ' + x.title.toLowerCase() + '.')) return
  attempt('answer:' + x.id + ':' + x.correct, 'I tried the case.')
}
