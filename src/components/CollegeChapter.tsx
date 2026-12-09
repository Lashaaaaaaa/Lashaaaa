import { photos } from '../data/content'
import FlipCard from './FlipCard'
import Reveal from './Reveal'

export default function CollegeChapter() {
  return (
    <section className="chapter chapter--start" id="college" data-chapter>
      <div className="chapter__inner">
        <div className="chapter__aside">
          <Reveal>
            <h2 className="chapter__title">
              Where it <em>started</em>
            </h2>
          </Reveal>

          <Reveal delay={120}>
            <p className="chapter__lede">Emo naku telidhu</p>
          </Reveal>
        </div>

        <div className="chapter__media">
          <Reveal className="chapter__card chapter__card--a">
            <FlipCard photo={photos.campus} />
          </Reveal>
          <Reveal delay={140} className="chapter__card chapter__card--b">
            <FlipCard photo={photos.chai} />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
