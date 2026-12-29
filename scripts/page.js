import { offlineModules } from './offline.js'
import { readFileSync } from 'node:fs'
const font = readFileSync('shared/assets/caveat/Caveat.ttf').toString('base64')
const license = readFileSync('shared/assets/caveat/OFL.txt', 'utf8')
export const handwriting = `/* ${license} */
@font-face{font-family:Caveat;src:url(data:font/ttf;base64,${font}) format("truetype");font-weight:400 700;font-style:normal;font-display:swap}`
export const paper = readFileSync('shared/notebook.css', 'utf8')
export function notebook(html, page) {
  return html
    .replace('<html lang="en">', '<html lang="en" data-sheet="' + page + '">')
    .replace('</style>', () => '</style>\n<style id="paper">' + handwriting + paper + '</style>')
}

export function household(file, page) {
  const bundle = offlineModules(file)
  return notebook(readFileSync('game/template.html', 'utf8'), 'household')
    .replace('STUDY_GAME', page)
    .replace(
      '<!-- modules -->',
      () => '<script type="importmap">' + JSON.stringify({ imports: bundle.imports }) + '</script>',
    )
    .replace('/* app */', () => 'import "' + bundle.entry + '"')
}
