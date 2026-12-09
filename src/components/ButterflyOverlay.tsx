import { useEffect, useRef } from 'react'
import { onScrollTick } from '../lib/scroll'

type Pt = [number, number]

type Heart = {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  age: number
  life: number
  rot: number
}

type ButterflyColors = {
  wing: string
  accent: string
  body: string
  outline: string
}

type Fly = {
  x: number
  y: number
  vx: number
  vy: number
  ang: number
  open: number
  ph: number
  seed: number
  mode: 'wander' | 'fly' | 'sit'
  tx: number
  ty: number
  targetEl: Element | null
  targetOffset: Pt
  modeUntil: number
  nextHeartAt: number
  lastScrollAt: number
  colors: ButterflyColors
}

function drawSmoothPath(c: CanvasRenderingContext2D, p: Pt[], closed: boolean) {
  const n = p.length
  if (n < 2) return
  const m = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  if (closed) {
    const s = m(p[n - 1], p[0])
    c.moveTo(s[0], s[1])
    for (let i = 0; i < n; i++) {
      const q = m(p[i], p[(i + 1) % n])
      c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1])
    }
    c.closePath()
  } else {
    c.moveTo(p[0][0], p[0][1])
    for (let i = 1; i < n - 1; i++) {
      const q = m(p[i], p[i + 1])
      c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1])
    }
    c.lineTo(p[n - 1][0], p[n - 1][1])
  }
}

function drawButterfly(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  ang: number,
  open: number,
  colors: ButterflyColors,
) {
  const ca = Math.cos(ang)
  const sa = Math.sin(ang)
  const T = (px: number, py: number): Pt => [x + (px * ca - py * sa) * s, y + (px * sa + py * ca) * s]

  const wing = (cx: number, cy: number, rx: number, ry: number, a: number, side: number): Pt[] => {
    const pts: Pt[] = []
    const c = Math.cos(a)
    const sn = Math.sin(a)
    for (let k = 0; k < 22; k++) {
      const th = (k / 22) * Math.PI * 2
      const r = 1 + 0.08 * Math.sin(th * 3)
      const lx = Math.cos(th) * rx * r
      const ly = Math.sin(th) * ry * r
      pts.push(T(side * (cx + lx * c - ly * sn) * (0.14 + 0.86 * open), cy + lx * sn + ly * c))
    }
    return pts
  }

  const fillPoly = (pts: Pt[], col: string, stroke?: string) => {
    g.beginPath()
    drawSmoothPath(g, pts, true)
    g.fillStyle = col
    g.fill()
    if (stroke) {
      g.strokeStyle = stroke
      g.lineWidth = Math.max(0.8, s * 0.035)
      g.stroke()
    }
  }

  for (const sd of [-1, 1]) {
    fillPoly(wing(0.46, 0.28, 0.36, 0.3, 0.5, sd), colors.wing, colors.outline)
    fillPoly(wing(0.55, -0.32, 0.55, 0.36, -0.55, sd), colors.wing, colors.outline)
    if (open > 0.35) {
      fillPoly(wing(0.66, -0.4, 0.13, 0.11, 0, sd), colors.accent)
    }
  }

  const body: Pt[] = []
  for (let k = 0; k < 18; k++) {
    const th = (k / 18) * Math.PI * 2
    body.push(T(Math.cos(th) * 0.08, Math.sin(th) * 0.48))
  }
  fillPoly(body, colors.body)

  const lw = Math.max(0.8, s * 0.05)
  const strokeLine = (pts: Pt[]) => {
    g.beginPath()
    drawSmoothPath(g, pts, false)
    g.strokeStyle = colors.body
    g.lineWidth = lw
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.stroke()
  }
  strokeLine([T(0, -0.42), T(-0.14, -0.72), T(-0.24, -0.86)])
  strokeLine([T(0, -0.42), T(0.14, -0.72), T(0.24, -0.86)])
}

