import { useLayoutEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { LearnDesk, LeaveMatchUi } from '@/components/LearnDesk'
import { LearnPanel } from '@/components/LearnPanel'
import { COACH_LESSONS, LESSONS } from '@/content/learn'
import type { Point } from '@/game/types'
import { playedMoves } from '@/learn/session'
import { describeSession } from '@/learn/view'
import { useLearn } from '@/stores/learn'
import { useUi } from '@/stores/ui'
import { play } from '@/utils/sound'

export function LearnLesson() {
  const { id = '' } = useParams()
  const course = [...LESSONS, ...COACH_LESSONS]
  const index = course.findIndex((lesson) => lesson.id === id)
  const lesson = course[index]
  const following = course[index + 1]
  const session = useLearn((state) => state.session)
  const boardRevision = useLearn((state) => state.boardRevision)
  const openLesson = useLearn((state) => state.openLesson)
  const navigate = useNavigate()
  const [occupiedAt, setOccupiedAt] = useState<string | null>(null)

  useLayoutEffect(() => {
    if (!lesson) return
    const current = useLearn.getState().session
    if (current?.lessonId === lesson.id && current.recordId === null && current.mode === 'practice') return
    openLesson(lesson.id)
  }, [lesson, openLesson])

  if (!lesson) return <Navigate to="/learn" replace />
  const ready = session?.lessonId === lesson.id && session.recordId === null && session.mode === 'practice'
  if (!ready || !session) {
    return (
      <main className="scene-bg h-svh">
        <LeaveMatchUi />
      </main>
    )
  }

  const view = describeSession(session, lesson)
  const resetKey = `${boardRevision}-${session.sceneIndex}-${session.stepIndex}-${session.phase}`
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
      stonesKey={`${lesson.id}-${session.sceneIndex}-${boardRevision}`}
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
          next={following ? {
            to: `/learn/lesson/${following.id}`,
            label: following.coach ? (lesson.coach ? '下一个陪练' : '去陪练') : '下一课',
          } : undefined}
          onPlay={lesson.coach ? () => {
            navigate('/play', { state: { learnSuggested: true } })
            useUi.getState().openDialog('newGame')
          } : undefined}
        />
      }
    />
  )
}
