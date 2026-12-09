import { useEffect, useRef } from 'react'
import type { MutableRefObject } from 'react'
import Globe from './Globe'
import { PLACE } from '../data/content'
import { onScrollTick } from '../lib/scroll'

type Props = { progress: MutableRefObject<number> }

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp01((value - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

export default function SpaceIntro({ progress }: Props) {
  const sectionRef = useRef<HTMLElement>(null)
  const titleRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const fadeRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    let total = Math.max(1, section.offsetHeight - window.innerHeight)
    let lastP = -1

    const measure = () => {
      total = Math.max(1, section.offsetHeight - window.innerHeight)
      lastP = -1
      update()
    }

    const update = () => {
      const raw = -section.getBoundingClientRect().top / total
      const p = clamp01(raw)
      if (Math.abs(p - lastP) < 0.0001) return
      lastP = p
      progress.current = p

      if (titleRef.current) {
        const out = smoothstep(0.02, 0.34, p)
        titleRef.current.style.opacity = (1 - out).toFixed(3)
        titleRef.current.style.transform = `translate3d(0, ${(-out * 48).toFixed(2)}px, 0)`
      }
      if (hintRef.current) {
        hintRef.current.style.opacity = (1 - clamp01(p / 0.1)).toFixed(3)
      }
      if (fadeRef.current) {
        fadeRef.current.style.opacity = smoothstep(0.8, 0.995, p).toFixed(3)
      }
    }

    const ro = new ResizeObserver(measure)
    ro.observe(section)

    const unsubTick = onScrollTick(update)
    let frame = 0
    const onScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0
          update()
        })
      }
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', measure, { passive: true })
    return () => {
      unsubTick()
      ro.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', measure)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [progress])

  return (
    <section className="space" id="space" data-chapter ref={sectionRef}>
      <div className="space__sticky">
        <div className="space__sky" aria-hidden="true" />
        <div className="space__nebula" aria-hidden="true" />
        <Globe progress={progress} />
        <div className="space__vignette" aria-hidden="true" />

        <div className="space__copy" ref={titleRef}>
          <p className="space__kicker">for {PLACE.name.split(' ')[0] === 'Avanthi' ? 'you' : 'you'}</p>
          <p className="space__line">
            Of every planet, every country, every street —<br />
            <em>it all begins at one point.</em>
          </p>
          <div className="space__coords">
            <span>{PLACE.latLabel}</span>
            <span className="space__coords-rule" />
            <span>{PLACE.lonLabel}</span>
          </div>
        </div>

        <div className="space__hint" ref={hintRef}>
          <span className="space__hint-line" />
          scroll to land
        </div>

        <div className="space__fade" ref={fadeRef} aria-hidden="true" />
      </div>
    </section>
  )
}
