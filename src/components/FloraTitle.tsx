import { useEffect, useRef } from 'react'
import { HER_NAME } from '../data/content'

const FONT = '"Playfair Display", Georgia, serif'
const CYCLE_MS = 6000
const WITHER_MS = 600
const RECOIL = 20

// Type Garden "Paper" palette — matches the warm cream page
const PAL = {
  red: '#FF3B1F',
  blue: '#1C2B8F',
  line: '#FFD2C4',
  text: '#111111',
  vein: '#F3EBDF',
}

type Pt = [number, number]

type Seg = { u0: number; u1: number; layer: number }
type Thorn = { u: number; s: number }

type StemEl = {
  t: 'stem'
  id: number
  pts: Pt[]
  segs: Seg[]
  d0: number
  dur: number
  w: number
  thorns: Thorn[]
}

type LeafEl = {
  t: 'leaf'
  id: number
  x: number
  y: number
  a: number
  L: number
  bend: number
  layer: number
  d0: number
}

type RoseEl = {
  t: 'rose'
  id: number
  x: number
  y: number
  R: number
  rot: number
  ph1: number
  ph2: number
  turns: number
  layer: number
  d0: number
}

type El = StemEl | LeafEl | RoseEl

type Letter = {
  ch: string
  id: number
  ws: number
  wi: number
  prev: Letter | null
  els: El[]
  endEls: El[] | null
  tend?: StemEl[]
  tx: number
  ty: number
  tw: number
  x: number
  y: number
  line: number
  b: number
  d: number
  birth: number
  tb: number
  dead: number | null
  cut: number | null
}

type Backend = {
  fill: (p: Pt[], col: string) => void
  stroke: (p: Pt[], col: string, w: number) => void
  text: (ch: string, x: number, y: number, S: number, col: string) => void
}

function h(n: number) {
  const x = Math.sin(n) * 43758.5453
  return x - Math.floor(x)
}

function spr(t: number, k = 7, w = 16) {
  if (t <= 0) return 0
  return 1 - Math.exp(-t * k) * Math.cos(t * w)
}

function eo(t: number) {
  if (t <= 0) return 0
  if (t >= 1) return 1
  return 1 - Math.pow(1 - t, 3)
}

function rng(seed: number) {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function bez(a: Pt, b: Pt, c: Pt, d: Pt, n: number): Pt[] {
  const P: Pt[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const u = 1 - t
    P.push([
      u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
      u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
    ])
  }
  return P
}

function at(P: Pt[], u: number): [Pt, number] {
  const n = P.length
  const i = Math.min(n - 2, Math.max(1, Math.round(u * (n - 1))))
  return [P[i], Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0])]
}

function jit(id: number, f: number, amp: number): [number, number, number] {
  if (!amp) return [0, 0, 0]
  return [
    (h(id * 1.37 + f * 7.13) * 2 - 1) * amp,
    (h(id * 2.71 + f * 3.11) * 2 - 1) * amp,
    (h(id * 5.3 + f * 1.7) * 2 - 1) * 0.035,
  ]
}

