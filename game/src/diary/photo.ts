import { indoors } from './indoors.ts'
import { stream } from '../../../shared/world/generate.ts'
import { date, type State } from '../simulation/state.ts'
import type { Snapshot } from '../simulation/snapshot.ts'
import { lens } from './lens.ts'

function picture(canvas: HTMLCanvasElement, seed: string, f: Snapshot) {
  const land = stream(seed, 'photo/land'),
    roll = stream(seed, 'photo/' + f.day)
  const snow = f.temp <= 0 && f.rain > 0,
    autumn = f.month >= 8 && f.month <= 10
  const sky = f.rain ? 0xabc1cc : 0xb6ddea
  const leaf = snow
    ? 0xdde9ec
    : autumn
      ? 0xd29543
      : f.month < 3 || f.month === 11
        ? 0x637d6b
        : 0x71a450
  const ground = snow ? 0xf4f4ea : autumn ? 0xc8ad66 : f.rain ? 0x8ba269 : 0xadc86b
  const wood = 0x986341,
    dark = 0x543b34,
    cream = 0xffe8bc
  const roof = [0xbc5438, 0x576f80, 0xab4635][land(3)]
  const house = -3 + land(3) * 0.5
  const room = indoors(canvas, f, roll, roof)
  if (room) return room
  const sill = f.subject === 'sill'
  const close = !sill && !f.away && (f.work ? roll(3) !== 0 : roll(5) === 0)
  const { box, expose } = sill
    ? lens(canvas, sky, [0, 0.8, 0], 5, 0.08 + roll(20) / 100, 0.32)
    : close
      ? lens(canvas, sky, [1, 1.25, 3], 8, 0.12 + roll(35) / 100, 0.2 + roll(10) / 100)
      : lens(canvas, sky, [0, 1, 0], 21, 0.16 + roll(60) / 100, 0.42 + roll(32) / 100)
  if (sill) {
    box(0, -0.3, 0, 10, 0.3, 5, 0xdaaa73)
    for (let i = -4; i <= 4; i++) box(i, 0, 0, 0.012, 0.006, 5, wood)
    box(0, 0, -1.8, 10, 0.7, 1, ground)
    for (let i = -4; i <= 4; i++) box(i, 0, -2, 0.9, 0.8 + land(9) / 10, 0.4, leaf)
    for (const x of [-2.25, 0, 2.25]) box(x, 0, -1.4, 0.13, 4, 0.2, cream)
    box(0, 0, -1.27, 8, 0.16, 0.5, cream)
    box(-0.35, 0, 0.1, 2.9, 0.3, 1.65, 0x476471)
    box(-0.35, 0.3, 0.1, 2.7, 0.04, 1.45, dark)
    for (let i = 0; i < 48; i++) {
      const x = -1.56 + (i % 12) * 0.22,
        z = -0.44 + Math.floor(i / 12) * 0.35
      const h = f.cut ? 0.06 : Math.min(0.8, f.tray / f.trayDays) * (0.65 + land(35) / 100)
      box(x, 0.34, z, 0.035, h, 0.035, 0xc7dd7d)
      if (f.tray >= 3) box(x, 0.34 + h, z, 0.19, 0.08, 0.14, land(2) ? 0x88be42 : 0x629542)
    }
    box(1.65, 0, 0.2, 0.62, 0.8, 0.62, 0xc76442)
    box(1.65, 0.8, 0.2, 0.49, 0.01, 0.49, dark)
    box(2, 0.27, 0.2, 0.21, 0.35, 0.16, 0xc76442)
    if (f.cut)
      for (let i = 0; i < 19; i++)
        box(
          0.35 + roll(90) / 100,
          0.01 + roll(12) / 100,
          1 + roll(40) / 100,
          0.28,
          0.08,
          0.14,
          0x73a637,
        )
  } else {
    box(0, -0.5, 0, 48, 0.5, 40, ground)
    for (let i = 0; i < 110; i++)
      box(
        land(32) - 16,
        0.002,
        land(26) - 13,
        0.4 + land(12) / 10,
        0.006,
        0.35,
        land(2) ? ground : leaf,
      )
    function tree(x: number, z: number, h: number) {
      box(x, 0, z, 0.46, h, 0.46, wood)
      box(x, h * 0.5, z, 2, h * 0.65, 2, leaf)
      box(x, h * 1.15, z, 1.16, 0.7, 1.16, snow ? cream : leaf)
    }
    for (let i = 0; i < 23; i++) tree(i - 12, -9 - land(5), 2 + land(30) / 10)
    for (let i = 0; i < 5; i++) tree(-9 - land(3), i * 3 - 7, 2 + land(3))
    for (let i = 0; i < f.orchard; i++) tree(-6, 2 + i * 3, 2)
    box(house, 0.01, 5, 1.4, 0.025, 14, 0xe0c18b)
    function hut(x: number, z: number, size: number, paint: number) {
      box(x, 0, z, 5 * size, 3 * size, 4 * size, paint)
      for (let i = 0; i < 5; i++)
        box(
          x,
          (3 + i * 0.32) * size,
          z,
          5.6 * size,
          0.33 * size,
          (4.8 - i * 0.97) * size,
          snow ? 0xeeeeec : roof,
        )
      box(x, 0, z + 2 * size, 1 * size, 2 * size, 0.15, dark)
      for (const dx of [-1.55, 1.55]) {
        box(x + dx * size, 1.1 * size, z + 2 * size, 1.15 * size, 1.22 * size, 0.1, wood)
        box(x + dx * size, 1.22 * size, z + 2 * size, 0.91 * size, 0.96 * size, 0.15, 0xa7dcdf)
      }
    }
    hut(house, -3, 1, cream)
    box(house - 1.55, 3, -3.5, 0.55, 2, 0.6, wood)
    if (f.solar) box(house + 1, 3.7, -1.7, 2, 0.15, 1.3, 0x345686)
    if (f.well) {
      box(-5, 0, 0.5, 1.35, 0.9, 1.35, 0xa9a99b)
      box(-5, 0.9, 0.5, 1, 0.02, 1, 0x385c68)
      for (const x of [-5.55, -4.45]) box(x, 0.9, 0.5, 0.12, 1.15, 0.12, wood)
      box(-5, 2, 0.5, 1.7, 0.2, 1.65, roof)
    }
    if (f.fence) {
      for (let i = -8; i <= 8; i += 2) box(i, 0, -7, 0.16, 1.3, 0.16, wood)
      for (const y of [0.4, 1]) box(0, y, -7, 16, 0.15, 0.14, wood)
    }
    if (f.field) {
      const length = Math.min(12, 2 + f.field / 60)
      for (let i = 0; i < 6; i++) {
        const x = 6 + i * 0.7
        box(x, 0, 0, 0.63, 0.13, length, wood)
        const g = f.rows[i % f.rows.length]
        if (g > 0) box(x, 0.13, 0, 0.42, Math.min(1, g / 40), length, 0x639244)
      }
    }
    f.beds.forEach((b, i) => {
      const x = 2.1 + (i % 4) * 0.92,
        z = 0.3 + Math.floor(i / 4) * 1.72
      box(x, 0, z, 0.85, 0.25, 1.55, wood)
      box(x, 0.25, z, 0.72, 0.05, 1.4, dark)
      if (b.crop)
        for (const dz of [-0.45, 0, 0.45]) {
          const h = b.ripe ? 0.72 : Math.min(0.65, 0.07 + b.growth / 40)
          box(x, 0.3, z + dz, 0.52, h, 0.36, b.stressed ? 0xbfa857 : 0x528645)
          if (b.ripe)
            box(x, 0.3 + h, z + dz, 0.23, 0.16, 0.2, b.crop === 'tomato' ? 0xde5031 : 0xffbf33)
        }
    })
    if (!f.away) {
      const x = 0.65,
        z = 2.6
      for (const dx of [-0.17, 0.17]) box(x + dx, 0, z, 0.28, 0.75, 0.36, 0x36475b)
      box(x, 0.73, z, 0.69, 0.69, 0.42, 0xb95230)
      for (const dx of [-0.44, 0.44]) box(x + dx, 0.83, z, 0.2, 0.53, 0.3, 0xf1b888)
      box(x, 1.42, z, 0.57, 0.54, 0.56, 0xffca92)
      box(x, 1.9, z, 0.77, 0.2, 0.73, 0xe5ad42)
      for (const dx of [-0.12, 0.12]) box(x + dx, 1.66, z + 0.29, 0.06, 0.08, 0.03, dark)
      if (f.work) {
        box(x + 0.58, 0.12, z, 0.08, 1.4, 0.08, wood)
        box(x + 0.58, 0.03, z, 0.3, 0.35, 0.07, 0x66737a)
      }
    }
  }
  const ctx = expose()
  if (f.rain) {
    ctx.fillStyle = 'rgba(51,77,102,.13)'
    ctx.fillRect(0, 0, 480, 320)
    ctx.fillStyle = '#ffffff88'
    for (let i = 0; i < 45 * f.rain; i++) {
      const x = roll(480),
        y = roll(320)
      if (!sill || y < 70) ctx.fillRect(x, y, snow ? 4 : 1, snow ? 4 : 9)
    }
  }
  return sill ? (f.cut ? 'Freshly cut' : 'Kitchen window') : close ? 'By the beds' : 'Home ground'
}

