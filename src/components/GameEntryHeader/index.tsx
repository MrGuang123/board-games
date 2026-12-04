import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Link, useNavigationType } from 'react-router-dom'
import { buttonClass } from '@/components/Button/styles'
import { BackIcon } from '@/components/Icon'
import { cn } from '@/utils/format'
import './style.css'

export function GameEntryHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="game-entry__header">
      <Link to="/" className={buttonClass('ghost', 'game-entry__back')}>
        <BackIcon />
        全部棋种
      </Link>
      {children ? <div className="game-entry__tools">{children}</div> : null}
    </header>
  )
}

export function GameEntryHeading({ title, className }: { title: string; className?: string }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const navigation = useNavigationType()

  useLayoutEffect(() => {
    document.title = title
    if (navigation !== 'POP') heading.current?.focus({ preventScroll: true })
  }, [title, navigation])

  return (
    <h1 ref={heading} tabIndex={-1} className={cn('game-entry__title', className)}>
      {title}
    </h1>
  )
}
