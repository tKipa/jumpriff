import {watchMedia} from './media.js'

// A reversible choreography using the original interlocked-ring poses.
// Each full cycle goes from frame 0 to 63 and back, so there is no hard loop seam.
const COUNT = 64
const TAU = Math.PI * 2
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
export function dancePose(scroll, viewportHeight, strength = 1) {
  const phase = Math.max(0, scroll) / Math.max(420, viewportHeight) * TAU / 2.6
  const frame = (COUNT - 1) * (.5 - .5 * Math.cos(phase))
  return {
    frame,
    x: strength * (38 * Math.sin(phase) + 12 * Math.sin(phase * 2)),
    y: strength * (-26 * Math.sin(phase * 2) + 9 * Math.sin(phase)),
    roll: strength * (23 * Math.sin(phase) - 8 * Math.sin(phase * 2)),
    scale: 1 + strength * (.10 * Math.sin(phase) + .035 * Math.sin(phase * 2))
  }
}

export function linkedRings(media, sitePaused) {
  if (!document.querySelector('main') || document.querySelector('.linkedRings')) return
  const layer = document.createElement('div')
  layer.className = 'linkedRings'
  layer.setAttribute('aria-hidden', 'true')
  layer.dataset.renderer = 'baked-frames'
  const stage = document.createElement('div')
  stage.className = 'ringFrameStage'
  layer.append(stage)
  document.body.prepend(layer)
  // Leave opacity, golden lighting and background colors to the existing CSS.
  const cache = new Map()
  const compact = matchMedia('(max-width: 760px)')
  const economy = () => compact.matches || (navigator.hardwareConcurrency || 8) <= 4 ||
    (navigator.deviceMemory || 8) <= 4 || navigator.connection?.saveData === true
  const stopped = () => sitePaused || media.matches
  let raf = 0, last = null, scroll = null, priorFrame = null, active = [], inflight = 0

  function schedule() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(paint)
  }
  function get(i) {
    if (i < 0 || i >= COUNT) return null
    if (cache.has(i)) return cache.get(i)
    if (inflight >= (economy() ? 3 : 5)) return null
    const img = new Image()
    img.alt = ''
    img.className = 'ringFrame'
    img.decoding = 'async'
    img.fetchPriority = 'low'
    img.draggable = false
    const entry = {img, ready: false, pending: true}
    cache.set(i, entry)
    inflight++
    function finish(ok) {
      if (!entry.pending) return
      entry.pending = false
      entry.ready = ok
      inflight--
      schedule()
    }
    img.onload = () => finish(true)
    img.onerror = () => finish(false)
    img.src = new URL(`../assets/rings-${String(i).padStart(2, '0')}.webp`, import.meta.url).href
    return entry
  }
  function show(first, second, fraction) {
    if (!first?.ready) return
    const next = second?.ready && first !== second && fraction > .001
      ? [first.img, second.img] : [first.img]
    if (next.length !== active.length || next.some((img, i) => img !== active[i])) {
      stage.replaceChildren(...next)
      active = next
    }
    // Blend only adjacent baked poses; preserve the true over/under ring intersections.
    first.img.style.opacity = next.length === 2 ? String(1 - fraction) : '1'
    if (next.length === 2) second.img.style.opacity = String(fraction)
  }
  function renderFrame(frame, direction, lowPower) {
    const lo = Math.floor(frame), hi = Math.min(COUNT - 1, lo + 1)
    const first = get(lo), second = get(hi)
    if (first?.ready && second?.ready) show(first, second, frame - lo)
    else if (first?.ready) show(first, null, 0)
    else if (second?.ready) show(second, null, 0)
    else if (!active.length) {
      const nearest = [...cache].filter(([, e]) => e.ready)
        .sort((a, b) => Math.abs(a[0] - frame) - Math.abs(b[0] - frame))[0]
      if (nearest) show(nearest[1], null, 0)
    }
    // Small, directional prefetch window; never download the whole sequence up front.
    if (!stopped()) {
      for (let j = 1; j <= (lowPower ? 2 : 4); j++) {
        get(direction >= 0 ? hi + j : lo - j)
        if (j <= 2) get(direction >= 0 ? lo - j : hi + j)
      }
    }
    const radius = lowPower ? 5 : 9
    for (const [i, entry] of cache) {
      if (!entry.pending && Math.abs(i - frame) > radius && !active.includes(entry.img)) {
        entry.img.onload = null
        entry.img.onerror = null
        cache.delete(i)
      }
    }
  }
  function paint(now) {
    raf = 0
    if (document.hidden || media.matches) {
      last = null
      stage.hidden = true
      return
    }
    stage.hidden = false
    const lowPower = economy(), pause = stopped()
    if (!pause && lowPower && last !== null && now - last < 30) {
      schedule()
      return
    }
    const dt = last === null ? 1 / 60 : Math.min((now - last) / 1000, .09)
    last = now
    const extent = Math.max(0, document.documentElement.scrollHeight - innerHeight)
    const target = pause ? 0 : clamp(window.scrollY, 0, extent)
    // Follow the actual scroll position in both directions, with a short easing tail.
    scroll = scroll === null || pause ? target : scroll + (target - scroll) * (1 - Math.exp(-dt * 13))
    if (Math.abs(target - scroll) < .15) scroll = target
    const pose = dancePose(scroll, innerHeight, lowPower ? .52 : 1)
    const direction = priorFrame === null ? 1 : Math.sign(pose.frame - priorFrame) || 1
    priorFrame = pose.frame
    renderFrame(pose.frame, direction, lowPower)
    layer.dataset.frame = String(Math.floor(pose.frame))
    stage.style.transform = `translate3d(-50%, -50%, 0) translate3d(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px, 0) rotate(${pose.roll.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`
    if (!pause && scroll !== target) schedule()
    else last = null
  }
  function resetClock() {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    last = null
    schedule()
  }
  addEventListener('scroll', schedule, {passive: true})
  addEventListener('resize', schedule, {passive: true})
  addEventListener('hashchange', () => requestAnimationFrame(schedule))
  watchMedia(media, resetClock)
  watchMedia(compact, resetClock)
  document.addEventListener('visibilitychange', resetClock)
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body)
  schedule()
}
