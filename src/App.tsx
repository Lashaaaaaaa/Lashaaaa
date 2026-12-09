import { useEffect, useRef } from 'react'
import Lenis from 'lenis'
import BookReveal from './components/BookReveal'
import ButterflyOverlay from './components/ButterflyOverlay'
import Chrome from './components/Chrome'
import CollegeChapter from './components/CollegeChapter'
import GalleryChapter from './components/GalleryChapter'
import JourneyChapter from './components/JourneyChapter'
import LetterChapter from './components/LetterChapter'
import Outro from './components/Outro'
import SpaceIntro from './components/SpaceIntro'
import TitleScreen from './components/TitleScreen'
import { notifyScrollTick, setLenisInstance } from './lib/scroll'

export default function App() {
  const progress = useRef(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const lenis = new Lenis({
      lerp: 0.088,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.4,
      smoothWheel: true,
    })
    setLenisInstance(lenis)

    let frame = 0
    const loop = (time: number) => {
      lenis.raf(time)
      notifyScrollTick()
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frame)
      setLenisInstance(null)
      lenis.destroy()
    }
  }, [])

  return (
    <main className="page">
      <Chrome />
      <ButterflyOverlay />
      <SpaceIntro progress={progress} />
      <BookReveal />
      <TitleScreen />
      <CollegeChapter />
      <JourneyChapter />
      <GalleryChapter />
      <LetterChapter />
      <Outro />
    </main>
  )
}
