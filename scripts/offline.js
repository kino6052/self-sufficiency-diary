import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

// Import-map keys are local to this document. A shared dependency has one URL,
// regardless of how many different modules refer to it.
export function offlineModules(root, read = (file) => readFileSync(file, 'utf8')) {
  const keys = new Map()
  const imports = {}
  function visit(file) {
    if (keys.has(file)) return keys.get(file)
    const key = 'diary-' + keys.size
    keys.set(file, key)
    const source = read(file).replace(
      /from "(\.\.?\/[^"]+\.js)"/g,
      (_, path) => 'from "' + visit(resolve(dirname(file), path)) + '"',
    )
    imports[key] = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
    return key
  }
  const entry = visit(resolve(root))
  return { imports, entry }
}
