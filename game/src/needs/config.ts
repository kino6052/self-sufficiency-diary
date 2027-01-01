import { fields } from './generated.ts'

type Key = keyof typeof fields
export type Config = {
  [K in Key]: (typeof fields)[K][0] extends boolean
    ? boolean
    : (typeof fields)[K][0] extends string
      ? string
      : number
}

const keys = Object.keys(fields) as Key[]
export const defaults = Object.fromEntries(keys.map((k) => [k, fields[k][0]])) as Config
export const labels = Object.fromEntries(keys.map((k) => [k, fields[k][1]])) as Record<Key, string>
export function limits(k: Key): [number, number] {
  const field = fields[k]
  return field.length === 4 ? [field[2], field[3]] : [0, 100000]
}

export function validate(cfg: Config) {
  for (const key of Object.keys(cfg) as Key[]) {
    if (!Object.hasOwn(fields, key)) throw Error('Check ' + key)
    const value = cfg[key]
    const [min, max] = limits(key)
    if (
      typeof defaults[key] !== typeof value ||
      (typeof value === 'number' && (!Number.isInteger(value) || value < min || value > max)) ||
      (typeof value === 'string' && (!value.trim() || value.length > 48))
    )
      throw Error('Check ' + key)
  }
}
