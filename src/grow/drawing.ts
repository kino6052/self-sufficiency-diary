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
      const size = 1.15 - i * 0.12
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
        '<path d="M0 0 Q15 -7 22 -5 M18 -5 Q42 -34 76 -12 Q52 12 18 -5" fill="' +
        color +
        '"/>' +
        '<path d="M18 -5 Q44 -10 72 -12 M37 -8l9 -10 M49 -10l8 6 M29 -6l9 5" stroke-width="1"/></g>'
    }
  return `<svg viewBox="0 0 250 300" role="img" aria-label="${observe(p)}" stroke="#43573f" stroke-width="1.6" stroke-linecap="round" fill="none">
    <ellipse cx="128" cy="270" rx="92" ry="10" fill="#d9d5be" stroke="none"/>
    <path fill="#cd8661" d="M66 195L82 264Q125 281 168 264L184 195Z"/>
    <path fill="#ae6749" stroke="none" d="M68 208L82 263Q95 271 117 270L108 209Z"/>
    <path d="M75 220q52 14 99 0M82 259q42 15 87 0M83 231l4 20m3-15 3 19m4-17 2 12" stroke="#84513c"/>
    <path fill="#df9a71" d="M57 192L59 211Q125 231 191 211L193 192Z"/>
    <ellipse cx="125" cy="192" rx="68" ry="12" fill="#e8ae84"/>
    <ellipse cx="125" cy="193" rx="60" ry="8" fill="${p.surface > 35 ? '#554436' : '#a48a67'}"/>
    <path d="M90 195l7 -2m41 4 4 -1m12 -4 5 1m-53 4 3 -1" stroke="#dbc19b"/>
    <path d="M125 194Q120 150 133 ${top}" stroke-width="4"/>
    ${leaves}</svg>`
}
