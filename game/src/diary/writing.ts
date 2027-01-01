// Keep every word in its final position so the lines never reflow while writing.
export function writeEntry(article: Element) {
  const controls = document.querySelectorAll<HTMLElement>('header, main > :not(.entries)')
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // There is no typing to finish, but the click that opened this page must not
    // be followed by a second click on the freshly drawn controls.
    controls.forEach((el) => (el.inert = true))
    document.body.dataset.writing = ''
    window.setTimeout(() => {
      controls.forEach((el) => (el.inert = false))
      delete document.body.dataset.writing
    }, 300)
    return
  }
  const paragraph = article.querySelector('p')!
  const text = paragraph.lastChild as Text
  const words = text.data.match(/\S+\s*/gu)
  if (!words?.length) return
  // Bound the wait even for a long personal note.
  const stride = Math.ceil(words.length / 48)
  const parts: HTMLSpanElement[] = []
  for (let i = 0; i < words.length; i += stride) {
    const span = document.createElement('span')
    span.textContent = words.slice(i, i + stride).join('')
    parts.push(span)
  }
  text.replaceWith(...parts)
  controls.forEach((el) => (el.inert = true))
  document.body.dataset.writing = ''
  const delay = Math.min(95, 2100 / parts.length)
  const ink = [...parts, ...article.querySelectorAll('small')]
  ink.forEach((el, i) =>
    el.animate([{ opacity: 0 }, { opacity: 1 }], {
      delay: i * delay,
      duration: 155,
      fill: 'backwards',
      easing: 'ease-out',
    }),
  )
  const timer = window.setTimeout(finish, (ink.length - 1) * delay + 275)
  function skip(event: KeyboardEvent) {
    if (!['Escape', 'Enter', ' '].includes(event.key)) return
    event.preventDefault()
    finish()
  }
  function finish() {
    clearTimeout(timer)
    document.removeEventListener('click', finish, true)
    document.removeEventListener('keydown', skip)
    parts[0].replaceWith(text)
    for (const part of parts.slice(1)) part.remove()
    for (const cost of article.querySelectorAll('small'))
      cost.getAnimations().forEach((a) => a.cancel())
    controls.forEach((el) => (el.inert = false))
    delete document.body.dataset.writing
  }
  // Do not treat the action click that opened this entry as a skip.
  document.addEventListener('click', finish, { capture: true })
  document.addEventListener('keydown', skip)
}
