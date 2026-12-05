import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'
import { cn } from '@/utils/format'
import './style.css'

type MatchHint = {
  status: 'idle' | 'loading' | 'ready' | 'error'
  level: 0 | 1 | 2 | 3
  enabled: boolean
  message: ReactNode
  advance: () => void
}

type MatchLayoutProps = {
  className?: string
  board: ReactNode
  status: ReactNode
  details?: ReactNode
  actions: ReactNode
  hint?: MatchHint
  exitTo: string
  learnTo: string
  onNewMatch: () => void
  onRules: () => void
  onSettings: () => void
  children?: ReactNode
}

export function MatchLayout({
  className, board, status, details, actions, hint, exitTo, learnTo, onNewMatch, onRules, onSettings, children,
}: MatchLayoutProps) {
  const hintId = useId()
  const hintMessage = useRef<HTMLParagraphElement>(null)
  const hintStatus = hint?.status
  const hintLevel = hint?.level
  const hintEnabled = hint?.enabled
  const unavailable = hintStatus === 'idle' && !hintEnabled
  const message = hintStatus === 'loading' ? '正在分析局面…'
    : hintStatus === 'error' ? '这次提示暂时不可用，可以重试。'
    : unavailable ? '轮到你走时可用提示。' : hint?.message
  const label = hintStatus === 'error' ? '重试提示'
    : hintStatus !== 'ready' ? '提示' : (hintLevel ?? 0) < 2 ? '再给一点提示' : '显示推荐着法'
  const hintDisabled = !hintEnabled || hintStatus === 'loading' || hintLevel === 3

  useLayoutEffect(() => {
    if (hintMessage.current) hintMessage.current.scrollTop = 0
  }, [hintStatus, hintLevel, hintEnabled])

  return (
    <main className={cn('match-layout', className)}>
      <div className="match-layout__board">{board}</div>
      <aside className="match-panel" aria-label="对局操作">
        <nav className="match-panel__tools" aria-label="对局工具">
          <button type="button" className={buttonClass('ghost')} onClick={onNewMatch}>新对局</button>
          <Link to={learnTo} className={buttonClass('ghost')}>学棋</Link>
          <button type="button" className={buttonClass('ghost')} onClick={onRules}>玩法说明</button>
          <button type="button" className={buttonClass('ghost')} onClick={onSettings}>设置</button>
        </nav>
        <div className="match-panel__info" role="region" aria-label="对局信息" tabIndex={0}>
          {status}
          {details ? <div className="match-panel__details">{details}</div> : null}
        </div>
        <div className="match-panel__controls">
          {hint ? (
            <div className="match-hint">
              <p ref={hintMessage} id={hintId} className="match-hint__message" role="status" aria-live="polite" aria-atomic="true" tabIndex={message ? 0 : undefined}>
                {message}
              </p>
            </div>
          ) : null}
          <div className="match-panel__actions">{actions}</div>
        </div>
        <footer className="match-panel__footer">
          {hint ? (
            <Button
              variant="primary"
              className="match-hint__button"
              aria-controls={hintId}
              aria-label={unavailable ? '提示，轮到你走时可用' : undefined}
              aria-disabled={hintDisabled}
              onClick={() => {
                if (!hintDisabled) hint.advance()
              }}
            >
              {label}
            </Button>
          ) : null}
          <Link to={exitTo} className={buttonClass('secondary', 'match-panel__exit')}>退出对局</Link>
        </footer>
      </aside>
      {children}
    </main>
  )
}
