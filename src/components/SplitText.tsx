import type { CSSProperties } from 'react'

type Props = {
  text: string
  className?: string
}

/** Splits a line into letters that rise out of a mask. Stagger via --i. */
export default function SplitText({ text, className = '' }: Props) {
  return (
    <span className={`split ${className}`.trim()}>
      <span className="sr-only">{text}</span>
      {Array.from(text).map((char, index) => (
        <span
          key={`${char}-${index}`}
          className="split__mask"
          style={{ '--i': index } as CSSProperties}
          aria-hidden="true"
        >
          <span className="split__char">{char === ' ' ? '\u00A0' : char}</span>
        </span>
      ))}
    </span>
  )
}