function drawPath(c: CanvasRenderingContext2D, p: Pt[], closed: boolean) {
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

function vine(base: Pt, dir: number, len: number, amp: number, waves: number, ph: number, bend: number, n = 40): Pt[] {
  const P: Pt[] = [[base[0], base[1]]]
  const step = len / n
  let x = base[0]
  let y = base[1]
  for (let i = 1; i <= n; i++) {
    const u = i / n
    const a = dir + bend * u + amp * Math.sin(u * Math.PI * waves + ph) * Math.min(1, u * 3)
    x += Math.cos(a) * step
    y += Math.sin(a) * step
    P.push([x, y])
  }
  return P
}

function curl(P: Pt[], sign: number, rad: number): Pt[] {
  const n = P.length
  const e = P[n - 1]
  const a = Math.atan2(e[1] - P[n - 2][1], e[0] - P[n - 2][0])
  const c: Pt = [e[0] - Math.sin(a) * sign * rad, e[1] + Math.cos(a) * sign * rad]
  const a0 = Math.atan2(e[1] - c[1], e[0] - c[0])
  for (let i = 1; i <= 14; i++) {
    const u = i / 14
    const t = a0 + sign * u * Math.PI * 1.6
    const rr = rad * (1 - 0.5 * u)
    P.push([c[0] + Math.cos(t) * rr, c[1] + Math.sin(t) * rr])
  }
  return P
}

function weave(r: () => number, startLayer: number): Seg[] {
  const cuts: number[] = []
  const nc = 1 + Math.floor(r() * 3)
  for (let i = 0; i < nc; i++) cuts.push(0.15 + r() * 0.7)
  cuts.sort((a, b) => a - b)
  const segs: Seg[] = []
  let u0 = 0
  let layer = startLayer
  for (const c of cuts) {
    if (c <= u0) continue
    segs.push({ u0, u1: c, layer })
    if (r() < 0.3) {
      const g = 0.02 + r() * 0.03
      u0 = Math.min(0.98, c + g)
    } else {
      u0 = c
    }
    layer = 1 - layer
  }
  segs.push({ u0, u1: 1, layer })
  return segs
}

function layerAt(segs: Seg[], u: number) {
  for (const s of segs) if (u >= s.u0 && u <= s.u1) return s.layer
  return segs[segs.length - 1].layer
}

function strokeRange(B: Backend, P: Pt[], a: number, b: number, col: string, w: number) {
  const n = P.length - 1
  const ia = a * n
  const ib = b * n
  const lerp = (t: number): Pt => {
    const i = Math.min(n - 1, Math.floor(t))
    const f = t - i
    return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]
  }
  const pts: Pt[] = [lerp(ia)]
  for (let i = Math.floor(ia) + 1; i < ib; i++) pts.push(P[i])
  pts.push(lerp(ib))
  if (pts.length >= 2) B.stroke(pts, col, w)
}

function drawThorn(B: Backend, P: Pt[], u: number, s: number, S: number) {
  const [p, a] = at(P, u)
  const d = a + s * 2.3
  const L = S * 0.045
  B.stroke([p, [p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L]], PAL.blue, S * 0.022)
}

function drawLeaf(B: Backend, bx: number, by: number, a: number, L: number, bend: number) {
  if (L < 0.5) return
  const ca = Math.cos(a)
  const sa = Math.sin(a)
  const px = -sa
  const py = ca
  const ax = (u: number): Pt => {
    const b = Math.sin(Math.PI * u) * bend * 0.15 * L
    return [bx + ca * u * L + px * b, by + sa * u * L + py * b]
  }
  const hw = (u: number) => L * 0.18 * Math.sin(Math.PI * Math.pow(u, 0.8))
  const N = 12
  const s1: Pt[] = []
  const s2: Pt[] = []
  for (let i = 0; i <= N; i++) {
    const u = i / N
    const c = ax(u)
    const w = hw(u)
    s1.push([c[0] + px * w, c[1] + py * w])
    s2.push([c[0] - px * w, c[1] - py * w])
  }
  const tip = ax(1)
  const base = ax(0)
  B.fill([base, ...s1.slice(1, N), tip, tip, ...s2.slice(1, N).reverse(), base], PAL.blue)
  if (L > 6) {
    const v: Pt[] = []
    for (let i = 0; i <= 8; i++) v.push(ax(0.08 + (0.72 * i) / 8))
    B.stroke(v, PAL.vein, Math.max(0.8, L * 0.03))
  }
}

