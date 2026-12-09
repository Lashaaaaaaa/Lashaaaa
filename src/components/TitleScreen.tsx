import { PLACE } from '../data/content'
import { useInView } from '../lib/hooks'
import FloraTitle from './FloraTitle'

export default function TitleScreen() {
  const ref = useInView<HTMLElement>(0.2)

  return (
    <section className="wish" id="wish" data-chapter ref={ref}>
      <div className="wish__specks" aria-hidden="true">
        {Array.from({ length: 14 }).map((_, index) => (
          <span
            key={index}
            style={{
              left: `${(index * 37 + 11) % 100}%`,
              top: `${(index * 53 + 7) % 100}%`,
              animationDelay: `${(index % 7) * 0.9}s`,
              animationDuration: `${7 + (index % 5)}s`,
            }}
          />
        ))}
      </div>

      <div className="wish__inner">
        <p className="eyebrow wish__eyebrow">
          <span>you have landed</span>
          <span>
            {PLACE.short} · {PLACE.latLabel} {PLACE.lonLabel}
          </span>
        </p>

        <div className="wish__grid">
          <FloraTitle />
        </div>
      </div>
    </section>
  )
}
