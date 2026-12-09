import { journey } from '../data/content'
import { useParallax } from '../lib/hooks'
import Reveal from './Reveal'

function JourneyEntry({ entry, index }: { entry: (typeof journey)[number]; index: number }) {
  const photoRef = useParallax<HTMLDivElement>(index % 2 === 0 ? 42 : -42)
  const flipped = index % 2 === 1

  return (
    <div className={`journey__entry${flipped ? ' journey__entry--flip' : ''}`}>
      <Reveal className="journey__text">
        <span className="journey__index">{entry.index}</span>
        <h3 className="journey__title">{entry.title}</h3>
        {entry.copy && <p className="journey__copy">{entry.copy}</p>}
      </Reveal>

      <div className="journey__media" ref={photoRef}>
        <Reveal delay={100}>
          <figure className={`photo photo--tilt${flipped ? ' photo--tilt-r' : ''}`}>
            <img src={entry.photo.src} alt={entry.photo.alt} loading="lazy" decoding="async" />
            <figcaption>{entry.photo.caption}</figcaption>
          </figure>
        </Reveal>
        <span className="journey__dot" aria-hidden="true" />
      </div>
    </div>
  )
}

export default function JourneyChapter() {
  return (
    <section className="chapter chapter--journey" id="journey" data-chapter>
      <div className="chapter__inner chapter__inner--wide">
        <Reveal className="chapter__head">
          <h2 className="chapter__title">
            Our journey, <em>in no particular order</em>
          </h2>
          <p className="chapter__lede chapter__lede--wide">
            Mana memories ki exact timeline em ledu. Konni moments random ga jarigayi, konni
            unexpected ga special ayyayi. Chinna chinna fights, silly conversations, kalisi spend
            chesina time, eppudu alige nuvvu nenu em chesano teliyaka nenu… ivanni dates kanna
            ekkuva special. Prathi moment oka different feeling, oka beautiful memory.
          </p>
        </Reveal>

        <div className="journey">
          <span className="journey__rule" aria-hidden="true" />
          {journey.map((entry, index) => (
            <JourneyEntry key={entry.index} entry={entry} index={index} />
          ))}
        </div>
      </div>
    </section>
  )
}