const pending = new WeakMap<Element, () => void>()
const visible =
  typeof IntersectionObserver === 'undefined'
    ? null
    : new IntersectionObserver((entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            visible!.unobserve(e.target)
            pending.get(e.target)?.()
          }
      })
export function resetAlbum() {
  visible?.disconnect()
}
export function album(parent: HTMLElement, s: State, photos: Snapshot[]) {
  const figure = document.createElement('figure')
  figure.className = 'instant'
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 320
  const caption = document.createElement('figcaption')
  let index = photos.length - 1
  function show() {
    const f = photos[index]
    const title = picture(canvas, s.world.seed, f)
    caption.textContent = title + ' · ' + date(s, f.day).slice(0, -5)
    canvas.setAttribute('aria-label', title + ', ' + date(s, f.day) + ', ' + f.temp + ' °C')
    figure.style.transform = 'rotate(' + (f.day % 2 ? 1.6 : -1.6) + 'deg)'
  }
  figure.append(canvas, caption)
  if (photos.length > 1) {
    const flip = document.createElement('button')
    flip.type = 'button'
    flip.title = 'Previous photograph'
    const label = () => {
      flip.textContent = '‹ ' + (index + 1) + '/' + photos.length
      flip.setAttribute(
        'aria-label',
        'Previous photograph, showing ' + (index + 1) + ' of ' + photos.length,
      )
    }
    label()
    flip.onclick = () => {
      index = (index + photos.length - 1) % photos.length
      show()
      label()
    }
    figure.append(flip)
    flip.addEventListener('click', () =>
      document.querySelector<HTMLButtonElement>('body.reading .reader button')?.click(),
    )
  }
  parent.append(figure)
  if (visible) {
    pending.set(figure, show)
    visible.observe(figure)
  } else show()
}
