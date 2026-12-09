import { useState } from 'react'
import type { CSSProperties } from 'react'
import { gallery } from '../data/content'
import type { Photo } from '../data/content'
import { useInView } from '../lib/hooks'
import FlipCard from './FlipCard'
import Reveal from './Reveal'

function shuffleList(items: Photo[]) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export default function GalleryChapter() {
  const sectionRef = useInView<HTMLElement>()
  const [order, setOrder] = useState(gallery)

  const shuffle = () => {
    setOrder(shuffleList(gallery))
  }

  return (
    <section className="chapter chapter--gallery" id="gallery" data-chapter ref={sectionRef}>
      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[0, 1].map((loop) =>
            gallery.map((photo, index) => (
              <figure className="marquee__item" key={`${loop}-${index}`}>
                <img src={photo.src} alt="" loading="lazy" decoding="async" />
              </figure>
            )),
          )}
        </div>
      </div>

      <div className="chapter__inner">
        <Reveal className="gallery__head">
          <h2 className="chapter__title">
            You, <em>in my gallery</em>
          </h2>
        </Reveal>

        <div className="gallery__bar">
          <button type="button" className="shuffle" onClick={shuffle}>
            <span className="shuffle__icon" aria-hidden="true">
              ⤮
            </span>
            shuffle the archive
          </button>
        </div>

        <div className="gallery">
          {order.map((photo, index) => (
            <div
              className="gallery__cell"
              key={photo.src}
              style={{ '--i': index } as CSSProperties}
            >
              <FlipCard photo={photo} variant="polaroid" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
