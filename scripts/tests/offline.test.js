import { test } from 'node:test'
import assert from 'node:assert/strict'
import { offlineModules } from '../offline.js'
import { resolve } from 'node:path'
test('the standalone build embeds shared modules once and keeps all imports local', () => {
  const files = new Map([
    [resolve('main.js'), 'import {a} from "./a.js";import {b} from "./sub/b.js";'],
    [resolve('a.js'), 'import {shared} from "./common.js";'],
    [resolve('sub/b.js'), 'import {shared} from "../common.js";'],
    [resolve('common.js'), 'export const shared="Wiosna";'],
  ])
  const { imports, entry } = offlineModules('main.js', (file) => files.get(file))
  assert.equal(Object.keys(imports).length, 4)
  assert.ok(imports[entry])
  for (const data of Object.values(imports)) {
    assert.match(data, /^data:text\/javascript;base64,/)
    const text = Buffer.from(data.split(',')[1], 'base64').toString()
    for (const [, key] of text.matchAll(/from "([^"]+)"/g)) assert.ok(imports[key], key)
  }
})
