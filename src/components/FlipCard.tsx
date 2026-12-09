import { useState } from 'react'
import type { Photo } from '../data/content'

type Props = {
  photo: Photo
  variant?: 'portrait' | 'polaroid'
  className?: string
}

export default function FlipCard({ photo, variant = 'portrait', className = '' }: Props) {
  const [flipped, setFlipped] = useState(false)

  return (
    <button
      type="button"
      className={`flip flip--${variant}${flipped ? ' is-flipped' : ''} ${className}`}
      onClick={() => setFlipped((value) => !value)}
      aria-pressed={flipped}
      aria-label={`Photo: ${photo.caption}. Turn the card over.`}
    >
      <span className="flip__inner">
        <span className="flip__face flip__front">
          <span className="flip__photo">
            <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" draggable={false} />
          </span>
          <span className="flip__caption">
            <span>{photo.caption}</span>
            <em>turn</em>
          </span>
        </span>

        <span className="flip__face flip__back">
          <span className="flip__tag">{photo.tag}</span>
          <span className="flip__note">{photo.note}</span>
          <span className="flip__hint">tap to turn back</span>
        </span>
      </span>
    </button>
  )
}
