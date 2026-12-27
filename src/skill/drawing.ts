import { courses, type State } from './model.ts'

export function sketch(s: State) {
  const { width, depth } = courses[s.course]
  const scale = 200 / width
  const a = 90 + s.left * scale,
    b = 290 + s.right * scale
  const pegs: [
    [number, number, string],
    [number, number, string],
    [number, number, string],
    [number, number, string],
  ] = [
    [a, 45, 'A'],
    [b, 45, 'B'],
    [290, 195, 'C'],
    [90, 195, 'D'],
  ]
  return `<svg viewBox="0 0 380 246" role="img" aria-label="Fixed front pegs D and C. Rear pegs A and B slide along a parallel line. ${s.diagonals ? 'Dashed diagonals connect D to B and C to A.' : ''}">
 <defs><pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="0.8" fill="#d5cdb8"/></pattern></defs>
 <path fill="url(#dots)" d="M0 0h380v246H0z"/>
 <g stroke="#928969" stroke-width="1" fill="none">
 <path stroke-dasharray="3 3" d="M12 45H368 M12 195H368"/>
 <path d="M26 45V195m-5-145 5-5 5 5m-10 140 5 5 5-5"/>
 </g>
 <path d="M${a} 45H${b}L290 195H90Z" fill="#dfe3c790" stroke="#4c613f" stroke-width="2.3" stroke-linejoin="round"/>
 ${s.diagonals ? '<path d="M90 195L' + b + ' 45 M290 195L' + a + ' 45" fill="none" stroke="#a64f33" stroke-width="2" stroke-dasharray="6 4"/>' : ''}
 <g font-family="system-ui" font-size="14" text-anchor="middle" fill="#58472f">
 <text transform="translate(18 120) rotate(-90)">${depth} cm</text>
 <text x="190" y="228">Front · ${width} cm</text>
 <text x="190" y="21">${s.widths ? 'Rear · ' + (width + s.right - s.left) + ' cm' : 'Rear'}</text>
 ${pegs.map(([x, y, name]) => '<g transform="translate(' + x + ' ' + y + ')"><circle r="8" fill="#f2cb97" stroke="#674d31" stroke-width="2"/><path d="M-4 0h8M0 -4v8" stroke="#785637"/><text y="' + (y === 45 ? -14 : 26) + '" font-weight="600">' + name + '</text></g>').join('')}
 </g></svg>`
}
