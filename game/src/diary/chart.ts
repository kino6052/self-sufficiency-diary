import { trendNote, type Point } from '../simulation/trends.ts'

type Series = {
  label: string
  ink: string
  values: number[]
  max?: number
  format: (n: number) => string
  bars?: boolean
}
const decimal = (n: number) => String(Math.round(n * 10) / 10)
const short = (date: string) => date.split(' ').slice(0, 2).join(' ')

export function chart(parent: Element, points: Point[]) {
  if (!points.length) return
  const weekly = points[0].from !== points[0].to
  const rows: Series[] = [
    {
      label: 'Home food',
      ink: '#386b43',
      values: points.map((p) => p.food),
      max: 1,
      format: (n) => decimal(n * 100) + '%',
    },
    {
      label: 'Garden',
      ink: '#427184',
      values: points.map((p) => p.minutes),
      bars: true,
      format: (n) => (n < 60 ? n + ' min' : decimal(n / 60) + ' h'),
    },
    ...(points[0].stress === null
      ? []
      : [
          {
            label: 'Avg stress',
            ink: '#a0523b',
            values: points.map((p) => p.stress!),
            max: 5,
            format: (n: number) => decimal(n) + '/5',
          },
        ]),
    {
      label: 'Costs',
      ink: '#86602e',
      values: points.map((p) => p.cost),
      bars: true,
      format: (n) => n + ' zł',
    },
  ]
  const fig = document.createElement('figure')
  fig.className = 'trends'
  const caption = document.createElement('figcaption')
  caption.setAttribute('aria-live', 'polite')
  const insight = document.createElement('div')
  insight.className = 'insight'
  const plot = document.createElement('div')
  plot.className = 'plots'
  fig.append(caption, plot, insight)
  const labels: HTMLElement[] = []
  const count = points.length
  for (const row of rows) {
    const label = document.createElement('div')
    label.style.color = row.ink
    label.textContent = row.label
    const value = document.createElement('strong')
    labels.push(value)
    label.append(value)
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('viewBox', '0 0 ' + count * 32 + ' 44')
    svg.setAttribute('preserveAspectRatio', 'none')
    const max = row.max ?? Math.max(1, ...row.values)
    const coords = row.values.map((n, i) => [16 + i * 32, 39 - (34 * n) / max])
    function stroke(d: string, width: number, ink = row.ink) {
      const path = document.createElementNS(svg.namespaceURI, 'path')
      path.setAttribute('d', d)
      path.setAttribute('fill', 'none')
      path.setAttribute('stroke', ink)
      path.setAttribute('stroke-width', String(width))
      path.setAttribute('stroke-linecap', row.bars ? 'butt' : 'round')
      path.setAttribute('stroke-linejoin', 'round')
      svg.append(path)
    }
    for (const y of [5, 22, 39]) stroke('M0 ' + y + ' h' + count * 32, 0.7, '#c8cec1')
    if (!row.bars) stroke('M' + coords.map((c) => c.join(' ')).join(' L'), 2)
    for (const [x, y] of coords) {
      if (row.bars) {
        if (y < 39) stroke('M' + x + ' 39 V' + y, 9)
      } else stroke('M' + x + ' ' + y + ' h0.01', 5)
    }
    plot.append(label, svg)
  }
  const columns = document.createElement('div')
  columns.className = 'periods'
  plot.append(columns)
  const buttons = points.map((p, i) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    const when = weekly ? short(p.from) + ' – ' + p.to : p.to
    const readout = rows.map((row) => row.label + ' ' + row.format(row.values[i])).join(', ')
    btn.setAttribute('aria-label', when + ', ' + readout)
    btn.title = when + ' · ' + readout
    btn.onclick = () => select(i, when)
    columns.append(btn)
    return btn
  })
  function select(i: number, when: string) {
    buttons.forEach((el, j) => el.setAttribute('aria-pressed', String(i === j)))
    caption.textContent = when
    insight.textContent = trendNote(points[i], points[i - 1])
    rows.forEach((row, j) => (labels[j].textContent = row.format(row.values[i])))
  }
  const hint = document.createElement('div')
  hint.className = 'chart-key'
  hint.textContent =
    short(points[0].from) +
    '  →  ' +
    short(points.at(-1)!.to) +
    '  ·  Select a ' +
    (weekly ? 'week' : 'day')
  const legend = document.createElement('div')
  legend.textContent = 'Food needs met at home · Costs include purchases and bills.'
  fig.append(hint, legend)
  parent.append(fig)
  const last = points.at(-1)!
  select(count - 1, weekly ? short(last.from) + ' – ' + last.to : last.to)
}
