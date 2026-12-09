import type { ElementType, ReactNode } from 'react'
import type { CSSProperties } from 'react'
import { useRevealOnce } from '../lib/hooks'

type Props = {
  children: ReactNode
  className?: string
  delay?: number
  as?: ElementType
}

/** Fade-and-rise on scroll, with an optional stagger delay in ms. */
export default function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }: Props) {
  const ref = useRevealOnce<HTMLDivElement>()

  return (
    <Tag
      ref={ref}
      className={`reveal ${className}`.trim()}
      style={{ '--d': `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  )
}
