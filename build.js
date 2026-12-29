import { offlineModules } from './offline.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

// Embed the compiled local module graph so file:// needs no server.
function inline(file) {
  return readFileSync(file, 'utf8').replace(/from "(\.\.?\/[^"]+\.js)"/g, (_, path) => {
    const source = inline(resolve(dirname(file), path))
    return 'from "data:text/javascript;base64,' + Buffer.from(source).toString('base64') + '"'
  })
}
const font = readFileSync('assets/caveat/Caveat.ttf').toString('base64')
const license = readFileSync('assets/caveat/OFL.txt', 'utf8')
const handwriting = `/* ${license} */
@font-face{font-family:Caveat;src:url(data:font/ttf;base64,${font}) format("truetype");font-weight:400 700;font-style:normal;font-display:swap}`
const paper = readFileSync('src/notebook.css', 'utf8')
function notebook(html, page) {
  return html
    .replace('<html lang="en">', '<html lang="en" data-sheet="' + page + '">')
    .replace('</style>', () => '</style>\n<style id="paper">' + handwriting + paper + '</style>')
}
for (const [page, entry] of [
  ['on-the-land', 'home/ui'],
  ['experiments', 'home/ui'],
  ['index', 'ui'],
  ['sandboxes', 'sandboxes'],
  ['grow', 'grow/ui'],
  ['pump', 'pump/ui'],
  ['bed', 'bed/ui'],
  ['day', 'day/ui'],
  ['skill', 'skill/ui'],
  ['land', 'land/ui'],
  ['money', 'money/ui'],
  ['food', 'food/ui'],
  ['winter', 'winter/ui'],
  ['community', 'community/ui'],
  ['ai', 'ai/ui'],
  ['assistant', 'study/ui'],
  ['dependencies', 'study/ui'],
  ['archive', 'study/ui'],
  ['season', 'study/ui'],
  ['month', 'study/ui'],
  ['project', 'study/ui'],
  ['pace', 'study/ui'],
  ['alone', 'study/ui'],
  ['annual', 'study/ui'],
  ['learn', 'study/ui'],
  ['practice', 'study/ui'],
  ['automate', 'study/ui'],
  ['soil', 'garden/ui'],
  ['calendar', 'garden/ui'],
  ['failure', 'garden/ui'],
  ['seeds', 'garden/ui'],
  ...['compost', 'orchard', 'access', 'glass', 'aqua', 'rota', 'bees', 'kitchen', 'pantry'].map(
    (id) => [id, 'world/ui'],
  ),
]) {
  const template = readFileSync(
    (entry === 'home/ui'
      ? 'household'
      : ['study/ui', 'garden/ui', 'world/ui'].includes(entry)
        ? 'study'
        : page) + '.template.html',
    'utf8',
  )
  const file = 'dist/' + entry + '.js'
  const bundle = entry === 'home/ui' ? offlineModules(file) : null
  writeFileSync(
    'dist/' + page + '.html',
    notebook(template, entry === 'home/ui' ? 'household' : page)
      .replace('STUDY_GAME', page)
      .replace('<!-- modules -->', () =>
        bundle
          ? '<script type="importmap">' + JSON.stringify({ imports: bundle.imports }) + '</script>'
          : '',
      )
      .replace('/* app */', () => (bundle ? 'import "' + bundle.entry + '"' : inline(file))),
  )
}

// Bundle practice documents, never the learner's reference PDF.
const { games } = await import('./src/guide/content.ts')
const { validate } = await import('./src/guide/model.ts')
validate()
const practice = Object.fromEntries(
  ['experiments', ...Object.keys(games)].map((name) => [
    name,
    readFileSync('dist/' + name + '.html', 'utf8').replace(
      handwriting + paper,
      '/* shared paper */',
    ),
  ]),
)
const guide = notebook(readFileSync('guide.template.html', 'utf8'), 'guide')
  .replace('/* app */', () => inline('dist/guide/ui.js'))
  .replace('/* games */', () => JSON.stringify(practice).replaceAll('<', '\\u003c'))
writeFileSync('dist/guide.html', guide)
