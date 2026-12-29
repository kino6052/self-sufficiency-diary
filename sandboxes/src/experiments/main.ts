import { mount } from '../../../game/src/diary/mount.ts'
import { begin, scenarios, outcome } from './scenarios.ts'
mount({ extension: { begin, scenarios, outcome } })
