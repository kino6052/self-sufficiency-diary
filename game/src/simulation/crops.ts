import { crops as originals, foods as staples } from '../../../shared/food.ts'

// Keep the standalone household's food catalogue separate from practice scenarios.
export const crops = [...originals, 'sunflower'] as const
export type Crop = (typeof crops)[number]
export const foods = {
  ...staples,
  sunflower: { name: 'Sunflower kernels', kcal: 5840, protein: 208, life: 6, price: 18, yield: 4 },
}
export function emptyMeal(): Record<Crop, number> {
  return { potato: 0, bean: 0, carrot: 0, tomato: 0, sunflower: 0 }
}
