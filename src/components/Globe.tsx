import { useEffect, useRef } from 'react'
import type { MutableRefObject } from 'react'
import * as THREE from 'three'
import { PLACE } from '../data/content'

type Props = { progress: MutableRefObject<number> }

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp01((value - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

/** Maps lat/lon onto the sphere the same way three.js maps an equirectangular texture. */
function latLonToDirection(lat: number, lon: number) {
  const phi = (lat * Math.PI) / 180
  const lambda = (lon * Math.PI) / 180
  return new THREE.Vector3(
    Math.cos(phi) * Math.cos(lambda),
    Math.sin(phi),
    -Math.cos(phi) * Math.sin(lambda),
  ).normalize()
}

function radialTexture(stops: Array<[number, string]>) {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    for (const [offset, color] of stops) gradient.addColorStop(offset, color)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, size, size)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export default function Globe({ progress }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const pinRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const pin = pinRef.current
    if (!wrap || !pin) return

    const canvas = document.createElement('canvas')
    canvas.className = 'globe__canvas'
    canvas.setAttribute('aria-hidden', 'true')
    wrap.prepend(canvas)

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let renderer: THREE.WebGLRenderer | null = null
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: false,
          alpha: true,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        })
      } catch {
        renderer = null
      }
    }

    if (!renderer) {
      // 2D canvas fallback if WebGL is unavailable in the browser
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        canvas.remove()
        return
      }
      const earthImg = new Image()
      earthImg.src = '/Lashaaaa/textures/earth_atmos_2048.jpg'
      let viewW = wrap.clientWidth || 1
      let viewH = wrap.clientHeight || 1
      let dpr = Math.min(window.devicePixelRatio || 1, 1.75)

      const resize2d = () => {
        viewW = wrap.clientWidth || 1
        viewH = wrap.clientHeight || 1
        dpr = Math.min(window.devicePixelRatio || 1, 1.75)
        canvas.width = Math.round(viewW * dpr)
        canvas.height = Math.round(viewH * dpr)
      }
      resize2d()
      const ro2d = new ResizeObserver(resize2d)
      ro2d.observe(wrap)

      let frame2d = 0
      let smoothP2d = clamp01(progress.current)
      let last2d = performance.now()
      const stars2d = Array.from({ length: 160 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 0.6 + Math.random() * 1.3,
        a: 0.3 + Math.random() * 0.65,
      }))

      const tick2d = (now: number) => {
        frame2d = requestAnimationFrame(tick2d)
        const dt = Math.min((now - last2d) * 0.001, 0.05)
        last2d = now
        if (document.hidden) return
        const targetP = clamp01(progress.current)
        smoothP2d += (targetP - smoothP2d) * (1 - Math.exp(-dt * 16))
        const p = reduced ? targetP : smoothP2d
        if (p >= 0.996) return

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, viewW, viewH)

        for (const s of stars2d) {
          ctx.fillStyle = `rgba(255,255,255,${s.a})`
          ctx.beginPath()
          ctx.arc(s.x * viewW, s.y * viewH, s.r, 0, Math.PI * 2)
          ctx.fill()
        }

        const ease = 1 - Math.pow(1 - p, 2.35)
        const baseR = Math.min(viewW, viewH) * 0.22
        const rad = baseR * (1 + ease * 2.2)
        const cx = viewW * 0.5
        const cy = viewH * 0.5

        const glow = ctx.createRadialGradient(cx, cy, rad * 0.85, cx, cy, rad * 1.25)
        glow.addColorStop(0, 'rgba(82, 143, 255, 0.35)')
        glow.addColorStop(1, 'rgba(82, 143, 255, 0)')
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(cx, cy, rad * 1.25, 0, Math.PI * 2)
        ctx.fill()

        ctx.save()
        ctx.beginPath()
        ctx.arc(cx, cy, rad, 0, Math.PI * 2)
        ctx.clip()
        if (earthImg.complete && earthImg.naturalWidth > 0) {
          const shift = ((now * 0.015) % earthImg.naturalWidth) * (1 - ease)
          const imgW = rad * 4
          const imgH = rad * 2
          ctx.drawImage(earthImg, cx - rad * 1.6 - (shift % imgW), cy - rad, imgW, imgH)
          ctx.drawImage(earthImg, cx - rad * 1.6 - (shift % imgW) + imgW, cy - rad, imgW, imgH)
        } else {
          ctx.fillStyle = '#183868'
          ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2)
        }
        const shade = ctx.createRadialGradient(cx - rad * 0.35, cy - rad * 0.35, rad * 0.2, cx, cy, rad)
        shade.addColorStop(0, 'rgba(255,255,255,0.06)')
        shade.addColorStop(1, 'rgba(4,8,20,0.62)')
        ctx.fillStyle = shade
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2)
        ctx.restore()

        const appear = reduced ? 1 : smoothstep(0.42, 0.66, p)
        pin.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`
        pin.style.opacity = appear.toFixed(3)
      }
      frame2d = requestAnimationFrame(tick2d)

      return () => {
        cancelAnimationFrame(frame2d)
        ro2d.disconnect()
        canvas.remove()
      }
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setClearColor(0x000000, 0)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.02, 120)
    const camDir = new THREE.Vector3(0.1, 0.16, 1).normalize()
    camera.position.copy(camDir).multiplyScalar(6.4)
    let viewW = 1
    let viewH = 1

    // ---------- stars ----------
    const starCount = 1300
    const starPositions = new Float32Array(starCount * 3)
    for (let i = 0; i < starCount; i += 1) {
      const radius = 14 + Math.random() * 26
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      starPositions[i * 3 + 1] = radius * Math.cos(phi)
      starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta)
    }
    const starGeometry = new THREE.BufferGeometry()
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
    const starTexture = radialTexture([
      [0, 'rgba(255,255,255,1)'],
      [0.4, 'rgba(255,255,255,.55)'],
      [1, 'rgba(255,255,255,0)'],
    ])
    const stars = new THREE.Points(
      starGeometry,
      new THREE.PointsMaterial({
        size: 0.14,
        map: starTexture,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    )
    scene.add(stars)

    // ---------- earth ----------
    const globe = new THREE.Group()
    scene.add(globe)

    const loader = new THREE.TextureLoader()
    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

    const earthMap = loader.load('/Lashaaaa/textures/earth_atmos_2048.jpg', (texture) => {
      texture.anisotropy = anisotropy
      texture.generateMipmaps = true
      texture.minFilter = THREE.LinearMipmapLinearFilter
      texture.needsUpdate = true
    })
    earthMap.colorSpace = THREE.SRGBColorSpace

    const earthMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: earthMap },
        uLight: { value: new THREE.Vector3(0.62, 0.5, 0.72).normalize() },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uLight;
        varying vec2 vUv;
        varying vec3 vNormal;

        void main() {
          vec3 normal = normalize(vNormal);
          vec3 texel = texture2D(uMap, vUv).rgb;
          float lambert = max(dot(normal, uLight), 0.0);
          float soft = smoothstep(-0.22, 0.72, dot(normal, uLight));

          vec3 base = texel * (0.17 + 1.02 * mix(lambert, soft, 0.55));
          base = mix(base * vec3(0.66, 0.76, 1.0), base * vec3(1.07, 1.01, 0.93), soft);

          float rim = pow(1.0 - max(dot(normal, vec3(0.0, 0.0, 1.0)), 0.0), 3.4);
          base += vec3(0.22, 0.42, 0.8) * rim * 0.85;

          gl_FragColor = vec4(base, 1.0);
          #include <colorspace_fragment>
        }
      `,
    })

    const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), earthMaterial)
    globe.add(earth)

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 48),
      new THREE.ShaderMaterial({
        vertexShader: `
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          void main() {
            float rim = max(0.76 - dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0);
            float intensity = pow(rim, 3.6);
            intensity = clamp(intensity, 0.0, 1.0);
            gl_FragColor = vec4(0.32, 0.56, 1.0, 1.0) * intensity;
          }
        `,
        blending: THREE.AdditiveBlending,
        side: THREE.FrontSide,
        transparent: true,
        depthWrite: false,
      }),
    )
    atmosphere.scale.setScalar(1.035)
    globe.add(atmosphere)

    // ---------- the place ----------
    const targetDir = latLonToDirection(PLACE.lat, PLACE.lon)
    const marker = new THREE.Group()
    marker.position.copy(targetDir).multiplyScalar(1.003)
    marker.lookAt(targetDir.clone().multiplyScalar(3))
    globe.add(marker)

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.0042, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff1de }),
    )
    marker.add(core)

    const haloTexture = radialTexture([
      [0, 'rgba(255,236,214,1)'],
      [0.18, 'rgba(255,196,150,.85)'],
      [0.5, 'rgba(255,138,110,.28)'],
      [1, 'rgba(255,120,90,0)'],
    ])
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTexture,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    halo.scale.setScalar(0.062)
    marker.add(halo)

    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xffc8a4,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.0085, 0.0112, 64), ringMaterial)
    marker.add(ring)

    // ---------- orientation ----------
    const targetQuaternion = new THREE.Quaternion().setFromUnitVectors(targetDir, camDir)
    const north = new THREE.Vector3(0, 1, 0).applyQuaternion(targetQuaternion)
    const projectOnPlane = (vector: THREE.Vector3) =>
      vector.clone().sub(camDir.clone().multiplyScalar(vector.dot(camDir))).normalize()
    const northOnPlane = projectOnPlane(north)
    const upOnPlane = projectOnPlane(new THREE.Vector3(0, 1, 0))
    const rollAngle = Math.atan2(
      new THREE.Vector3().crossVectors(northOnPlane, upOnPlane).dot(camDir),
      northOnPlane.dot(upOnPlane),
    )
    targetQuaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(camDir, rollAngle))

    // ---------- sizing ----------
    const resize = () => {
      viewW = wrap.clientWidth || 1
      viewH = wrap.clientHeight || 1
      renderer.setSize(viewW, viewH, false)
      camera.aspect = viewW / viewH
      camera.fov = viewW / viewH < 0.82 ? 54 : 38
      camera.updateProjectionMatrix()
    }
    resize()
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(wrap)

    // ---------- loop ----------
    const identity = new THREE.Quaternion()
    const approach = new THREE.Quaternion()
    const idle = new THREE.Quaternion()
    const upAxis = new THREE.Vector3(0, 1, 0)
    const lateral = new THREE.Vector3(1, 0, 0)
    const worldPoint = new THREE.Vector3()
    let frame = 0
    let last = performance.now()
    let inView = true
    let smoothP = clamp01(progress.current)
    let pinVisible = false

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
    })
    observer.observe(wrap)

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min((now - last) * 0.001, 0.05)
      last = now
      if (!inView || document.hidden) return

      const targetP = clamp01(progress.current)
      if (reduced) {
        smoothP = targetP
      } else {
        smoothP += (targetP - smoothP) * (1 - Math.exp(-dt * 16))
        if (Math.abs(targetP - smoothP) < 0.0002) smoothP = targetP
      }

      const p = smoothP
      const approachEase = 1 - Math.pow(1 - p, 2.35)
      const distance = 6.4 - 4.5 * approachEase
      const orbit = 1 - approachEase

      camera.position
        .copy(camDir)
        .multiplyScalar(distance)
        .addScaledVector(lateral, 1.9 * orbit)
        .addScaledVector(upAxis, 0.95 * orbit)
      camera.lookAt(0, 0, 0)

      const turn = 1 - Math.pow(1 - clamp01(p / 0.8), 2)
      approach.copy(identity).slerp(targetQuaternion, turn)
      const sway = reduced ? 0 : (1 - turn) * 0.28 * Math.sin(now * 0.00016)
      idle.setFromAxisAngle(upAxis, sway)
      globe.quaternion.copy(idle).multiply(approach)

      if (!reduced) {
        stars.rotation.y = now * 0.00001
        halo.scale.setScalar(0.062 + Math.sin(now * 0.0022) * 0.006)
        const pulse = ((now * 0.00055) % 1 + 1) % 1
        ring.scale.setScalar(1 + pulse * 3)
        ringMaterial.opacity = (1 - pulse) * 0.85
      }

      // pin label
      const appear = reduced ? 1 : smoothstep(0.42, 0.66, p)
      if (appear > 0.002 && p < 0.996) {
        marker.getWorldPosition(worldPoint)
        worldPoint.project(camera)
        const x = (worldPoint.x * 0.5 + 0.5) * viewW
        const y = (-worldPoint.y * 0.5 + 0.5) * viewH
        pin.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`
        pin.style.opacity = appear.toFixed(3)
        pinVisible = true
      } else if (pinVisible) {
        pin.style.opacity = '0'
        pinVisible = false
      }

      // the cream landing overlay fully covers the scene from here on
      if (p < 0.996) renderer!.render(scene, camera)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      resizeObserver.disconnect()
      starGeometry.dispose()
      starTexture.dispose()
      haloTexture.dispose()
      earth.geometry.dispose()
      earthMaterial.dispose()
      atmosphere.geometry.dispose()
      ;(atmosphere.material as THREE.Material).dispose()
      ring.geometry.dispose()
      ringMaterial.dispose()
      core.geometry.dispose()
      ;(core.material as THREE.Material).dispose()
      earthMap.dispose()
      renderer!.dispose()
      renderer!.forceContextLoss()
      canvas.remove()
    }
  }, [progress])

  return (
    <div className="globe" ref={wrapRef}>
      <div className="globe__pin" ref={pinRef}>
        <span className="globe__pin-anchor">
          <span className="globe__pin-dot" />
          <span className="globe__pin-ring" />
        </span>
        <span className="globe__pin-card">
          <span className="globe__pin-kicker">you are here</span>
          <strong>{PLACE.name}</strong>
          <span className="globe__pin-meta">
            {PLACE.latLabel} · {PLACE.lonLabel}
          </span>
        </span>
      </div>
    </div>
  )
}
