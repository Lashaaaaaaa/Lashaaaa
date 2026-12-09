import { useState } from 'react'
import { HER_NAME, PLACE, letter } from '../data/content'
import Reveal from './Reveal'

export default function LetterChapter() {
  const [opened, setOpened] = useState(false)

  return (
    <section className="chapter chapter--letter" id="letter" data-chapter>
      <div className="chapter__inner chapter__inner--narrow">
        <Reveal className="letter__head">
          <h2 className="chapter__title">
            A note, <em>sealed for you</em>
          </h2>
        </Reveal>

        <div className={`letter-stage${opened ? ' is-open' : ''}`}>
          <article className="letter">
            <div className="letter__meta">
              <span>
                {PLACE.latLabel} / {PLACE.lonLabel}
              </span>
              <span>written slowly, meant entirely</span>
            </div>

            <p className="letter__salutation">{letter.salutation}</p>

            {letter.paragraphs.map((paragraph, index) => (
              <p className="letter__para" key={index}>
                {paragraph}
              </p>
            ))}

            <p className="letter__closing">{letter.closing}</p>
            <p className="letter__signature">
              {letter.signature}
              <span className="letter__heart" aria-hidden="true">
                ♥
              </span>
            </p>
          </article>

          <button
            type="button"
            className="seal"
            onClick={() => setOpened(true)}
            aria-label={`Open the letter for ${HER_NAME}`}
          >
            <span className="seal__for">for {HER_NAME} · with love</span>
            <span className="seal__envelope" aria-hidden="true">
              <span className="seal__flap" />
              <span className="seal__back" />
              <span className="seal__wax">L</span>
            </span>
            <span className="seal__label">
              <span className="seal__dot" aria-hidden="true" />
              tap to open
            </span>
          </button>
        </div>
      </div>
    </section>
  )
}