function drawRose(B: Backend, cx: number, cy: number, R: number, rot: number, e: RoseEl, a: number) {
  const cr = Math.cos(rot)
  const sr = Math.sin(rot)
  const T = (x: number, y: number): Pt => [cx + x * cr - y * sr, cy + x * sr + y * cr]

  // petals, back to front: [cx, cy, rx, ry, angle, depth, edge]
  const P = [
    [0, -0.36, 0.56, 0.54, 0, 0, 0],
    [-0.5, -0.06, 0.6, 0.6, -0.35, 0, 0],
    [0.52, -0.06, 0.6, 0.6, 0.35, 0, 0],
    [-0.42, 0.3, 0.62, 0.48, 0.2, 0.12, 1],
    [0.47, 0.3, 0.62, 0.48, -0.2, 0.12, 1],
    [0.05, 0.42, 0.56, 0.38, 0, 0.14, 0],
  ]
  const ax0 = 0
  const ay0 = 0.5
  const lw = Math.max(0.8, R * 0.045)
  const st = 85

  P.forEach((q, i) => {
    const s = spr((a - i * st) / 1000, 8, 14)
    if (s <= 0.001) return
    const open = (1 - Math.min(1, s)) * (q[0] < 0 ? 0.5 : -0.5)
    const ang = q[4] + open
    const ca = Math.cos(ang)
    const sa = Math.sin(ang)
    const pt = (th: number): Pt => {
      const rr = 1 + 0.08 * Math.sin(3 * th + e.ph1 + i) + 0.04 * Math.sin(5 * th + e.ph2)
      const lx = Math.cos(th) * q[2] * rr
      const ly = Math.sin(th) * q[3] * rr
      const px = q[0] + lx * ca - ly * sa
      const py = q[1] + lx * sa + ly * ca
      return T((ax0 + (px - ax0) * s) * R, (ay0 + (py - ay0) * s) * R)
    }
    const pts: Pt[] = []
    for (let k = 0; k < 26; k++) pts.push(pt((k / 26) * Math.PI * 2))
    B.fill(pts, PAL.red)
    if (q[6] && R >= 12 && s > 0.4) {
      const arc: Pt[] = []
      for (let k = 0; k <= 14; k++) arc.push(pt(Math.PI * (1.18 + (0.64 * k) / 14)))
      strokeRange(B, arc, 0, Math.min(1, (s - 0.4) / 0.5), PAL.line, lw * 0.8)
    }
  })

  const fr = eo((a - P.length * st - 80) / 520)
  if (fr > 0 && R > 3) {
    const sp: Pt[] = []
    const scl: Pt[] = []
    const turns = R < 20 ? Math.min(e.turns, 1.3) : R < 32 ? e.turns * 0.8 : e.turns
    for (let i = 0; i <= 70; i++) {
      const u = i / 70
      const th = e.ph1 + u * turns * Math.PI * 2
      const rr = R * (0.08 + 0.57 * u)
      sp.push(T(Math.cos(th) * rr * 1.05, Math.sin(th) * rr * 0.72 - 0.12 * R))
    }
    strokeRange(B, sp, 0, fr, PAL.line, lw)
    if (R >= 14) {
      for (let i = 0; i <= 36; i++) {
        const u = i / 36
        scl.push(T((-0.72 + 1.5 * u) * R, 0.36 * R + 0.16 * R * Math.abs(Math.sin(u * Math.PI * 3))))
      }
      strokeRange(B, scl, 0, fr, PAL.line, lw)
    }
  }
}

