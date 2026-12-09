import { useEffect, useRef } from 'react'

export default function Chrome() {
  const cursorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const cursor = cursorRef.current
    if (!cursor || !window.matchMedia('(pointer: fine)').matches) return
    let shown = false
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let frame = 0

    const tick = () => {
      currentX += (targetX - currentX) * 0.24
      currentY += (targetY - currentY) * 0.24
      cursor.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`
      if (Math.abs(targetX - currentX) > 0.06 || Math.abs(targetY - currentY) > 0.06) {
        frame = requestAnimationFrame(tick)
      } else {
        frame = 0
      }
    }

    const move = (event: PointerEvent) => {
      targetX = event.clientX - 5
      targetY = event.clientY - 5
      if (!shown) {
        shown = true
        currentX = targetX
        currentY = targetY
        cursor.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`
        cursor.style.opacity = '1'
      } else if (!frame) {
        frame = requestAnimationFrame(tick)
      }
    }
    const hide = () => {
      cursor.style.opacity = '0'
      shown = false
    }
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerleave', hide)
    return () => {
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', hide)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return <div className="cursor" ref={cursorRef} aria-hidden="true" />
}
