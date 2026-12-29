import { household, notebook, handwriting, paper } from '../scripts/page.js'
import { prepareOutput } from '../scripts/output.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

// Embed the compiled local module graph so file:// needs no server.
function inline(file) {
  return readFileSync(file, 'utf8').replace(/from "(\.\.?\/[^"]+\.js)"/g, (_, path) => {
    const source = inline(resolve(dirname(file), path))
    return 'from "data:text/javascript;base64,' + Buffer.from(source).toString('base64') + '"'
  })
}
const compiled = '.build/sandboxes/sandboxes/src/'
const output = 'dist/sandboxes/pages/'
prepareOutput(output)
writeFileSync(
  output + 'experiments.html',
  household(compiled + 'experiments/main.js', 'experiments'),
)
for (const [page, entry] of [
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
  const template = ['study/ui', 'garden/ui', 'world/ui'].includes(entry) ? 'study' : page
  const html = readFileSync('sandboxes/templates/' + template + '.template.html', 'utf8')
  writeFileSync(
    output + page + '.html',
    notebook(html, page)
      .replace('STUDY_GAME', page)
      .replace('/* app */', () => inline(compiled + entry + '.js')),
  )
}
// Bundle practice documents, never the learner's reference PDF.
const { games } = await import('../shared/guide/content.ts')
const { validate } = await import('./src/guide/model.ts')
validate()
const practice = Object.fromEntries(
  ['experiments', ...Object.keys(games)].map((name) => [
    name,
    readFileSync(output + name + '.html', 'utf8').replace(
      handwriting + paper,
      '/* shared paper */',
    ),
  ]),
)
const guide = notebook(readFileSync('sandboxes/templates/guide.template.html', 'utf8'), 'guide')
  .replace('/* app */', () => inline(compiled + 'guide/ui.js'))
  .replace('/* games */', () => JSON.stringify(practice).replaceAll('<', '\\u003c'))
writeFileSync('dist/sandboxes/index.html', guide)