export default function FloraTitle() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const g = canvas.getContext('2d')
    if (!g) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const linesText = ['Happy Birthday', HER_NAME]
    const mwCache: Record<string, number> = {}

    const mw = (ch: string) => {
      if (mwCache[ch] != null) return mwCache[ch]
      g.font = `700 100px ${FONT}`
      let w = g.measureText(ch).width / 100
      if (ch === ' ') w *= 1.4
      return (mwCache[ch] = w)
    }

    const wordParams = (ws: number) => {
      const r = rng(ws * 7 + 13)
      const dens = 1
      return {
        roseP: 0.3 + r() * 0.3,
        leafy: (0.6 + r() * 0.8) * dens,
        dens,
        lean: (r() - 0.5) * 0.6,
        big: 0.85 + r() * 0.45,
        curvy: 0.8 + r() * 0.6,
        bridgeP: Math.min(0.95, (0.45 + r() * 0.35) * dens),
        w: 0.5,
      }
    }

    const grow = (
      r: () => number,
      E: El[],
      nid: () => number,
      p: ReturnType<typeof wordParams>,
      o: {
        base?: Pt
        dir?: number
        len?: number
        d0: number
        tip?: string | null
        pts?: Pt[]
        depth?: number
        layer0?: number
      },
    ): Pt[] => {
      const tip = o.tip || (r() < p.roseP ? 'rose' : r() < 0.45 ? 'fan' : r() < 0.6 ? 'leaf' : 'curl')
      let P =
        o.pts ||
        vine(
          o.base!,
          o.dir!,
          o.len!,
          (0.35 + r() * 0.45) * p.curvy,
          1 + r() * 1.6,
          r() * 6.28,
          (r() - 0.5) * 1.2,
          40,
        )
      if (tip === 'curl') P = curl(P, r() < 0.5 ? -1 : 1, 0.05 + r() * 0.05)
      const segs = weave(r, o.layer0 != null ? o.layer0 : r() < 0.5 ? 0 : 1)
      const dur = Math.max(320, (o.len || 0.8) * 620)
      const thorns: Thorn[] = []
      const nt = Math.floor(r() * 2.5)
      for (let i = 0; i < nt; i++) thorns.push({ u: 0.15 + r() * 0.65, s: r() < 0.5 ? -1 : 1 })
      E.push({ t: 'stem', id: nid(), pts: P, segs, d0: o.d0, dur, w: o.depth ? 0.82 : 1, thorns })

      const nl = Math.floor(r() * 2.8 * p.leafy)
      let sd = r() < 0.5 ? -1 : 1
      for (let i = 0; i < nl; i++) {
        const u = 0.25 + r() * 0.6
        const [q, a] = at(P, u)
        sd = -sd
        E.push({
          t: 'leaf',
          id: nid(),
          x: q[0],
          y: q[1],
          a: a + sd * (0.55 + r() * 0.5),
          L: (0.14 + r() * 0.2) * (o.depth ? 0.8 : 1),
          bend: (r() - 0.5) * 1.2,
          layer: layerAt(segs, u),
          d0: o.d0 + dur * u,
        })
      }

      const [tp, ta] = at(P, 1)
      const td = o.d0 + dur * 0.8
      const tl = layerAt(segs, 1)
      if (tip === 'rose') {
        const R = (0.13 + r() * 0.15) * p.big * (o.depth ? 0.75 : 1)
        const over = tp[1] > -0.78 && tp[1] < 0.05 && Math.abs(tp[0]) < p.w * 0.5
        const layer = over ? (r() < 0.22 ? 1 : 0) : r() < 0.6 ? 1 : tl
        E.push({
          t: 'rose',
          id: nid(),
          x: tp[0],
          y: tp[1],
          R,
          rot: (r() - 0.5) * 1.0,
          ph1: r() * 6.28,
          ph2: r() * 6.28,
          turns: 1.8 + r() * 1,
          layer,
          d0: td,
        })
        if (r() < 0.2) {
          const oo = ta + (r() < 0.5 ? 1 : -1) * 1.3
          E.push({
            t: 'rose',
            id: nid(),
            x: tp[0] + Math.cos(oo) * R * 1.4,
            y: tp[1] + Math.sin(oo) * R * 1.4,
            R: R * (0.6 + r() * 0.3),
            rot: (r() - 0.5) * 1.2,
            ph1: r() * 6.28,
            ph2: r() * 6.28,
            turns: 1.8 + r(),
            layer,
            d0: td + 120,
          })
        }
      } else if (tip === 'fan') {
        const spread = 0.6 + r() * 0.3
        for (let j = 0; j < 2; j++) {
          E.push({
            t: 'leaf',
            id: nid(),
            x: tp[0],
            y: tp[1],
            a: ta + (j - 0.5) * spread,
            L: 0.2 + r() * 0.2,
            bend: (j - 0.5) * 0.8,
            layer: tl,
            d0: td + j * 60,
          })
        }
      } else if (tip === 'leaf') {
        E.push({
          t: 'leaf',
          id: nid(),
          x: tp[0],
          y: tp[1],
          a: ta + (r() - 0.5) * 0.3,
          L: 0.16 + r() * 0.16,
          bend: r() - 0.5,
          layer: tl,
          d0: td,
        })
      }

      if (!o.depth && r() < 0.3) {
        const u = 0.35 + r() * 0.35
        const [q, a] = at(P, u)
        grow(r, E, nid, p, {
          base: q,
          dir: a + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.4),
          len: (o.len || 0.8) * (0.35 + r() * 0.2),
          d0: o.d0 + dur * u,
          depth: 1,
          layer0: layerAt(segs, u),
        })
      }
      return P
    }

    const genLetter = (l: Letter, seedRand: () => number) => {
      const r = rng((l.ws ^ Math.imul(l.wi + 1, 2654435761)) + Math.floor(seedRand() * 1e6))
      const p = wordParams(l.ws)
      const E: El[] = []
      let k0 = 0
      const nid = () => l.id * 100 + k0++
      const w = mw(l.ch)
      const inX = () => (r() - 0.5) * w * 0.7
      p.w = w

      const nUp = 1 + (r() < 0.45 * p.dens ? 1 : 0)
      for (let i = 0; i < nUp; i++) {
        grow(r, E, nid, p, {
          base: [inX(), -r() * 0.3],
          dir: -Math.PI / 2 + p.lean * 0.5 + (r() - 0.5) * 0.7,
          len: 0.6 + r() * 0.5,
          d0: 40 + i * 130,
          tip: l.wi === 0 && i === 0 ? 'rose' : null,
        })
      }
      if (r() < 0.4 * p.dens) {
        grow(r, E, nid, p, {
          base: [inX(), -0.1 - r() * 0.35],
          dir: Math.PI / 2 + (r() - 0.5) * 0.8,
          len: 0.35 + r() * 0.35,
          d0: 160,
        })
      }
      if (l.prev && r() < p.bridgeP) {
        const px = -(mw(l.prev.ch) + w) / 2
        const a: Pt = [inX(), -0.05 - r() * 0.55]
        const b: Pt = [px + (r() - 0.5) * 0.25, -0.05 - r() * 0.55]
        const bulge = (r() < 0.55 ? -1 : 1) * (0.4 + r() * 0.4)
        const dx = b[0] - a[0]
        let P = bez(a, [a[0] + dx * 0.15, a[1] + bulge], [b[0] - dx * 0.15, b[1] + bulge * 0.9], b, 40)
        if (r() < 0.45) P = P.slice(0, Math.floor(P.length * (0.7 + r() * 0.2)))
        grow(r, E, nid, p, {
          pts: P,
          len: Math.abs(dx) + Math.abs(bulge),
          d0: 90,
          tip: r() < 0.5 ? 'curl' : r() < 0.5 ? 'leaf' : 'rose',
        })
      }
      if (l.wi === 0) {
        grow(r, E, nid, p, {
          base: [-w * 0.3, -0.15 - r() * 0.4],
          dir: Math.PI + (r() - 0.5) * 1.2,
          len: 0.45 + r() * 0.3,
          d0: 120,
          tip: 'curl',
        })
      }
      l.els = E
      l.endEls = null

      const T: El[] = []
      const tr = rng(l.id * 977 + Math.floor(seedRand() * 1e6))
      grow(tr, T, () => l.id * 100 + 90 + T.length, p, {
        base: [w * 0.25, -0.1 - tr() * 0.45],
        dir: (tr() - 0.5) * 1.4,
        len: 0.45 + tr() * 0.25,
        d0: 0,
        tip: 'curl',
        depth: 1,
      })
      l.tend = T.filter((e): e is StemEl => e.t === 'stem').slice(0, 1)
    }

    let letters: Letter[] = []
    let S = 100
    let W = 600
    let H = 500
    let dpr = 1
    let frame = 0
    let inView = true
    let startTime = performance.now()

    const build = () => {
      for (const k in mwCache) delete mwCache[k]
      const rect = wrap.getBoundingClientRect()
      W = Math.max(260, rect.width)
      const seedRand = rng(7 * 7919 + 1)

      const maxLineUnit = Math.max(
        ...linesText.map((word) => Array.from(word).reduce((sum, ch) => sum + mw(ch), 0)),
      )
      // Leave generous headroom above line 1 and below line 2 so no flowers or stems ever clip
      S = Math.min((W * 0.84) / Math.max(1, maxLineUnit), Math.max(48, W * 0.14))
      const LH = 1.95
      const topPad = S * 1.48
      H = Math.ceil(topPad + (linesText.length - 1) * LH * S + S * 0.85)

      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      canvas.style.width = `${W}px`
      canvas.style.height = `${H}px`
      wrap.style.height = `${H}px`

      letters = []
      let uid = 1
      linesText.forEach((word, lineIdx) => {
        const chars = Array.from(word)
        const lineW = chars.reduce((sum, ch) => sum + mw(ch) * S, 0)
        let x = (W - lineW) / 2
        const y = topPad + lineIdx * LH * S

        let prev: Letter | null = null
        let wi = 0
        chars.forEach((ch) => {
          const w = mw(ch) * S
          if (ch === ' ') {
            prev = null
            wi = 0
            x += w
            return
          }
          const same = prev !== null && prev.ch !== ' '
          const l: Letter = {
            ch,
            id: 9000 + uid++,
            ws: same ? prev!.ws : Math.floor(seedRand() * 1e9),
            wi: same ? wi++ : (wi = 0),
            prev: same ? prev : null,
            els: [],
            endEls: null,
            tx: x + w / 2,
            ty: y,
            tw: w,
            x: x + w / 2,
            y,
            line: lineIdx,
            b: 0,
            d: 4700,
            birth: 0,
            tb: 0,
            dead: null,
            cut: null,
          }
          genLetter(l, seedRand)
          letters.push(l)
          prev = l
          x += w
        })
      })

      // Type Garden "Scatter — Random bloom, fade · 6s" timings
      const sr = rng(7 * 31 + 5)
      letters.forEach((l, i) => {
        l.b = 150 + sr() * 2400
        l.d = 4700 + i * 8
      })
    }

    const B: Backend = {
      fill: (p, col) => {
        g.beginPath()
        drawPath(g, p, true)
        g.fillStyle = col
        g.fill()
      },
      stroke: (p, col, w) => {
        g.beginPath()
        drawPath(g, p, false)
        g.strokeStyle = col
        g.lineWidth = w
        g.lineCap = 'round'
        g.lineJoin = 'round'
        g.stroke()
      },
      text: (ch, x, y, size, col) => {
        g.font = `700 ${size}px ${FONT}`
        g.textAlign = 'center'
        g.textBaseline = 'alphabetic'
        g.fillStyle = col
        g.fillText(ch, x, y)
      },
    }

    const renderFrame = (now: number) => {
      const elapsed = now - startTime
      const tt = reduced ? 3200 : ((elapsed % CYCLE_MS) + CYCLE_MS) % CYCLE_MS

      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)

      const f = reduced ? 0 : Math.floor(tt / 120)
      const amp = reduced ? 0 : Math.max(0.8, S * 0.01)

      for (const l of letters) {
        l.birth = l.b
        l.tb = l.b
        l.dead = !reduced && tt >= l.d ? l.d : null
      }

      const kd = (l: Letter) => (l.dead != null ? 1 - eo((tt - l.dead) / WITHER_MS) : 1)

      const drawStem = (e: StemEl, l: Letter, age: number, kk: number, layer: number, frO?: number) => {
        const fr = frO != null ? frO : eo((age - e.d0) / e.dur) * kk
        if (fr <= 0) return
        const j = jit(e.id, f, amp)
        const P: Pt[] = e.pts.map((p) => [l.x + p[0] * S + j[0], l.y + p[1] * S + j[1]])
        for (const sg of e.segs) {
          if (sg.layer !== layer) continue
          const b = Math.min(sg.u1, fr)
          if (b <= sg.u0) continue
          strokeRange(B, P, sg.u0, b, PAL.blue, S * 0.022 * (e.w || 1))
        }
        for (const th of e.thorns) {
          if (fr > th.u && layerAt(e.segs, th.u) === layer) drawThorn(B, P, th.u, th.s, S)
        }
      }

      const drawEl = (e: El, l: Letter, age: number, kk: number) => {
        const j = jit(e.id, f, amp)
        if (e.t === 'leaf') {
          const sc = spr((age - e.d0) / 1000, 7, 15) * kk
          if (sc <= 0) return
          drawLeaf(B, l.x + e.x * S + j[0], l.y + e.y * S + j[1], e.a + j[2], e.L * S * sc, e.bend)
        } else if (e.t === 'rose') {
          const a = age - e.d0
          if (a < 0 || kk <= 0.001) return
          drawRose(B, l.x + e.x * S + j[0], l.y + e.y * S + j[1], e.R * S * kk, e.rot + j[2], e, a)
        }
      }

      const drawLayer = (layer: number) => {
        for (let idx = 0; idx < letters.length; idx++) {
          const l = letters[idx]
          const age = tt - l.birth
          const kk = kd(l)
          for (const e of l.els) {
            if (e.t === 'stem') drawStem(e, l, age, kk, layer)
            else if (e.layer === layer) drawEl(e, l, age, kk)
          }
          const nx = letters[idx + 1]
          if (l.tend && (!nx || nx.line !== l.line)) {
            let fr = eo((tt - l.tb - 150) / 450)
            if (l.cut != null) fr *= 1 - eo((tt - l.cut) / 150) * Math.min(0.85, RECOIL / (0.6 * S))
            for (const e of l.tend) drawStem(e, l, age, kk, layer, fr * kk)
          }
        }
      }

      drawLayer(0)
      for (const l of letters) B.text(l.ch, l.x, l.y, S, PAL.text)
      drawLayer(1)
    }

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (!inView || document.hidden) return
      renderFrame(now)
    }

    build()
    if (document.fonts) {
      document.fonts
        .load(`700 100px ${FONT}`)
        .then(() => {
          build()
          renderFrame(performance.now())
        })
        .catch(() => {})
    }

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      if (inView) startTime = performance.now()
    })
    io.observe(wrap)

    let lastBuiltW = 0
    const ro = new ResizeObserver(() => {
      const nextW = Math.round(wrap.getBoundingClientRect().width)
      if (nextW === lastBuiltW) return
      lastBuiltW = nextW
      build()
      renderFrame(performance.now())
    })
    lastBuiltW = Math.round(wrap.getBoundingClientRect().width)
    ro.observe(wrap)

    if (reduced) {
      renderFrame(performance.now())
    } else {
      frame = requestAnimationFrame(tick)
    }

    return () => {
      if (frame) cancelAnimationFrame(frame)
      io.disconnect()
      ro.disconnect()
    }
  }, [])

  return (
    <div className="wish__garden-wrap" ref={wrapRef}>
      <h1 className="sr-only">Happy Birthday, {HER_NAME}</h1>
      <canvas className="wish__garden-canvas" ref={canvasRef} aria-hidden="true" />
    </div>
  )
}
