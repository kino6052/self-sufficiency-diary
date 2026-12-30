// The clock controls reading pace only. Every page is a saved simulation turn.
export function reader(advance: () => void) {
  const bar = document.createElement('nav')
  bar.className = 'reader'
  bar.setAttribute('aria-label', 'Diary playback')
  document.querySelector('main')!.after(bar)
  function control(label: string, fn: () => void) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.onclick = fn
    bar.append(b)
    return b
  }
  let playing = false,
    timer = 0,
    words = 0
  const toggle = control('Read on', () => set(!playing))
  const next = control('Next page →', () => {
    if (!document.body.hasAttribute('data-writing')) advance()
  })
  const pace = document.createElement('select')
  pace.setAttribute('aria-label', 'Reading speed')
  for (const [name, rate] of [
    ['Slow', '0.6'],
    ['1×', '1'],
    ['2×', '2'],
    ['4×', '4'],
  ])
    pace.add(new Option(name, rate))
  pace.value = '1'
  pace.onchange = schedule
  bar.append(pace)
  function schedule() {
    clearTimeout(timer)
    if (!playing || document.hidden) return
    const delay = Math.max(3300, (2100 + words * 310) / Number(pace.value))
    timer = window.setTimeout(() => {
      if (!playing || document.hidden) return
      if (document.body.hasAttribute('data-writing')) schedule()
      else advance()
    }, delay)
  }
  function set(active: boolean) {
    playing = active
    document.body.classList.toggle('reading', active)
    toggle.textContent = active ? 'Ⅱ Pause & take over' : '▶ Read on'
    toggle.setAttribute('aria-pressed', String(active))
    schedule()
  }
  function pause() {
    if (playing) set(false)
  }
  document.addEventListener('visibilitychange', schedule)
  document.addEventListener(
    'wheel',
    (e) => {
      if (e.deltaY < 0) pause()
    },
    { passive: true },
  )
  document.addEventListener('touchmove', pause, { passive: true })
  document.addEventListener('keydown', (e) => {
    if (['PageUp', 'Home', 'ArrowUp'].includes(e.key)) pause()
  })
  document.querySelector('main')!.addEventListener('click', (e) => {
    if (e.target instanceof Element && e.target.closest('summary,.earlier')) pause()
  })
  return {
    set,
    pause,
    render(text: string, debug: boolean) {
      bar.hidden = debug
      words = text.split(/\s+/).length
      next.disabled = false
      schedule()
    },
  }
}
