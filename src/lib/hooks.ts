import { useEffect, useRef } from 'react'
import { onScrollTick } from './scroll'

/**
 * Adds `.is-in` once the element scrolls into view, then unobserves
 * so revealed elements carry zero ongoing observer overhead.
 */
export function useRevealOnce<T extends HTMLElement>(threshold = 0.14) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.classList.add('is-in')
            io.unobserve(el)
          }
        }
      },
      { threshold, rootMargin: '0px 0px -4% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [threshold])

  return ref
}

/**
 * Adds `.is-in` once the element scrolls into view, and keeps `.is-live`
 * in sync while it is on screen (used to pause decorative animations).
 */
export function useInView<T extends HTMLElement>(threshold = 0.12) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          el.classList.toggle('is-live', entry.isIntersecting)
          if (entry.isIntersecting) el.classList.add('is-in')
        }
      },
      { threshold, rootMargin: '80px 0px 80px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [threshold])

  return ref
}

/** Writes a smooth-damped vertical offset into `--parallax` while near the viewport. */
export function useParallax<T extends HTMLElement>(strength = 36) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let inRange = false
    let current = 0
    let target = 0
    let vh = window.innerHeight || 1

    const computeTarget = () => {
      const rect = el.getBoundingClientRect()
      const center = rect.top + rect.height / 2 - vh / 2
      target = (-center / vh) * strength
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        inRange = entry.isIntersecting
        if (inRange) {
          computeTarget()
          current = target
          el.style.setProperty('--parallax', `${current.toFixed(2)}px`)
        }
      },
      { rootMargin: '220px 0px 220px 0px', threshold: 0 },
    )
    io.observe(el)

    const update = () => {
      if (!inRange) return
      computeTarget()
      current += (target - current) * 0.22
      if (Math.abs(target - current) < 0.05) current = target
      el.style.setProperty('--parallax', `${current.toFixed(2)}px`)
    }

    const onResize = () => {
      vh = window.innerHeight || 1
      if (inRange) {
        computeTarget()
        current = target
        el.style.setProperty('--parallax', `${current.toFixed(2)}px`)
      }
    }

    const unsubTick = onScrollTick(update)
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      unsubTick()
      io.disconnect()
      window.removeEventListener('resize', onResize)
    }
  }, [strength])

  return ref
}
