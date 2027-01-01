import { readFileSync, readdirSync } from 'node:fs'

const folder = new URL('../game/plan/', import.meta.url)

// Markdown owns both the instructions and completion state. Never write a cursor to disk.
export function parsePlan(file, markdown) {
  const [heading, ...slices] = markdown.replaceAll('\r\n', '\n').trim().split(/^## /m)
  if (!heading.startsWith('# ' + file.slice(0, 2) + ' ') || !slices.length)
    throw Error(file + ' needs a stage heading and at least one slice')
  const seen = new Set()
  return slices.map((section) => {
    const text = section.trim()
    const title = text.split('\n')[0]
    const id = title.split(' ')[0]
    if (!/^\d\d\.\d+$/.test(id) || !id.startsWith(file.slice(0, 2) + '.'))
      throw Error(file + ' has an invalid slice ID ' + id)
    if (seen.has(id)) throw Error('Duplicate slice ' + id)
    seen.add(id)
    const steps = text.split('\n').filter((line) => /^\s*- \[/.test(line))
    if (!steps.length || steps.some((line) => !/^ {2,}- \[[ x]\] \S/.test(line)))
      throw Error(id + ' needs nested checkbox steps with [ ] or [x]')
    const done = steps.filter((line) => line.trimStart().startsWith('- [x] ')).length
    const total = steps.length
    const proof = text
      .split('\n')
      .at(-1)
      .match(/^Proof (.+)$/)?.[1]
      ?.trim()
    if (!proof || (done === total && /^pending\b/i.test(proof)))
      throw Error(id + ' needs a Proof line with evidence when complete')
    const effort = title.match(/ \[(Medium|High|Extra High)\]$/)?.[1]
    if (Number(file.slice(0, 2)) >= 15 && !effort)
      throw Error(id + ' needs an effort label [Medium], [High] or [Extra High]')
    return { file, id, title, text, total, done, effort }
  })
}

export function readPlan() {
  return readdirSync(folder)
    .filter((name) => /^\d\d-.+\.md$/.test(name))
    .sort()
    .flatMap((name) => parsePlan(name, readFileSync(new URL(name, folder), 'utf8')))
}

export function showPlan(plan, query) {
  if (query === '--list') return plan.map((p) => p.done + '/' + p.total + '  ' + p.title).join('\n')
  if (query === '--effort') {
    const lines = []
    let previous
    for (const p of plan) {
      if (p.done === p.total) continue
      const effort = p.effort ?? 'Earlier work'
      if (effort !== previous) lines.push((previous ? 'Then' : 'Next') + ' · ' + effort)
      previous = effort
      const name = p.effort ? p.title.slice(0, -effort.length - 3) : p.title
      lines.push('  ' + name + ' · ' + p.done + '/' + p.total)
    }
    return lines.length ? lines.join('\n') : showPlan(plan)
  }
  const next = query ? plan.find((p) => p.id === query) : plan.find((p) => p.done < p.total)
  if (!next) {
    if (query) throw Error('Unknown slice. Use --list to see the IDs.')
    return 'Checklist complete. See the final release evidence in game/plan/.'
  }
  return [
    'game/plan/' + next.file + ' · ' + next.done + '/' + next.total + ' steps',
    'Use HANDOFF.md for the shared checks. Update the checkboxes and Proof in this file.',
    '',
    next.text,
  ].join('\n')
}

if (import.meta.main) console.log(showPlan(readPlan(), process.argv[2]))
