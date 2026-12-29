import { barrel } from './barrel.ts'
import { pantry, harvest, potatoes } from './kitchen.ts'
import { pot, well, repair, shelf } from './property.ts'
import { afternoon, exchange, income, sensors } from './life.ts'

export const groups = [
  {title:'Time & money',labs:[afternoon,exchange,income]},
  {title:'Kitchen & garden',labs:[pantry,pot,potatoes,harvest]},
  {title:'House & tools',labs:[well,barrel,shelf,repair,sensors]}
]
export const labs=groups.flatMap(group=>group.labs)
