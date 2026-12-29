import { dimensions, fit, sites, volume, type State } from './model.ts'

export function plan(s: State) {
  const site = sites[s.site]
  const measured = s.path.includes('measure') || !!s.preview
  const d = dimensions(s.preview ?? '1200x550')
  const scale = 0.24
  const width = d.width * scale,
    length = d.length * scale
  const ok = !s.preview || fit(s, s.preview)
  const rail = 25 * scale
  const fill = s.finished === 'fill'
  const outline = measured
    ? `<rect width="${site.length * scale}" height="${site.width * scale}" stroke="#904d34" stroke-width="2" stroke-dasharray="5 4" fill="none"/>`
    : ''
  const bed = s.preview
    ? `<g stroke="#745333" fill="#d4a66d" stroke-width="1">
 <rect width="${length}" height="${rail}"/><rect y="${width - rail}" width="${length}" height="${rail}"/>
 <rect y="${rail}" width="${rail}" height="${width - 2 * rail}"/>
 <rect x="${length - rail}" y="${rail}" width="${rail}" height="${width - 2 * rail}"/></g>`
    : `<rect width="${length}" height="${width}" stroke="#405d50" fill="none" stroke-dasharray="8 4"/>`
  const area = s.preview ? d.inside + ' × ' + d.end + ' mm inside' : 'My first sketch'
  return `<svg viewBox="0 0 370 226" role="img" aria-label="${area}, outside ${d.length} by ${d.width} millimetres" font-family="system-ui" font-size="13" fill="#364431">
 <g transform="translate(49 36)">
 <text x="${length / 2}" y="-13" text-anchor="middle">${d.length} mm</text>
 <text transform="translate(-16 ${width / 2}) rotate(-90)" text-anchor="middle">${d.width} mm</text>
 ${fill ? `<rect width="${length}" height="${width}" fill="#77533d"/>` : ''}
 ${bed}${outline}
 <g text-anchor="middle" fill="${fill ? '#fff9df' : '#364431'}">
 <text x="${length / 2}" y="${width / 2 - 5}">${area}</text>
 <text x="${length / 2}" y="${width / 2 + 17}">${s.preview ? (s.path.includes('plan') || s.joined ? volume(s.preview) + ' L to fill' : s.joined ? 'Joined' : 'Loose boards') : 'Two rails · two ends'}</text>
 </g></g>
 <text x="185" y="212" text-anchor="middle" fill="#894426">${measured ? (ok ? 'Site limit ' : 'Outside boundary · limit ') + site.length + ' × ' + site.width + ' mm' : 'Ground still unmeasured'}</text></svg>`
}
