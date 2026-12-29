import { household } from '../scripts/page.js'
import { prepareOutput } from '../scripts/output.js'
import { writeFileSync } from 'node:fs'
import { resolve, relative } from 'node:path'
import config from './tsconfig.json' with { type: 'json' }

const source = resolve('game', config.files[0])
const compiled = resolve(
  'game',
  config.compilerOptions.outDir,
  relative('.', source).replace(/\.ts$/, '.js'),
)
prepareOutput('dist')
writeFileSync('dist/index.html', household(compiled, 'on-the-land'))
