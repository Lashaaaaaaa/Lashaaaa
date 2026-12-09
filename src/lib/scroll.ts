import type Lenis from 'lenis'

let lenisInstance: Lenis | null = null
const tickListeners = new Set<() => void>()

export function setLenisInstance(instance: Lenis | null) {
  lenisInstance = instance
}

export function onScrollTick(listener: () => void) {
  tickListeners.add(listener)
  return () => {
    tickListeners.delete(listener)
  }
}

export function notifyScrollTick() {
  for (const listener of tickListeners) {
    listener()
  }
}

export function scrollToTarget(target: number | HTMLElement, duration = 1.35) {
  if (lenisInstance) {
    lenisInstance.scrollTo(target, {
      duration,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    })
    return
  }

  const top = typeof target === 'number' ? target : target.offsetTop
  window.scrollTo({ top, behavior: 'smooth' })
}
