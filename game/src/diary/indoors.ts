import type { Snapshot } from '../simulation/snapshot.ts'
import { lens } from './lens.ts'

const titles = {
  plan: 'Rack sketch',
  boards: 'Boards home',
  rack: 'Rack ready',
  frame: 'Fitting shelves',
  bins: 'Dry storage',
  pantry: 'Putting food by',
  guard: 'Voltage guard',
  tools: 'Pump tools',
  study: 'At my desk',
  notes: 'My list',
  film: 'Movie night',
  read: 'A few pages',
  laundry: 'Wash day',
}
export function indoors(
  canvas: HTMLCanvasElement,
  f: Snapshot,
  roll: (n: number) => number,
  accent: number,
) {
  const task = f.subject
  if (task === 'land' || task === 'sill') return
  const shelves = ['rack', 'frame', 'bins', 'pantry'].includes(task)
  const evening = task === 'film' || task === 'read'
  const wide = shelves || evening || task === 'laundry'
  const cream = 0xffedc5,
    oak = 0xc48a54,
    dark = 0x58372e,
    ink = 0x33445b,
    teal = 0x497e81
  const { box, expose } = lens(
    canvas,
    cream,
    wide ? [0, 1.38, 0] : [0, 1.48, 0],
    wide ? 6.7 : 4.8,
    0.1 + roll(23) / 100,
    wide ? 0.23 : task === 'plan' || task === 'notes' ? 0.88 : 0.46,
  )
  // The same room, with a low window and floorboards behind each project.
  box(0, 0, -2, 20, 9, 0.2, evening ? 0x736570 : 0xe4caa1)
  for (let i = -6; i <= 6; i++) box(i, -0.2, 0, 0.99, 0.2, 10, i % 2 ? oak : 0xb47e51)
  box(0, 0, -1.85, 16, 0.21, 0.1, dark)
  box(-1.75, 1.45, -1.83, 2.7, 2.35, 0.1, cream)
  for (const x of [-2.36, -1.14])
    for (const y of [1.58, 2.66])
      box(x, y, -1.76, 1.1, 0.99, 0.1, evening ? 0x354b66 : f.rain ? 0x99abb1 : 0xa7dbe9)
  box(-1.75, 1.39, -1.65, 3, 0.13, 0.5, oak)
  for (const x of [-3.12, -0.36]) box(x, 1.16, -1.58, 0.31, 2.8, 0.22, accent)
  function mug(x: number, y: number, z: number) {
    box(x, y, z, 0.4, 0.47, 0.4, accent)
    box(x, y + 0.47, z, 0.32, 0.01, 0.32, dark)
    box(x + 0.25, y + 0.12, z, 0.17, 0.23, 0.1, accent)
  }
  function page(x: number, y: number, z: number) {
    box(x, y, z, 0.83, 0.065, 1.2, 0xfff6db)
    for (let i = 0; i < 5; i++)
      box(x - 0.045, y + 0.068, z - 0.37 + i * 0.16, 0.46 + roll(23) / 100, 0.008, 0.024, ink)
  }
  function screen(x: number, y: number, z: number, movie: boolean) {
    box(x, y, z, 2.3, 1.4, 0.13, ink)
    box(x, y + 0.1, z + 0.08, 2.1, 1.2, 0.05, movie ? 0xf6af68 : 0x9fcbcd)
    if (movie) {
      box(x + 0.45, y + 0.73, z + 0.12, 0.34, 0.34, 0.04, cream)
      for (let i = 0; i < 10; i++)
        box(x - 0.945 + i * 0.21, y + 0.1, z + 0.12, 0.21, 0.12 + roll(56) / 100, 0.05, teal)
    } else
      for (let i = 0; i < 6; i++)
        box(
          x - 0.25,
          y + 0.25 + i * 0.15,
          0.13 + z,
          1 + roll(46) / 100,
          0.055,
          0.04,
          i === 5 ? cream : ink,
        )
  }
  if (shelves) {
    if (f.shed || f.frame) {
      for (const x of [-1.5, 1.5])
        for (const z of [-0.85, 0.48]) box(x, 0, z, 0.17, 3.15, 0.17, oak)
      box(0, 2.94, -0.85, 3.1, 0.18, 0.16, oak)
      for (let i = 0; i < Math.ceil(3 * f.progress); i++) {
        const y = 0.2 + i * 0.94
        box(0, y, -0.17, 3.15, 0.13, 1.49, oak)
        if (!f.shed) continue
        for (let j = 0; j < 3; j++) {
          const x = j - 1
          if (task === 'bins' || f.food > ((i * 3 + j) * f.capacity) / 9) {
            box(x, y + 0.13, -0.14, 0.84, 0.53, 0.98, j % 2 ? teal : 0xad6339)
            box(x, y + 0.65, -0.14, 0.9, 0.07, 1.02, cream)
            box(x, y + 0.32, 0.36, 0.33, 0.13, 0.02, cream)
          }
        }
      }
    } else box(0, 0, 0, 3, 0.86, 1, oak)
    if (task === 'pantry')
      for (let i = 0; i < 3; i++) {
        box(-0.6 + i * 0.5, 0.02, 1.1, 0.39, 0.61, 0.39, 0xab4e31)
        box(-0.6 + i * 0.5, 0.63, 1.1, 0.4, 0.06, 0.4, cream)
      }
    if (task === 'frame') for (let i = 0; i < 3; i++) box(0, i * 0.13, 1.15, 2.8, 0.12, 0.35, oak)
  } else if (evening) {
    box(-1.16, 0, 0.26, 2.12, 0.76, 1.88, teal)
    box(-1.16, 0.76, -0.49, 2.1, 1.47, 0.52, teal)
    for (const x of [-2.08, -0.24]) box(x, 0.76, 0.31, 0.36, 0.56, 1.79, teal)
    box(-1.16, 0.76, 0.37, 1.5, 0.14, 1.36, 0x78aaa1)
    box(1.56, 0, -0.45, 2.5, 0.83, 1.07, oak)
    if (task === 'film') screen(1.56, 0.83, -0.7, true)
    else {
      page(-1.55, 0.91, 0.44)
      page(-0.72, 0.91, 0.44)
      box(1.65, 0.83, -0.55, 0.13, 1.31, 0.13, dark)
      box(1.65, 1.86, -0.55, 1.11, 0.81, 0.95, 0xffcc62)
      mug(0.81, 0.83, -0.3)
    }
  } else if (task === 'laundry') {
    box(0, 2.7, 0, 8, 0.04, 0.04, dark)
    for (let i = 0; i < 4; i++) {
      const x = i * 1.4 - 2.1
      box(x, 1.35, 0, 1.16, 1.36, 0.08, [teal, cream, accent, ink][i])
      for (const dx of [-0.47, 0.47]) box(x + dx, 2.55, 0, 0.07, 0.26, 0.15, oak)
    }
    box(-1, 0, 1, 2, 0.83, 1.4, 0xe4b46b)
    box(-1, 0.83, 1, 1.8, 0.02, 1.21, dark)
  } else {
    box(0, 0.75, 0, 8, 0.25, 3.5, oak)
    if (task === 'boards') {
      for (let i = 0; i < Math.min(12, f.boards); i++)
        box(
          0,
          1 + 0.16 * Math.floor(i / 3),
          (i % 3) * 0.59 - 0.59,
          3.5,
          0.15,
          0.55,
          i % 2 ? 0xeab674 : 0xd99856,
        )
    } else if (task === 'study') {
      screen(-0.27, 1, -0.6, false)
      box(-0.27, 1, 0.15, 2.3, 0.1, 1.54, ink)
      for (let i = 0; i < 30; i++)
        box(-1.26 + (i % 10) * 0.22, 1.1, Math.floor(i / 10) * 0.19, 0.18, 0.018, 0.13, 0x8291a1)
      mug(1.46, 1, 0.31)
    } else if (task === 'guard') {
      box(0, 1, 0, 1.65, 1.63, 0.85, cream)
      box(0, 1.87, 0.45, 1.28, 0.51, 0.08, ink)
      for (let i = -1; i <= 1; i++)
        box(i * 0.37, 1.44, 0.46, 0.17, 0.17, 0.07, i === 1 ? 0xa8d655 : teal)
      for (const x of [-0.55, 0.55]) box(x, 1.02, 1, 0.12, 0.09, 1.25, dark)
    } else if (task === 'tools') {
      for (let i = -1; i <= 1; i++) {
        box(i, 1, 0, 0.16, 0.15, 1.7, ink)
        box(i, 1, 0.59, 0.32, 0.31, 0.88, i === 0 ? accent : teal)
        box(i, 1, -0.91, 0.57, 0.23, 0.23, ink)
      }
    } else {
      if (task === 'notes') {
        page(-0.8, 1, 0)
        page(0.04, 1, 0)
      } else {
        box(-0.45, 1, 0, 2.35, 0.04, 2.09, cream)
        for (const x of [-1.23, 0.33]) box(x, 1.05, 0, 0.045, 0.01, 1.72, ink)
        for (let i = 0; i < 4; i++) box(-0.45, 1.05, -0.81 + i * 0.54, 1.61, 0.01, 0.04, ink)
      }
      box(0.99, 1, 0, 0.09, 0.09, 1.49, 0xffb430)
      mug(1.59, 1, -0.5)
    }
  }
  expose()
  return titles[task]
}
