import { photos } from '../data/content'
import { useInView } from '../lib/hooks'
import { scrollToTarget } from '../lib/scroll'
import Reveal from './Reveal'

const petals = Array.from({ length: 14 }).map((_, index) => ({
  left: `${(index * 43 + 5) % 100}%`,
  delay: `${(index % 11) * 1.3}s`,
  duration: `${11 + (index % 7) * 1.8}s`,
  size: `${3 + (index % 4)}px`,
  tone: index % 3,
}))

export default function Outro() {
  const ref = useInView<HTMLElement>(0.05)

  const replay = () => {
    scrollToTarget(0, 1.6)
  }

  return (
    <footer className="outro" id="end" ref={ref}>
      <div className="outro__sky" aria-hidden="true" />
      <div className="outro__petals" aria-hidden="true">
        {petals.map((petal, index) => (
          <span
            key={index}
            className={`outro__petal outro__petal--${petal.tone}`}
            style={{
              left: petal.left,
              animationDelay: petal.delay,
              animationDuration: petal.duration,
              width: petal.size,
              height: petal.size,
            }}
          />
        ))}
      </div>

      <div className="outro__content">
        <Reveal delay={80}>
          <h2 className="outro__title">
            Happy Birthday,
            <br />
            <em>Picchii 😘</em>
          </h2>
        </Reveal>

        <Reveal delay={160}>
          <p className="outro__line">
            🫶lv you once again Happy Birthday picchiiiiiiiiiii
          </p>
        </Reveal>

        <Reveal delay={220} className="outro__cake">
          <figure>
            <img src={photos.cake.src} alt={photos.cake.alt} loading="lazy" decoding="async" />
            <figcaption>go on, make a wish</figcaption>
          </figure>
        </Reveal>

        <Reveal delay={280}>
          <button type="button" className="outro__replay" onClick={replay}>
            <span aria-hidden="true">↺</span> scroll it again
          </button>
        </Reveal>

        <p className="outro__credit">
          made from one small point on a very large planet · for you, only you
        </p>
      </div>
    </footer>
  )
}
