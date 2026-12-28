import { observe, type Plant } from './model.ts'

export function drawing(p: Plant) {
  const pairs = 2 + Number(p.growth >= 15) + Number(p.growth >= 36) + Number(p.growth >= 60)
  const top = 168 - 24 * pairs
  const color =
    p.health === 0 ? '#96754b' : p.food < 14 ? '#b6ba69' : p.health < 55 ? '#a38b52' : '#829e64'
  let leaves = ''
  for (let i = 0; i < pairs; i++)
    for (const side of [-1, 1]) {
      const angle = (p.health === 0 ? 65 : p.stress ? 30 : -23) + i * 3 + side * 5
      const size = 1.15 - i * 0.12 + side * (i % 2 ? 0.07 : -0.035)
      leaves +=
        '<g transform="translate(' +
        (124 + i * 2) +
        ' ' +
        (162 - i * 24) +
        ') scale(' +
        side * size +
        ' ' +
        size +
        ') rotate(' +
        angle +
        ')">' +
        '<path d="M0 0 Q13 -8 22 -5 M18 -5 Q31 -24 54 -19 L58 -17 Q65 -19 78 -12 Q58 -6 52 -1 Q37 5 18 -5" fill="' +
        color +
        '"/>' +
        '<path d="M18 -5 Q44 -11 72 -12 M37 -8l9 -10 M49 -10l8 6 M29 -6l9 5 M46 -10l8 -6 M55 -11l6 -4 M30 -7l6 -7 M40 -9l9 7 M56 -11l6 3" stroke-width="1"/></g>'
    }
  return `<svg viewBox="0 ${Math.max(0, top - 89)} 250 ${300 - Math.max(0, top - 89)}" role="img" aria-label="${observe(p)}" stroke="#394537" stroke-width="2" stroke-linecap="round" fill="none">
    <defs>
      <filter id="ink" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency=".065" numOctaves="3" seed="17" result="grain"/>
        <feDisplacementMap in="SourceGraphic" in2="grain" scale="4" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <pattern id="shading" patternUnits="userSpaceOnUse" width="8" height="16">
        <path d="M1 17l6 -18M4 15l3 -8" stroke="#875e42" stroke-width="1.3"/>
      </pattern>
    </defs>
    <g filter="url(#ink)">
    <path d="M40 271l161 -4 -117 10 89 -1M22 275l53 -1m67 8 37 -3m-120 3 34 -2" stroke="#866e51" opacity=".64"/>
    <path fill="#e1ad81" fill-opacity=".73" d="M65 194L81 264Q122 278 167 265L185 196Z"/>
    <path fill="url(#shading)" stroke="none" d="M68 208L82 263Q95 271 123 270L104 209Z"/>
    <path d="M75 220q52 14 99 0M82 259q42 15 87 0M82 265l-13 -52M171 263l8 -40M129 268l22 -2" stroke="#84513c"/>
    <path fill="#f0c19b" d="M57 192L59 211Q125 231 191 211L193 192Z"/>
    <path d="M62 198l2 12m3-11 3 13m3-12 4 14m3-11 4 13m2-10 4 10m4-9 3 9m5-8 2 8" stroke-width="1.3"/>
    <ellipse cx="125" cy="192" rx="68" ry="12" fill="#f4d9ad"/>
    <ellipse cx="125" cy="193" rx="60" ry="8" fill="${p.surface > 35 ? '#554436' : '#a48a67'}"/>
    <path d="M90 195l7 -2m41 4 4 -1m12 -4 5 1m-53 4 3 -1" stroke="#dbc19b"/>
    <path d="M125 194Q120 150 133 ${top}" stroke-width="4"/>
    ${leaves}</g></svg>`
}
