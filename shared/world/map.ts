import type { World, Tile } from './generate.ts'

export function landscape(w: World) {
  const canvas = document.createElement('canvas')
  const scale = 28
  canvas.width = w.map[0].length * scale
  canvas.height = w.map.length * scale
  canvas.setAttribute('role', 'img')
  canvas.setAttribute(
    'aria-label',
    'Map of ' + w.settings.village + ' with the road crossing the ' + w.settings.river,
  )
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  const colors: Record<Tile, string> = {
    water: '#7ca9ad',
    bridge: '#ac8054',
    meadow: '#d6dbaa',
    low: '#aec59a',
    forest: '#a1b578',
    road: '#e4c58c',
    track: '#d6dbaa',
  }
  const rect = (x: number, y: number, width: number, height: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, width, height)
  }
  const triangle = (x: number, y: number, r: number, h: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(x - r, y)
    ctx.lineTo(x, y - h)
    ctx.lineTo(x + r, y)
    ctx.fill()
  }
  w.map.forEach((row, y) =>
    row.forEach((t, x) => {
      rect(x, y, 1, 1, colors[t])
      if (t === 'track') rect(x + 0.3, y, 0.4, 1, '#e4c58c')
      else if (t === 'forest') {
        for (const [a, b] of [
          [0.3, 0.62],
          [0.74, 0.95],
        ]) {
          rect(x + a - 0.045, y + b - 0.1, 0.09, 0.13, '#72583e')
          triangle(x + a, y + b - 0.1, 0.24, 0.52, '#446b45')
          triangle(x + a, y + b - 0.29, 0.18, 0.39, '#60804f')
        }
      } else if (t === 'bridge') {
        for (let i = 0; i < 4; i++) rect(x + 0.25 * i, y, 0.05, 1, '#73553d')
      } else if (t === 'road') rect(x, y + 0.44, 1, 0.09, '#c09862')
      else if (t === 'water') {
        rect(x + 0.17, y + 0.29, 0.49, 0.05, '#bed9cd')
        rect(x + 0.5, y + 0.76, 0.28, 0.04, '#bed9cd')
      } else if ((x * 11 + y * 5) % 3)
        rect(x + 0.35, y + 0.62, 0.19, 0.07, t === 'low' ? '#72996b' : '#b5bd80')
    }),
  )
  const points = Object.entries(w.places)
  for (const [i, [id, { x, y }]] of points.entries()) {
    rect(x + 0.02, y + 0.21, 0.96, 0.8, '#fff6dd')
    triangle(
      x + 0.5,
      y + 0.4,
      0.5,
      0.4,
      id === 'house' ? '#a1492b' : id === 'glass' ? '#4b8191' : '#647146',
    )
    ctx.fillStyle = '#303f2f'
    ctx.font = 'bold .68px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(String(i + 1), x + 0.5, y + 0.94)
  }
  return canvas
}
