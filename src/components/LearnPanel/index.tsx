import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/Button'
import { buttonClass } from '@/components/Button/styles'
import { Coach, type CoachEvent } from '@/components/Coach'
import { Panel } from '@/components/Panel'
import { RhymeCue } from '@/components/Rhyme'
import type { LearnView } from '@/learn/view'

export function LearnPanel({
  view, onAction, onBack, onRestart, onHint, onExit, occupied, next, onPlay, extra, metadata,
}: {
  view: LearnView
  onAction: () => void
  onBack: () => void
  onRestart: () => void
  onHint: () => void
  onExit: () => void
  occupied?: boolean
  next?: { to: string; label: string }
  onPlay?: () => void
  extra?: ReactNode
  metadata?: ReactNode
}) {
  const event: CoachEvent = occupied ? 'encourage'
    : view.hint ? 'retry'
      : view.success ? view.finished ? 'celebrate' : 'correct'
        : view.welcome ? 'welcome' : 'guide'

  return (
    <Panel className="learn-panel flex min-h-0 max-h-full flex-col gap-2 p-2.5 sm:gap-3 sm:p-4">
      {extra}
      <div className="shrink-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h1 className="font-serif text-lg leading-tight text-title sm:text-2xl">{view.title}</h1>
          <p className="text-xs text-muted">{view.kicker}</p>
        </div>
        {view.rhyme ? <RhymeCue line={view.rhyme} /> : null}
        <div className="mt-1 flex items-center gap-2" aria-live="polite">
          <Coach event={event} speaker={view.speaker} compact />
          <div>
            <p className="font-semibold leading-snug text-title">{view.liveTitle}</p>
            {occupied ? <p className="text-sm leading-snug text-accent">这里已经有棋子了，找一个空交叉点。</p> : null}
            {!occupied && view.hint ? <p className="text-sm leading-snug text-accent">{view.hint}</p> : null}
          </div>
        </div>
      </div>
      {view.detail || view.note || metadata ? (
        <div className="min-h-0 overflow-y-auto text-sm leading-snug text-body" aria-live="polite" tabIndex={0}>
          {view.detail ? <p>{view.detail}</p> : null}
          {view.note ? <p className="text-xs text-muted">{view.note}</p> : null}
          {metadata}
        </div>
      ) : null}
      <div className="flex shrink-0 flex-wrap gap-1.5">
        {view.action ? <Button variant="primary" onClick={onAction}>{view.action}</Button> : null}
        {view.finished && next ? <Link className={buttonClass('primary')} to={next.to}>{next.label}</Link> : null}
        {view.finished && onPlay ? <Button variant={next ? 'secondary' : 'primary'} onClick={onPlay}>去下正式一局</Button> : null}
        {view.hintLabel ? <Button onClick={onHint}>{view.hintLabel}</Button> : null}
        {view.showBack ? <Button disabled={!view.canBack} onClick={onBack}>上一步</Button> : null}
        {view.finished || view.showBack ? <Button onClick={onRestart}>{view.finished ? '再试一次' : '重来'}</Button> : null}
        <Button onClick={onExit}>课程目录</Button>
      </div>
    </Panel>
  )
}
