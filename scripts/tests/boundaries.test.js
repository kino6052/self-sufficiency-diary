import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve, dirname, sep } from 'node:path'
import ts from 'typescript'

test('game and shared imports never pull in an experiment, including type-only imports', () => {
  for (const [folder, allowed] of [
    ['game', ['game', 'shared', 'scripts']],
    ['shared', ['shared']],
  ]) {
    for (const file of readdirSync(folder, { recursive: true }).filter((f) => /\.[jt]s$/.test(f))) {
      const path = resolve(folder, file)
      for (const ref of ts.preProcessFile(readFileSync(path, 'utf8'), true, true).importedFiles) {
        if (!ref.fileName.startsWith('.')) continue
        const dep = resolve(dirname(path), ref.fileName)
        assert.ok(
          allowed.some((root) => dep.startsWith(resolve(root) + sep)),
          path + ' imports ' + ref.fileName,
        )
      }
    }
  }
})

test('the game has one source entry and builds independently by default', () => {
  const config = JSON.parse(readFileSync('game/tsconfig.json', 'utf8'))
  assert.deepEqual(config.files, ['src/main.ts'])
  assert.deepEqual(
    readdirSync('game/src').filter((name) => name.endsWith('.ts')),
    ['main.ts'],
  )
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  assert.equal(pkg.scripts.build, 'npm run build:game')
})
