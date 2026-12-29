import { forecast, type State } from './model.ts'

export function chart(s: State) {
  const data = s.balances.concat(forecast(s).map((row) => row.net))
  const max = Math.max(...data, 1),
    min = Math.min(...data, 0)
  const x = (i: number) => 56 + i * 25
  const y = (value: number) => 18 + (120 * (max - value)) / (max - min)
  const point = (v: number, i: number) => x(i) + ',' + y(v)
  const stop = s.balances.length - 1
  return `<svg viewBox="0 0 372 170" role="img" aria-label="Cash minus overdue bills. Opening ${data[0]} zł. Projected end ${data.at(-1)} zł." font-family="system-ui" font-size="12" fill="#655b45">
 <rect x="56" y="18" width="300" height="120" fill="#e7ecdd"/>
 <rect x="56" y="${y(0)}" width="300" height="${138 - y(0)}" fill="#f3ded1"/>
 ${[0, 4, 8, 12].map((i) => `<path d="M${x(i)} 18v120" stroke="#c8c6b4"/><text x="${x(i)}" y="157" text-anchor="middle">${i ? 'W' + i : 'Start'}</text>`).join('')}
 <path d="M56 ${y(0)}h300" stroke="#867c68"/>
 <text x="49" y="21" text-anchor="end">${max}</text>
 <text x="49" y="141" text-anchor="end">${min}</text>
 ${min < 0 && y(0) < 120 && y(0) > 35 ? `<text x="49" y="${y(0) + 4}" text-anchor="end">0</text>` : ''}
 <polyline points="${s.balances.map(point).join(' ')}" stroke="#31583c" stroke-width="2.6" fill="none"/>
 <polyline points="${data.map(point).slice(stop).join(' ')}" stroke="#916039" stroke-dasharray="5 4" stroke-width="2.2" fill="none"/>
 ${data.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${i === stop ? 4 : 2.6}" fill="${i <= stop ? '#31583c' : '#916039'}"><title>Week ${i} · ${v} zł</title></circle>`).join('')}</svg>`
}
