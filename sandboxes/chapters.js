import { writeFileSync } from 'node:fs'
import { fieldStudies } from '../shared/guide/studies.ts'
import { chapters, games } from '../shared/guide/content.ts'
import { lesson, studyOrder, validate } from './src/guide/model.ts'

validate()
const lines = [
  '# Chapter map',
  '',
  'Each exercise accompanies the 2019 edition of *The Self-Sufficient Backyard*. The last item in each section is a proposal for future development.',
  '',
]
for (const s of fieldStudies) {
  const prior = studyOrder(s.id).map((id) => lesson(id).title)
  lines.push(
    '## ' + s.chapter + '. ' + chapters[s.chapter - 1][1],
    '',
    '**' + s.skill + '** · pp. ' + s.pages.join(', ') + ' · `#' + s.id + '`',
    '',
    s.title,
    '',
    '- **Assumption to test** — ' + s.assumption,
    '- **Preparation** — ' + (prior.join(' → ') || 'No prior lesson required.'),
    '- **Current practice in ' + games[s.game] + '** — ' + s.practice,
    '- **Proposed simulation** — ' + s.future,
    '',
  )
}
writeFileSync(new URL('./CHAPTERS.md', import.meta.url), lines.join('\n'))
