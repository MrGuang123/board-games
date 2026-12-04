import { useLayoutEffect, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { LearnDesk, LeaveMatchUi } from '@/components/LearnDesk'
import { LearnPanel } from '@/components/LearnPanel'
import { lessonById, recordById } from '@/content/learn'
import type { Point } from '@/game/types'
import { playedMoves } from '@/learn/session'
import { describeSession } from '@/learn/view'
import { useLearn } from '@/stores/learn'
import { useUi } from '@/stores/ui'
import { play } from '@/utils/sound'
import { cn } from '@/utils/format'

export function LearnRecord() {
  const { id = '' } = useParams()
  const record = recordById(id)
  const lesson = record ? lessonById(record.lessonId) : undefined
  const session = useLearn((state) => state.session)
  const boardRevision = useLearn((state) => state.boardRevision)
  const openRecord = useLearn((state) => state.openRecord)
  const navigate = useNavigate()
  const [search, setSearch] = useSearchParams()
  const mode = search.get('mode')
  const selectedMode = mode === 'watch' || mode === 'follow' ? mode : undefined
  const [occupiedAt, setOccupiedAt] = useState<string | null>(null)

  useLayoutEffect(() => {
    if (!record) return
    const current = useLearn.getState().session
    if (current?.recordId === record.id && (!selectedMode || current.mode === selectedMode)) return
    openRecord(record.id, selectedMode)
  }, [record, selectedMode, openRecord])

  if (!record || !lesson) return <Navigate to="/learn" replace />
  const ready = session?.recordId === record.id
  if (!ready || !session) {
    return (
      <main className="scene-bg h-svh">
        <LeaveMatchUi />
      </main>
    )
  }

  const view = describeSession(session, lesson)
  const resetKey = `${boardRevision}-${session.mode}-${session.stepIndex}-${session.phase}-${session.cursor}`
  const onPoint = (point: Point) => {
    setOccupiedAt(null)
    useLearn.getState().place(point)
  }
  const onOccupied = (point: Point) => {
    setOccupiedAt(resetKey)
    useUi.getState().rejectPoint(point)
    play('illegal')
  }

  return (
    <LearnDesk
      moves={session.state.moves}
      winLines={session.state.winLines}
      hintPoints={view.hintPoints}
      stonesKey={`${record.id}-${session.mode}-${session.sceneIndex}-${boardRevision}`}
      resetKey={resetKey}
      showLastMove={playedMoves(session, lesson).length > 0}
      board={session.state.board}
      player={session.state.currentPlayer}
      inputEnabled={view.inputEnabled}
      onPoint={onPoint}
      onOccupied={onOccupied}
      panel={
        <LearnPanel
          view={view}
          onAction={() => useLearn.getState().proceed()}
          onBack={() => useLearn.getState().back()}
          onRestart={() => useLearn.getState().restart()}
          onHint={() => useLearn.getState().hint()}
          onExit={() => navigate('/learn')}
          occupied={occupiedAt === resetKey}
          extra={
            <div role="group" aria-label="棋谱模式" className="grid shrink-0 grid-cols-2 gap-2">
              <ModeButton selected={session.mode === 'watch'} onClick={() => setSearch({ mode: 'watch' })}>
                看谱
              </ModeButton>
              <ModeButton selected={session.mode === 'follow'} onClick={() => setSearch({ mode: 'follow' })}>
                跟谱
              </ModeButton>
            </div>
          }
          metadata={
            <details className="text-xs text-muted">
              <summary className="cursor-pointer py-1">棋谱信息</summary>
              <p>{record.kind === 'game' ? '完整教学局 · 空棋盘开局' : '局面例题 · 从摆好的局面开始'}</p>
              <p>自由五子棋 · {record.source}</p>
            </details>
          }
        />
      }
    />
  )
}

function ModeButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'min-h-11 rounded-xl border px-3 text-sm',
        selected ? 'border-accent bg-accent/15 text-title' : 'border-panel-line bg-white/5 text-body',
      )}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
