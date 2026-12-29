import { existsSync, mkdirSync, mkdtempSync, renameSync } from 'node:fs'
import { join } from 'node:path'

// Earlier releases used index.html for the receipt exercise. Preserve the
// complete old build before assigning that path to the household.
export function prepareOutput(folder) {
  if (
    ['home/ui.js', 'on-the-land.html', 'guide.html'].every((file) => existsSync(join('dist', file)))
  ) {
    mkdirSync('.build', { recursive: true })
    const backup = mkdtempSync('.build/previous-')
    renameSync('dist', join(backup, 'dist'))
    console.log('Previous offline files preserved in ' + backup + '/dist')
  }
  mkdirSync(folder, { recursive: true })
}