function drawHeart(g: CanvasRenderingContext2D, h: Heart) {
  const t = h.age / h.life
  const alpha = t < 0.2 ? t / 0.2 : 1 - Math.pow((t - 0.2) / 0.8, 1.5)
  if (alpha <= 0.01) return

  g.save()
  g.globalAlpha = Math.max(0, alpha) * 0.9
  g.translate(h.x, h.y)
  g.rotate(h.rot)
  const s = h.size * (0.7 + 0.3 * Math.min(1, t * 4))
  g.fillStyle = '#FF3B1F'
  g.beginPath()
  g.moveTo(0, s * 0.35)
  g.bezierCurveTo(-s * 0.55, -s * 0.15, -s * 0.95, s * 0.35, 0, s * 1.05)
  g.bezierCurveTo(s * 0.95, s * 0.35, s * 0.55, -s * 0.15, 0, s * 0.35)
  g.closePath()
  g.fill()
  g.restore()
}

export default function ButterflyOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const g = canvas.getContext('2d')
    if (!g) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let W = window.innerWidth
    let H = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      W = window.innerWidth
      H = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      canvas.style.width = `${W}px`
      canvas.style.height = `${H}px`
    }
    resize()

    const now0 = performance.now()
    // 2 butterflies: 1 yellow + 1 white
    const flies: Fly[] = [
      {
        x: W * 0.72,
        y: H * 0.3,
        vx: 0,
        vy: 0,
        ang: 0,
        open: 0.6,
        ph: 0,
        seed: 1.7,
        mode: 'wander',
        tx: W * 0.65,
        ty: H * 0.38,
        targetEl: null,
        targetOffset: [0.5, 0.5],
        modeUntil: now0 + 2200,
        nextHeartAt: 0,
        lastScrollAt: 0,
        colors: {
          wing: '#FFE055',
          accent: '#FF6B2B',
          body: '#3D2B1F',
          outline: 'rgba(130, 88, 12, 0.35)',
        },
      },
      {
        x: W * 0.28,
        y: H * 0.55,
        vx: 0,
        vy: 0,
        ang: 0,
        open: 0.4,
        ph: 2.3,
        seed: 4.9,
        mode: 'wander',
        tx: W * 0.35,
        ty: H * 0.48,
        targetEl: null,
        targetOffset: [0.5, 0.5],
        modeUntil: now0 + 3100,
        nextHeartAt: 0,
        lastScrollAt: 0,
        colors: {
          wing: '#FFFFFF',
          accent: '#FF3B1F',
          body: '#1C2B8F',
          outline: 'rgba(28, 43, 143, 0.25)',
        },
      },
    ]

    const hearts: Heart[] = []
    let lastTime = now0
    let frame = 0

    const pickPerchTarget = (fly: Fly, other: Fly) => {
      const selectors = [
        '.wish__garden-canvas',
        '.book-popup__img',
        '.book-reveal__scribble-text',
        '.chapter__title',
        '.journey__title',
        '.flip',
        '.photo',
        '.outro__title',
        '.outro__cake figure',
      ]
      const candidates: Array<{ el: Element; ox: number; oy: number }> = []
      for (const sel of selectors) {
        const nodes = document.querySelectorAll(sel)
        for (const el of nodes) {
          const r = el.getBoundingClientRect()
          if (r.width < 20 || r.height < 20) continue
          if (r.bottom < 40 || r.top > H - 40) continue
          const isFlower = sel === '.wish__garden-canvas'
          const isFrame =
            sel === '.flip' || sel === '.photo' || sel === '.book-popup__img' || sel === '.outro__cake figure'
          const ox = isFlower
            ? 0.2 + Math.random() * 0.6
            : isFrame
              ? 0.14 + Math.random() * 0.72
              : 0.2 + Math.random() * 0.6
          const oy = isFlower ? 0.2 + Math.random() * 0.55 : isFrame ? 0.1 + Math.random() * 0.25 : 0.25
          candidates.push({ el, ox, oy })
        }
      }

      // ~50% chance to sit together on the same frame when another butterfly has one, otherwise pick freely
      const frameCandidates = candidates.filter((c) => {
        const cls = c.el.className || ''
        return (
          typeof cls === 'string' &&
          (cls.includes('flip') || cls.includes('photo') || cls.includes('book-popup__img'))
        )
      })
      const shareTarget =
        other.targetEl &&
        Math.random() < 0.5 &&
        candidates.find((c) => c.el === other.targetEl)

      if (shareTarget) {
        const r = shareTarget.el.getBoundingClientRect()
        const ox = Math.min(0.86, Math.max(0.14, other.targetOffset[0] + (Math.random() < 0.5 ? -0.22 : 0.22)))
        const oy = Math.min(0.82, Math.max(0.14, other.targetOffset[1] + (Math.random() - 0.5) * 0.18))
        fly.targetEl = shareTarget.el
        fly.targetOffset = [ox, oy]
        fly.tx = r.left + r.width * ox
        fly.ty = r.top + r.height * oy
        fly.mode = 'fly'
        fly.modeUntil = performance.now() + 4500
        return
      }

      const pool = frameCandidates.length > 0 && Math.random() < 0.65 ? frameCandidates : candidates

      if (pool.length > 0 && Math.random() < 0.82) {
        const pick = pool[Math.floor(Math.random() * pool.length)]
        const r = pick.el.getBoundingClientRect()
        fly.targetEl = pick.el
        fly.targetOffset = [pick.ox, pick.oy]
        fly.tx = r.left + r.width * pick.ox
        fly.ty = r.top + r.height * pick.oy
        fly.mode = 'fly'
        fly.modeUntil = performance.now() + 4500
      } else {
        fly.targetEl = null
        fly.tx = W * (0.14 + Math.random() * 0.72)
        fly.ty = H * (0.16 + Math.random() * 0.68)
        fly.mode = 'wander'
        fly.modeUntil = performance.now() + 2200 + Math.random() * 1600
      }
    }

    const onScroll = () => {
      const now = performance.now()
      for (const fly of flies) {
        fly.lastScrollAt = now
        if (fly.mode === 'sit') {
          fly.mode = 'wander'
          fly.targetEl = null
          fly.tx = W * (0.16 + Math.random() * 0.68)
          fly.ty = H * (0.18 + Math.random() * 0.64)
          fly.modeUntil = now + 1800 + Math.random() * 900
        }
      }
    }

    const spawnHeart = (x: number, y: number, burst = false) => {
      hearts.push({
        x: x + (Math.random() - 0.5) * (burst ? 18 : 10),
        y: y - 8 + (Math.random() - 0.5) * (burst ? 10 : 0),
        vx: (Math.random() - 0.5) * (burst ? 44 : 18),
        vy: -(burst ? 30 + Math.random() * 28 : 26 + Math.random() * 18),
        size: burst ? 8 + Math.random() * 5 : 7 + Math.random() * 4,
        age: 0,
        // Fade out smoothly after 2–3 seconds
        life: 2.0 + Math.random() * 1.0,
        rot: (Math.random() - 0.5) * 0.45,
      })
    }

    const onPointerDown = (e: PointerEvent) => {
      const px = e.clientX
      const py = e.clientY
      let hitButterfly = false

      for (const fly of flies) {
        if (Math.hypot(fly.x - px, fly.y - py) <= 44) {
          hitButterfly = true
          for (let i = 0; i < 6; i++) {
            spawnHeart(fly.x, fly.y, true)
          }
          fly.ph += 2.5
        }
      }

      if (!hitButterfly) {
        const count = 3 + Math.floor(Math.random() * 2)
        for (let i = 0; i < count; i++) {
          spawnHeart(px, py, true)
        }
      }
    }

    const unsubTick = onScrollTick(onScroll)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', resize, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (document.hidden) {
        lastTime = now
        return
      }
      const dt = Math.min(48, now - lastTime)
      const dts = dt * 0.001
      lastTime = now
      const t = now * 0.001

      for (let idx = 0; idx < flies.length; idx++) {
        const fly = flies[idx]
        const other = flies[(idx + 1) % flies.length]

        if ((fly.mode === 'fly' || fly.mode === 'sit') && fly.targetEl) {
          const r = fly.targetEl.getBoundingClientRect()
          if (r.bottom < 0 || r.top > H) {
            pickPerchTarget(fly, other)
          } else {
            fly.tx = r.left + r.width * fly.targetOffset[0]
            fly.ty = r.top + r.height * fly.targetOffset[1]
          }
        }

        if (fly.mode === 'wander') {
          const wx = fly.tx + Math.sin(t * 1.35 + fly.seed) * 95
          const wy = fly.ty + Math.cos(t * 1.85 + fly.seed) * 58
          const dx = wx - fly.x
          const dy = wy - fly.y
          const d = Math.hypot(dx, dy) || 1
          const sp = Math.min(0.26, 0.07 + d * 0.0012)
          fly.vx += ((dx / d) * sp - fly.vx) * 0.05 * (dt / 16)
          fly.vy += ((dy / d) * sp - fly.vy) * 0.05 * (dt / 16)
          fly.x += fly.vx * dt
          fly.y += fly.vy * dt + Math.sin(t * 11 + fly.seed) * 0.45
          fly.ang += (Math.max(-0.52, Math.min(0.52, fly.vx * 1.6)) - fly.ang) * 0.1
          fly.open = Math.abs(Math.cos(t * 16 + fly.seed))
          if (now > fly.modeUntil && now - fly.lastScrollAt > 350) {
            pickPerchTarget(fly, other)
          }
        } else if (fly.mode === 'fly') {
          const dx = fly.tx - fly.x
          const dy = fly.ty - fly.y
          const d = Math.hypot(dx, dy) || 1
          const sp = Math.min(0.34, 0.08 + d * 0.0016)
          const wob = Math.cos(t * 4.2 + fly.seed) * 0.08
          const flut = Math.sin(t * 6.5 + fly.seed) * 0.08
          fly.vx += ((dx / d) * sp + wob - fly.vx) * 0.065 * (dt / 16)
          fly.vy += ((dy / d) * sp + flut - fly.vy) * 0.065 * (dt / 16)
          fly.x += fly.vx * dt
          fly.y += fly.vy * dt + Math.sin(t * 12 + fly.seed) * 0.35
          fly.ang += (Math.max(-0.5, Math.min(0.5, fly.vx * 1.5)) - fly.ang) * 0.12
          fly.open = Math.abs(Math.cos(t * 17 + fly.seed))
          if (d < 10) {
            fly.mode = 'sit'
            fly.ph = 0
            // Sit on frames / flowers / texts for 3 to 5 seconds
            fly.modeUntil = now + 3000 + Math.random() * 2000
            fly.nextHeartAt = now + (Math.random() < 0.72 ? 350 : 99999)
          } else if (now > fly.modeUntil) {
            pickPerchTarget(fly, other)
          }
        } else {
          fly.x += (fly.tx - fly.x) * 0.22
          fly.y += (fly.ty - fly.y) * 0.22
          fly.ang *= 0.88
          fly.ph += dt * 0.004
          const burst = Math.sin(t * 0.95 + fly.seed) > 0.72
          fly.open = burst
            ? 0.2 + 0.8 * Math.abs(Math.cos(t * 9 + fly.seed))
            : 0.26 + 0.14 * Math.sin(fly.ph)
          if (now >= fly.nextHeartAt) {
            spawnHeart(fly.x, fly.y)
            fly.nextHeartAt = now + (Math.random() < 0.45 ? 700 : 99999)
          }
          if (now > fly.modeUntil) {
            // Take off to hover randomly again before next perch
            fly.mode = 'wander'
            fly.targetEl = null
            fly.tx = W * (0.14 + Math.random() * 0.72)
            fly.ty = H * (0.16 + Math.random() * 0.68)
            fly.modeUntil = now + 1800 + Math.random() * 1400
          }
        }

        fly.x = Math.max(18, Math.min(W - 18, fly.x))
        fly.y = Math.max(18, Math.min(H - 18, fly.y))
      }

      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i]
        h.age += dts
        h.x += h.vx * dts + Math.sin(h.age * 4) * 0.3
        h.y += h.vy * dts
        if (h.age >= h.life) hearts.splice(i, 1)
      }

      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)

      for (const h of hearts) drawHeart(g, h)

      const size = Math.max(15, Math.min(22, W * 0.018))
      for (const fly of flies) {
        drawButterfly(g, fly.x, fly.y, size, fly.ang, fly.open, fly.colors)
      }
    }

    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      unsubTick()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [])

  return <canvas className="butterfly-layer" ref={canvasRef} aria-hidden="true" />
}
