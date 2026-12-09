import { useEffect, useRef } from 'react'
import { onScrollTick } from '../lib/scroll'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smoothstep = (e0: number, e1: number, v: number) => {
  const t = clamp01((v - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}
const easeOutBack = (t: number) => {
  const c1 = 1.35
  const c3 = c1 + 1
  const x = clamp01(t)
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}

export default function BookReveal() {
  const sectionRef = useRef<HTMLElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)
  const bookWrapRef = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLImageElement>(null)
  const wordRef = useRef<HTMLDivElement>(null)
  const scribbleRef = useRef<SVGPathElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let total = Math.max(1, section.offsetHeight - window.innerHeight)
    let lastP = -1

    const applyProgress = (p: number) => {
      // 1. Closed book cover swings open (0.04 -> 0.40)
      const openT = smoothstep(0.04, 0.4, p)
      if (coverRef.current) {
        const angle = -openT * 172
        const fadeOut = 1 - smoothstep(0.28, 0.44, p)
        coverRef.current.style.transform = `perspective(1600px) rotateY(${angle.toFixed(2)}deg)`
        coverRef.current.style.opacity = fadeOut.toFixed(3)
      }

      // 2. Pop-up book spreads & Avanthi building pops up (0.18 -> 0.68)
      const spreadT = smoothstep(0.14, 0.42, p)
      if (bookWrapRef.current) {
        const scale = 0.84 + 0.16 * spreadT
        const liftY = (1 - spreadT) * 26
        bookWrapRef.current.style.opacity = smoothstep(0.1, 0.28, p).toFixed(3)
        bookWrapRef.current.style.transform = `translate3d(0, ${liftY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
      }

      const popT = easeOutBack(clamp01((p - 0.24) / 0.44))
      if (popupRef.current) {
        const tiltX = (1 - popT) * 62
        const scaleY = 0.72 + 0.28 * popT
        popupRef.current.style.transform = `perspective(1400px) rotateX(${tiltX.toFixed(2)}deg) scaleY(${scaleY.toFixed(4)})`
      }

      // 3. Scribble text "ikkada dorikavu" appears & underlines (0.56 -> 0.86)
      const textT = smoothstep(0.56, 0.76, p)
      if (wordRef.current) {
        const ty = (1 - textT) * 20
        wordRef.current.style.opacity = textT.toFixed(3)
        wordRef.current.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0)`
      }

      const lineT = smoothstep(0.64, 0.88, p)
      if (scribbleRef.current) {
        const len = 340
        scribbleRef.current.style.strokeDashoffset = (len * (1 - lineT)).toFixed(2)
      }
    }

    const measure = () => {
      total = Math.max(1, section.offsetHeight - window.innerHeight)
      lastP = -1
      update()
    }

    const update = () => {
      if (reduced) {
        applyProgress(1)
        return
      }
      const raw = -section.getBoundingClientRect().top / total
      const p = clamp01(raw)
      if (Math.abs(p - lastP) < 0.0005) return
      lastP = p
      applyProgress(p)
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
  }, [])

  return (
    <section className="book-reveal" id="book" ref={sectionRef}>
      <div className="book-reveal__sticky">
        <div className="book-reveal__stage">
          {/* Closed hardcover that swings open as you scroll */}
          <div className="book-cover" ref={coverRef} aria-hidden="true">
            <div className="book-cover__spine" />
            <div className="book-cover__face">
              <span className="book-cover__kicker">17.6221° N · 82.7465° E</span>
              <strong className="book-cover__title">AVANTHI</strong>
              <span className="book-cover__sub">a pop-up memory</span>
            </div>
          </div>

          {/* Open pop-up book with Avanthi building */}
          <div className="book-popup" ref={bookWrapRef}>
            <img
              ref={popupRef}
              src="/Lashaaaa/photos/avanthi-book.png"
              alt="Pop-up book of Avanthi Institute of Engineering & Technology"
              className="book-popup__img"
              decoding="async"
            />
          </div>

          {/* Scribble text appearing after building pops up */}
          <div className="book-reveal__caption" ref={wordRef}>
            <p className="book-reveal__scribble-text">ikkada dorikavu naku nuvvu</p>
            <svg
              className="book-reveal__scribble-svg"
              viewBox="0 0 320 28"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                ref={scribbleRef}
                d="M6 19 C 78 6, 156 26, 232 12 C 266 6, 294 16, 314 10"
              />
            </svg>
          </div>
        </div>
      </div>
    </section>
  )
}
