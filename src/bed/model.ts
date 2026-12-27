export const sites = {
  yard: { name: 'Back yard', length: 1200, width: 600, stock: 1800, soil: 80 },
  path: { name: 'Beside the path', length: 1120, width: 550, stock: 1800, soil: 80 },
  shed: { name: 'Salvaged timber', length: 1200, width: 600, stock: 1750, soil: 65 },
}
export type Site = keyof typeof sites
export type Frame = `${number}x${number}`
export type Action =
  | 'measure'
  | 'joint'
  | 'kerf'
  | 'plan'
  | 'board'
  | 'soil'
  | 'undoJoints'
  | 'fill'
  | 'stop'
  | `cut:${number}:${number}`
  | `try:${Frame}`
  | `join:${Frame}`
export type State = {
  site: Site
  pieces: number[]
  sawdust: number
  minutes: number
  money: number
  soil: number
  path: Action[]
  log: string[]
  joined?: Frame
  preview?: Frame
  finished?: 'fill' | 'stop'
}
export function begin(site: Site): State {
  const data = sites[site]
  return {
    site,
    pieces: [data.stock, data.stock],
    sawdust: 0,
    minutes: 0,
    money: 36,
    soil: data.soil,
    path: [],
    log: [],
  }
}
const thickness = 25
export function dimensions(frame: Frame) {
  const [length, end] = frame.split('x').map(Number)
  return { length, end, width: end + 2 * thickness, inside: length - 2 * thickness }
}
export function volume(frame: Frame) {
  const { inside, end } = dimensions(frame)
  return Math.ceil((inside * end * 150) / 1e6)
}
export function fit(s: State, frame: Frame) {
  const d = dimensions(frame),
    site = sites[s.site]
  return d.length <= site.length && d.width <= site.width
}
export function frames(s: State) {
  const pairs = [...new Set(s.pieces)].filter((x) => s.pieces.filter((p) => p === x).length >= 2)
  const out: Frame[] = []
  for (const l of pairs)
    for (const e of pairs) if (l >= 1000 && e >= 450 && e <= 600) out.push(`${l}x${e}`)
  return out
}
export function ending(s: State) {
  if (s.finished === 'stop')
    return 'I left the boards for another day. I can try an unframed patch first.'
  if (s.finished === 'fill' && s.joined) {
    const d = dimensions(s.joined)
    return (
      'I levelled the last handful. I have ' +
      ((d.inside * d.end) / 1e6).toFixed(3) +
      ' m² to plant. The bed took ' +
      volume(s.joined) +
      ' L of soil.'
    )
  }
}
export function choices(s: State): Action[] {
  if (s.finished) return []
  const actions: Action[] = []
  for (const id of ['measure', 'joint', 'kerf', 'plan'] as const)
    if (!s.path.includes(id)) actions.push(id)
  if (s.joined) {
    actions.push('undoJoints')
    if (fit(s, s.joined) && s.soil >= volume(s.joined)) actions.push('fill')
  } else {
    const lengths = [1200, 1100, 1000, 600]
    if (s.path.includes('joint')) lengths.push(550, 500, 450)
    s.pieces.forEach((piece, i) => {
      for (const length of lengths) if (piece >= length + 3) actions.push(`cut:${i}:${length}`)
    })
    for (const f of frames(s)) {
      if (s.preview !== f) actions.push(`try:${f}`)
      actions.push(`join:${f}`)
    }
    if (s.money >= 24) actions.push('board')
  }
  if (s.money >= 12) actions.push('soil')
  actions.push('stop')
  return actions
}
export function act(s: State, id: Action): State {
  if (!choices(s).includes(id)) throw Error('Unavailable action: ' + id)
  const n: State = { ...s, path: [...s.path, id], pieces: [...s.pieces] }
  const site = sites[s.site]
  function write(time: number, text: string) {
    n.minutes += time
    n.log = [...s.log, text]
    return n
  }
  switch (id) {
    case 'measure':
      return write(
        10,
        'I marked out the clear ground. The whole frame must fit inside ' +
          site.length +
          ' × ' +
          site.width +
          ' mm.',
      )
    case 'joint':
      return write(
        10,
        'The ends sit between the long rails. Each rail is 25 mm thick. For 600 mm outside I need 550 mm ends. I added shorter marks to my cutting list.',
      )
    case 'kerf':
      return write(
        5,
        'I measured two halves of a scrap. Every cut costs 3 mm. A 1,200 and a 600 cannot both come out of a 1,800 mm board.',
      )
    case 'plan':
      return write(
        10,
        'I need two equal rails and two equal ends. At 150 mm fill depth I multiply the inside length, inside width and depth in mm and divide by a million for litres.',
      )
    case 'soil':
      n.money -= 12
      n.soil += 25
      return write(25, 'I carried home another 25 L of soil for 12 zł.')
    case 'board':
      n.money -= 24
      n.pieces.push(1800)
      return write(35, 'I bought one 1,800 mm board for 24 zł. I have ' + n.money + ' zł left.')
    case 'undoJoints':
      n.joined = undefined
      n.preview = undefined
      return write(
        25,
        'I took the frame apart. I recovered the pieces, but I can’t put the missing wood back.',
      )
    case 'fill':
      n.soil -= volume(s.joined!)
      n.finished = 'fill'
      return write(30, 'The frame is in position and the soil is in.')
    case 'stop':
      n.finished = 'stop'
      return write(0, 'I put the tools away.')
  }
  const [kind, a, b] = id.split(':')
  if (kind === 'cut') {
    const i = Number(a),
      length = Number(b),
      rest = s.pieces[i] - length - 3
    n.pieces[i] = length
    if (rest) n.pieces.push(rest)
    n.sawdust += 3
    n.preview = undefined
    return write(
      8,
      'Piece ' +
        (i + 1) +
        ' became ' +
        length +
        ' mm. ' +
        rest +
        ' mm left over. The blade took 3 mm.',
    )
  }
  const frame = a as Frame
  n.preview = frame
  if (kind === 'join') n.joined = frame
  const d = dimensions(frame)
  return write(
    n.joined ? 30 : 10,
    (n.joined ? 'I fastened the corners. ' : 'I laid the boards out loose. ') +
      d.length +
      ' × ' +
      d.width +
      ' mm outside. ' +
      (fit(s, frame) ? 'It fits.' : 'It crosses the boundary. I’ll need a smaller frame.'),
  )
}
export function run(site: Site, path: Action[]) {
  return path.reduce(act, begin(site))
}

export function unused(s: State) {
  const stock = [...s.pieces]
  if (s.joined) {
    const { length, end } = dimensions(s.joined)
    for (const size of [length, length, end, end]) stock.splice(stock.indexOf(size), 1)
  }
  return stock
}
