import { places, routes, view, type Place, type State } from './model.ts'
const points: Record<Place, [number, number]> = {
  house: [164, 268],
  well: [65, 167],
  shed: [310, 102],
  kitchen: [310, 212],
  orchard: [201, 51],
  meadow: [65, 55],
}
const tree =
  '<path fill="#aeb98c" d="M-13 3Q-24-7-13-14Q-14-26 0-23Q12-26 13-14Q23-10 13 3Q7 10-1 6Q-7 11-13 3Z"/><path d="M0 14V-13m0 11-9-6M0 1l8-8"/>'
const icons: Record<Place, string> = {
  house:
    '<path fill="#f4deb7" d="M-22-9h44v25h-44z"/><path fill="#bc7554" d="M-28-8 0-29 28-8Z"/><path d="M-17-21v-7h6v4M-5 16V1H5v15M-17-2h7v8h-7zM10-2h7v8h-7z"/>',
  shed: '<path fill="#d2ae7c" d="M-19-8h38v24h-38z"/><path d="M-24-8 0-22 24-8ZM-10 16V-4h20v20M-9-3 9 15M9-3-9 15"/>',
  orchard:
    '<g transform="translate(-17 1) scale(.75)">' +
    tree +
    '</g><g transform="translate(15 1) scale(.82)">' +
    tree +
    '</g>' +
    tree,
  kitchen:
    '<path fill="#c8b387" d="M-29 12l12-25h47L18 12z"/><path d="M-17 7l7-15M-7 7 0-8M3 7l7-15M13 7l7-15"/>',
  meadow:
    '<path fill="#c1c998" d="M-32 10Q-35-9-12-7Q0-24 22-10Q41 0 30 12Z"/><path d="M-15 6l-4-8m4 8 4-6M3 3-1-9M3 3l5-10m11 14 4-6"/>',
  well: '<path fill="#d4c5a4" d="M-17 0v11q17 11 34 0V0Z"/><ellipse cy="0" rx="17" ry="6" fill="#80a4a2"/><path d="M-13 0v-18h26V0M0-18V0"/><path fill="#bb7257" d="M-20-17 0-27 20-17Z"/>',
}
export function sketch(s: State, walks: Place[]) {
  const { seen } = view(s)
  const tracks = s.visited
    .flatMap((a) =>
      routes[a]
        .filter((b) => !s.visited.includes(b) || a < b)
        .map((b) => '<path d="M' + points[a].join(' ') + ' L' + points[b].join(' ') + '"/>'),
    )
    .join('')
  const items = seen
    .map((id) => {
      const [x, y] = points[id]
      const here = id === s.at,
        marked = s.pin === id
      const reach = walks.includes(id)
      const w = places[id].length * 7 + 17
      return `<g transform="translate(${x} ${y})" ${reach ? 'data-place="' + id + '" role="button" tabindex="0" aria-label="Walk to ' + places[id] + '"' : ''}>
 <circle r="31" fill="#f1efdc" stroke="${here ? '#ad5339' : 'none'}" stroke-width="2"/>
 <g fill="none" stroke="#594f37" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="${s.visited.includes(id) ? 1 : 0.55}">${icons[id]}</g>
 ${marked ? '<path d="M23 7v-37l17 7-17 6" stroke="#79422d" stroke-width="2" fill="#c67449"/>' : ''}
 <rect class="plate" x="${-w / 2}" y="19" width="${w}" height="22" rx="4" fill="${here ? '#80452d' : reach ? '#e2e6c9' : '#f1efdc'}"/>
 <text y="34" text-anchor="middle" font-size="13" fill="${here ? 'white' : '#304538'}">${places[id]}</text>
 </g>`
    })
    .join('')
  return `<svg viewBox="0 0 380 326" role="group" aria-label="Property sketch. You are at the ${places[s.at]}." font-family="system-ui">
 <defs><pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r=".75" fill="#d2cdb6"/></pattern></defs>
 <rect width="380" height="326" fill="url(#dots)"/>
 <path d="M10 10H370V316H10Z" stroke="#ccc3a8" fill="none"/>
 <path d="M35 270v26m-7-13 7-13 7 13" stroke="#625739" fill="none"/><text x="30" y="264" font-size="13" fill="#625739">N</text>
 <g stroke="#9c8a65" stroke-width="3" stroke-dasharray="5 4" fill="none">${tracks}</g>
 ${items}
 <text x="350" y="301" text-anchor="end" font-family="Georgia" font-style="italic" font-size="13" fill="#73684a">Sketch · not to scale</text></svg>`
}
