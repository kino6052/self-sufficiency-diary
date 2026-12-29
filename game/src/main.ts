// Start the continuous diary. This is the only entry compiled by game/tsconfig.json.
import { mount } from './diary/mount.ts'
import { writeEntry } from './diary/writing.ts'

mount({ writeEntry })
